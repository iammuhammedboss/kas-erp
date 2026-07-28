# Contract: Editable Invoices · Multi-Invoice Payments · Customer Statement

Owner: architect
Status: DESIGN — DO NOT IMPLEMENT until lead approves
Scope: Backend (NestJS + Prisma) + Frontend (Next.js App Router)

## 0. Goals (locked by user)

1. Invoices may be edited after payments exist. Totals/lines/discount/round-off are all editable. Cascade rules below.
2. A single `Payment` can be allocated across multiple invoices (1 → N) via `PaymentAllocation`.
3. When the sum of payments for an invoice exceeds its (recomputed) `grandTotal`, the excess becomes a `CustomerCredit` row. New credits are auto-applied to the customer's oldest still-outstanding invoice.
4. New page `/customers/[id]/statement` with date range, print, and downloadable PDF.

## 1. Non-goals / explicit deferrals

- Refunds (CustomerCredit → cash out) are NOT in scope. Credits sit on the customer until applied.
- Stock reversal on edit stays out of scope: editing a posted invoice's lines does NOT touch stock. (Stock was consumed on first post; future re-post will not double-consume because `consumeStock` is only called from `create`.) This is intentional — open ticket if reconciliation needed.
- Cancellation reversal of payments is out of scope (separate ticket).
- Multi-currency: out of scope.

## 2. Data model (Prisma)

All new models live in `apps/api/prisma/schema.prisma`, appended after the existing `Payment` model (~line 547).

### 2.1 Relation changes to existing models

```prisma
model Payment {
  id            String   @id @default(cuid())
  // invoiceId is RETAINED but DEPRECATED. Kept nullable to allow header-only
  // payments that are split across allocations. Backfill keeps it pointing at
  // the "primary" allocated invoice for legacy reads.
  invoiceId     String?
  invoice       Invoice? @relation(fields: [invoiceId], references: [id])

  // NEW: customerId becomes REQUIRED for new payments (allocations need a customer).
  // Migration sets it from the legacy invoice.customerId where null.
  customerId    String
  customer      Customer @relation(fields: [customerId], references: [id])

  amount        Decimal  @db.Decimal(14, 3)
  method        String   // CASH | BANK | CARD | TRANSFER
  reference     String?
  date          DateTime @default(now())
  notes         String?
  voucherNumber String?  @unique
  createdAt     DateTime @default(now())

  // NEW
  allocations   PaymentAllocation[]
  credit       CustomerCredit?      // 1:0..1 — set when excess generated this payment

  @@index([customerId, date])
}

model Invoice {
  // ... existing fields unchanged ...
  // NEW back-relations
  allocations  PaymentAllocation[]
  creditApplications CreditApplication[]   // credits applied TO this invoice
}

model Customer {
  // ... existing fields unchanged ...
  // NEW back-relations
  payments     Payment[]
  credits      CustomerCredit[]
}
```

### 2.2 New models

```prisma
// One row per "this payment paid this much toward this invoice".
// SUM(allocations.amount) for a payment must equal payment.amount minus any
// credit overflow (see CustomerCredit.sourcePaymentId).
model PaymentAllocation {
  id         String   @id @default(cuid())
  paymentId  String
  payment    Payment  @relation(fields: [paymentId], references: [id], onDelete: Cascade)
  invoiceId  String
  invoice    Invoice  @relation(fields: [invoiceId], references: [id])
  amount     Decimal  @db.Decimal(14, 3)
  createdAt  DateTime @default(now())

  @@index([invoiceId])
  @@index([paymentId])
  @@unique([paymentId, invoiceId])   // one allocation row per (payment, invoice) pair
}

// Customer-level credit balance. Origin: either an over-payment (sourcePaymentId set)
// or a manual adjustment (sourcePaymentId null, notes/reference describe it).
// balance = amount - SUM(applications.amount). When balance <= 0 it's fully consumed.
model CustomerCredit {
  id              String   @id @default(cuid())
  customerId      String
  customer        Customer @relation(fields: [customerId], references: [id])
  amount          Decimal  @db.Decimal(14, 3)   // original credit amount, immutable
  appliedTotal    Decimal  @default(0) @db.Decimal(14, 3) // denormalised running total
  sourcePaymentId String?  @unique
  sourcePayment   Payment? @relation(fields: [sourcePaymentId], references: [id])
  reference       String?
  notes           String?
  status          String   @default("OPEN")    // OPEN | APPLIED  (APPLIED when appliedTotal==amount)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  applications    CreditApplication[]

  @@index([customerId, status])
}

// Each draw-down of a CustomerCredit onto a specific invoice.
model CreditApplication {
  id         String           @id @default(cuid())
  creditId   String
  credit     CustomerCredit   @relation(fields: [creditId], references: [id], onDelete: Cascade)
  invoiceId  String
  invoice    Invoice          @relation(fields: [invoiceId], references: [id])
  amount     Decimal          @db.Decimal(14, 3)
  voucherNumber String?       @unique          // JOURNAL voucher recording the apply
  createdAt  DateTime         @default(now())

  @@index([creditId])
  @@index([invoiceId])
}
```

### 2.3 Invariants (enforced in services, NOT in DB triggers)

- `Invoice.paidTotal == SUM(PaymentAllocation.amount where invoiceId == this.id) + SUM(CreditApplication.amount where invoiceId == this.id)`.
- `Payment.amount == SUM(its allocations) + (sourcePayment.credit?.amount ?? 0)`.
- `CustomerCredit.amount == CustomerCredit.appliedTotal` IFF status == APPLIED.
- For any invoice: `paidTotal <= grandTotal + 0.001` AFTER cascade (excess is moved to credit).
- Status derivation (unchanged rule, single source of truth in `recomputeInvoice`):
  - `grandTotal == 0` → keep current status.
  - `paidTotal >= grandTotal - 0.001` → `PAID`.
  - `paidTotal > 0` → `PARTIAL`.
  - else → `OPEN`. (`CANCELLED` is sticky.)

## 3. Backend service signatures

### 3.1 `InvoicesService.update(id, data)` — new cascade behaviour

File: `apps/api/src/modules/invoices/invoices.service.ts` (REPLACE existing `update`).

```ts
async update(
  id: string,
  data: {
    customerId?: string;
    vehicleId?: string;
    insuranceClaimId?: string;
    insurance?: InsuranceClaimInput | null;
    notes?: string;
    terms?: string;
    discount?: number;
    roundOff?: number;
    items?: LineInput[];
  },
): Promise<Invoice>
```

Behaviour:

1. Reject if `status === 'CANCELLED'`.
2. Reject items edit if `type === 'PROFORMA_INVOICE'`? — NO change: proforma stays editable as today.
3. For posted invoices (TAX/SALES/INSURANCE/WALK_IN/SALVAGE):
   - `items`/`discount`/`roundOff` edits are NOW ALLOWED regardless of payments.
   - Inside a single `prisma.$transaction`:
     1. Resolve customer/insurance via existing `insurance.resolveForDoc` (unchanged).
     2. Delete + recreate `invoiceItem` rows using existing `lineAmount`/`totals` helpers.
     3. Patch `invoice.subTotal/vatTotal/grandTotal/discount/roundOff/notes/terms/vehicleId/customerId/insuranceClaimId`.
     4. Call private `reverseSalesVoucher(invoice.id, tx)` — see §3.4.
     5. Call private `postToLedger(invoice.id, tx)` — REFACTOR existing method to accept optional tx.
     6. Call private `recomputeInvoice(invoice.id, tx)` — see §3.2.
4. Returns the refreshed invoice with items.

NB: stock is NOT touched (see §1 non-goals).

### 3.2 `InvoicesService.recomputeInvoice(invoiceId, tx)` — internal helper

```ts
private async recomputeInvoice(
  invoiceId: string,
  tx: Prisma.TransactionClient,
): Promise<{ paidTotal: number; status: string; overflow: number }>
```

Steps (all inside the caller's tx):

1. Read invoice with `grandTotal`, `customerId`, `status`.
2. Sum `PaymentAllocation.amount` where `invoiceId = id`.
3. Sum `CreditApplication.amount` where `invoiceId = id`.
4. `paidTotal = allocations + creditApplied`.
5. `overflow = max(0, paidTotal - grandTotal)`.
6. If `overflow > 0`:
   - Find the most-recent `PaymentAllocation` rows for this invoice (DESC by payment.date, then createdAt) until trimmed amount sums to `overflow`. Decrement (or delete if zero) those allocations.
   - For each payment that lost allocation, append the trimmed amount to a fresh `CustomerCredit` (one credit per source payment to keep `sourcePaymentId` unique). If the payment already has a credit row, increment its `amount` and clear status to `OPEN`.
   - Recompute `paidTotal` after trim.
7. Derive `status` per §2.3 rules.
8. `invoice.update` with `paidTotal`, `status`.
9. Return `{ paidTotal, status, overflow }`.
10. After the outer tx commits (or just before commit, still inside tx is fine because credits are also tx-scoped), the *caller* invokes `CustomerCreditsService.autoApplyToOldest(customerId, overflow, tx)` to drain the new credit onto other open invoices.

### 3.3 `PaymentsService` (NEW module) — replaces single-invoice `addPayment`

The existing `InvoicesService.addPayment` is REMOVED. Its sole consumer (controller `POST /invoices/:id/payments`) is rewritten as a thin wrapper around `PaymentsService.create` with a one-element `allocations` array. We introduce a new module to keep `InvoicesService` lean.

File layout (NEW):
- `apps/api/src/modules/payments/payments.module.ts`
- `apps/api/src/modules/payments/payments.service.ts`
- `apps/api/src/modules/payments/payments.controller.ts` (mounts `/payments`)

```ts
@Injectable()
export class PaymentsService {
  constructor(
    private prisma: PrismaService,
    private numbering: NumberingService,
    private invoices: InvoicesService,         // for recomputeInvoice
    private credits: CustomerCreditsService,   // for autoApplyToOldest
  ) {}

  async create(input: {
    customerId: string;
    amount: number;
    method: 'CASH' | 'BANK' | 'CARD' | 'TRANSFER';
    reference?: string;
    date?: string;          // ISO; defaults to now
    notes?: string;
    allocations: { invoiceId: string; amount: number }[];
  }): Promise<Payment>;

  async list(opts: {
    customerId?: string;
    invoiceId?: string;
    from?: string;
    to?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{ items: Payment[]; total: number; page: number; pageSize: number }>;

  async findOne(id: string): Promise<Payment>; // include allocations + credit
}
```

`create` behaviour (single tx):

1. Validate: `amount > 0`, `method ∈ allowed`, each allocation's `invoiceId` belongs to `customerId`, and `SUM(allocations.amount) <= amount + 0.001`. Excess (`amount - sumAlloc`) becomes opening credit balance.
2. Reject if any allocated invoice is `CANCELLED`.
3. Allocate `RECEIPT_VOUCHER` via `numbering.allocate` (unchanged signature).
4. Insert `Payment` row with `customerId`, `voucherNumber`, `invoiceId = allocations[0]?.invoiceId ?? null` (legacy compat).
5. Insert `PaymentAllocation` rows.
6. If `amount > sumAlloc`: create `CustomerCredit { sourcePaymentId: payment.id, amount: excess }`.
7. Post the existing combined receipt voucher (one voucher, multiple ledger entries) via `postReceiptVoucher(customerId, amount, voucherNumber, method, tx)`. The existing helper signature changes to accept optional tx; semantics remain Dr Cash/Bank `amount`, Cr AR/customer `amount` — single-customer, so one credit line per receipt regardless of allocation count. **Per-invoice AR linkage** is captured by `LedgerEntry.invoiceId` on the credit side: emit one credit line per allocation, plus one extra credit line for the overflow amount tagged to the source `CustomerCredit` via `narration`.
8. For each allocated invoice, call `invoices.recomputeInvoice(id, tx)`.
9. If there's an excess credit, call `credits.autoApplyToOldest(customerId, excess, tx, { excludeInvoiceIds: alloc.invoiceIds, sourceCreditId })`.
10. Return the payment with `allocations` and `credit` included.

### 3.4 `InvoicesService` — voucher reversal + tx-aware posters

New private helpers:

```ts
private async reverseSalesVoucher(invoiceId: string, tx: Prisma.TransactionClient): Promise<void>;
private async postToLedger(invoiceId: string, tx?: Prisma.TransactionClient): Promise<void>;          // refactor: accept tx
private async postReceiptVoucher(                                                                   // refactor: accept tx
  customerId: string, amount: number, voucherNumber: string, method: string,
  tx?: Prisma.TransactionClient,
  perInvoiceCredits?: { invoiceId: string; amount: number }[],
): Promise<void>;
```

`reverseSalesVoucher` strategy (chosen approach: **delete-and-repost**, not negative entries):

- Find the SALES voucher: `voucher` where `refType='Invoice' AND refId=invoiceId AND type='SALES'`. There should be at most one (created by `postToLedger`).
- Delete its `LedgerEntry` rows (cascade on voucherId already in schema), then delete the voucher.
- The companion `postToLedger(invoiceId, tx)` call following the reversal creates a fresh voucher with a NEW `JOURNAL_VOUCHER` number from `numbering.allocate` and the recomputed totals.

Rationale: deleting keeps the running ledger compact, and `Voucher.number` uniqueness is preserved because each post allocates a new number. Audit trail is preserved through the `AuditLog` table written by `InvoicesService.update` (see §3.5).

### 3.5 Audit logging

`InvoicesService.update` writes an `AuditLog` row with:
- `entity='Invoice'`, `entityId=id`, `action='UPDATE_RECASCADE'`
- `diff = { before: {subTotal, vatTotal, grandTotal, items:[…]}, after: {…}, reversedVoucherNumber, newVoucherNumber }`

### 3.6 `CustomerCreditsService` (NEW)

File layout (NEW): `apps/api/src/modules/accounting/credits/customer-credits.service.ts` plus `customer-credits.controller.ts`. Kept under `accounting/` to avoid spawning a top-level module for a small surface area.

```ts
@Injectable()
export class CustomerCreditsService {
  async list(customerId: string): Promise<CustomerCredit[]>;   // include applications + invoice numbers
  async findOne(creditId: string): Promise<CustomerCredit>;

  async apply(input: {
    creditId: string;
    invoiceId: string;
    amount: number;
  }, tx?: Prisma.TransactionClient): Promise<CreditApplication>;

  async autoApplyToOldest(
    customerId: string,
    amount: number,                                             // total credit pool to apply
    tx?: Prisma.TransactionClient,
    opts?: { excludeInvoiceIds?: string[]; sourceCreditId?: string },
  ): Promise<CreditApplication[]>;
}
```

`apply` behaviour (tx):

1. Read credit, validate `amount <= credit.amount - credit.appliedTotal + 0.001`.
2. Read invoice, validate `invoice.customerId === credit.customerId`, status not CANCELLED, and `amount <= invoice.grandTotal - invoice.paidTotal + 0.001`.
3. Allocate `JOURNAL_VOUCHER` number.
4. Create `Voucher type=JOURNAL refType='Invoice' refId=invoiceId narration='Credit application'`.
5. Ledger: Dr AR/customer (credit reduces what they owe? — opposite). Correct sign: Dr Customer-Liability (credit balance held), Cr AR/customer.
   - We hold the credit on the AR side as a NEGATIVE customer balance. Reduce it: Dr AR/customer `amount` (taken back from credit side), Cr AR/customer-invoice-tag `amount`. Net effect on AR account = 0, but per-invoice `invoice.paidTotal` is now bumped by `amount`.
   - Concretely emit two entries on account `1100 AR`:
     - `{ accountId: ar.id, customerId, debit: 0, credit: amount, invoiceId, narration: 'Credit applied' }`
     - `{ accountId: ar.id, customerId, debit: amount, credit: 0, narration: 'From credit '+credit.id }`
6. Create `CreditApplication` row with the voucher number.
7. Increment `credit.appliedTotal`. If fully applied, set `credit.status='APPLIED'`.
8. Call `invoices.recomputeInvoice(invoiceId, tx)`.

`autoApplyToOldest`:

1. Find all credits for `customerId` with `status='OPEN'`, ordered by `createdAt ASC`. (If `sourceCreditId` is passed, use only that one to avoid double-dipping into existing pools.)
2. Find all invoices for `customerId` where `status IN ('OPEN','PARTIAL')` AND `id NOT IN excludeInvoiceIds`, ordered by `date ASC` then `createdAt ASC`.
3. Greedily fill: for each invoice, compute outstanding; draw down `min(outstanding, remainingCreditPool)`; call `apply(...)`.
4. Stop when pool exhausted or no eligible invoices remain.

## 4. Customer statement

### 4.1 `CustomerStatementService` (NEW)

File: `apps/api/src/modules/customers/statement.service.ts` plus PDF `apps/api/src/modules/customers/statement.pdf.ts`.

```ts
interface StatementEntry {
  date: Date;
  ref: string;            // invoice number, voucher number, or "OPENING"
  description: string;    // 'Tax invoice INV-…' | 'Receipt RV-…' | 'Credit applied to INV-…'
  debit: number;          // amount owed by customer (invoice)
  credit: number;         // amount paid / credited
  balance: number;        // running, debit-positive
  invoiceId?: string;
  voucherId?: string;
}

interface StatementResult {
  customer: { id: string; code: string; name: string; vatin: string | null; address: string | null };
  from: Date;
  to: Date;
  openingBalance: number;
  closingBalance: number;
  entries: StatementEntry[];
  totals: { debit: number; credit: number };
}

@Injectable()
export class CustomerStatementService {
  constructor(private prisma: PrismaService) {}

  async getStatement(input: {
    customerId: string;
    from?: string;   // ISO; defaults to start-of-current-FY (Jan 1)
    to?: string;     // ISO; defaults to now
  }): Promise<StatementResult>;
}
```

Implementation:

1. `openingBalance = customer.openingBalance + SUM(ledgerEntry.debit - credit) where customerId AND date < from`.
2. Pull all `LedgerEntry` rows for this customer where `date BETWEEN from AND to`, including `voucher`, `invoice`. Order ASC by date, then voucher.createdAt.
3. Group/format into `StatementEntry[]`. One row per voucher (sum its lines for this customer).
   - Sales voucher (refType='Invoice'): description = `Invoice ${invoice.number}`, debit = `invoice.grandTotal` portion booked to AR for this customer.
   - Receipt voucher: description = `Receipt ${voucher.number}`, credit = `amount`.
   - Journal voucher tagged as credit-application: description = `Credit applied to ${invoice.number}`, credit = `amount`.
   - Manual journal: use voucher.narration.
4. `closingBalance = openingBalance + SUM(entries.debit - entries.credit)`.
5. `totals` = sum of debit/credit columns in range.

### 4.2 Statement PDF

File: `apps/api/src/modules/customers/statement.pdf.ts`.

Mirror the structure of `invoice.pdf.ts`:

```ts
export async function renderStatementPdf(
  out: Writable,
  data: StatementResult,
  company: Company,
): Promise<void>
```

Use `renderBorderedDoc` from `apps/api/src/common/pdf/doc-layout.ts` for the outer frame, but feed it a different items shape:

- title: `STATEMENT OF ACCOUNT`
- numberLabel: `Customer Code`, number: `customer.code`
- date: `to`
- to: customer address block
- items: each statement entry rendered as 4 columns (Date | Ref | Description | Debit | Credit | Balance) — extend `DocLineItem`? **No** — easier to render a custom table inside this function rather than overload `renderBorderedDoc`. Decision: write a slim local renderer in `statement.pdf.ts` that reuses `renderBorderedDoc`'s header/footer drawing primitives. Expose two helpers from `doc-layout.ts` (already-exported headers? confirm) or inline-copy ~40 lines of header/footer drawing. **Pragmatic choice: write a self-contained `renderStatementPdf` using PDFKit directly + reuse `Company`/letterhead margins constants from `doc-layout.ts`.**

The new file is < 300 lines. No edits to `doc-layout.ts` required.

## 5. Migration plan

New migration directory: `apps/api/prisma/migrations/<timestamp>_payments_credits_statement/`.

### 5.1 SQL migration (Prisma will scaffold; hand-edit if needed)

```sql
-- 1. New tables
CREATE TABLE "PaymentAllocation" (
  id TEXT PRIMARY KEY,
  "paymentId" TEXT NOT NULL REFERENCES "Payment"(id) ON DELETE CASCADE,
  "invoiceId" TEXT NOT NULL REFERENCES "Invoice"(id),
  amount DECIMAL(14,3) NOT NULL,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE ("paymentId", "invoiceId")
);
CREATE INDEX ON "PaymentAllocation"("invoiceId");
CREATE INDEX ON "PaymentAllocation"("paymentId");

CREATE TABLE "CustomerCredit" (
  id TEXT PRIMARY KEY,
  "customerId" TEXT NOT NULL REFERENCES "Customer"(id),
  amount DECIMAL(14,3) NOT NULL,
  "appliedTotal" DECIMAL(14,3) NOT NULL DEFAULT 0,
  "sourcePaymentId" TEXT UNIQUE REFERENCES "Payment"(id),
  reference TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'OPEN',
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX ON "CustomerCredit"("customerId", status);

CREATE TABLE "CreditApplication" (
  id TEXT PRIMARY KEY,
  "creditId" TEXT NOT NULL REFERENCES "CustomerCredit"(id) ON DELETE CASCADE,
  "invoiceId" TEXT NOT NULL REFERENCES "Invoice"(id),
  amount DECIMAL(14,3) NOT NULL,
  "voucherNumber" TEXT UNIQUE,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX ON "CreditApplication"("creditId");
CREATE INDEX ON "CreditApplication"("invoiceId");

-- 2. Payment.customerId becomes NOT NULL after backfill
-- 2a. Backfill from invoice.customerId where payment.customerId IS NULL
UPDATE "Payment" p
   SET "customerId" = i."customerId"
  FROM "Invoice" i
 WHERE p."invoiceId" = i.id
   AND p."customerId" IS NULL;
ALTER TABLE "Payment" ALTER COLUMN "customerId" SET NOT NULL;
CREATE INDEX ON "Payment"("customerId", date);

-- 3. Backfill PaymentAllocation: 1 row per legacy Payment.invoiceId
INSERT INTO "PaymentAllocation" (id, "paymentId", "invoiceId", amount, "createdAt")
SELECT
  -- Generate a CUID-ish id at app level if needed; here use gen_random_uuid()::text
  gen_random_uuid()::text,
  p.id,
  p."invoiceId",
  p.amount,
  p."createdAt"
FROM "Payment" p
WHERE p."invoiceId" IS NOT NULL;
```

> NOTE on CUID vs UUID: existing IDs are `cuid()` from Prisma. For the backfill it is acceptable to use `gen_random_uuid()::text` because IDs are opaque strings — no app code parses them. Document this in the migration's README comment.

### 5.2 Post-migration sanity script (one-off, `apps/api/scripts/reconcile-paid-totals.ts`)

After deploy, run:
```bash
ts-node apps/api/scripts/reconcile-paid-totals.ts
```
which iterates all invoices and runs `recomputeInvoice` to verify `paidTotal` matches allocations. Logs any diffs without writing.

## 6. API route inventory

Legend: ★ new, ◐ changed, · unchanged.

### Invoices module

| Method | Path | Body shape | Notes |
|---|---|---|---|
| ◐ PUT | `/invoices/:id` | `UpdateInvoiceDto` (unchanged shape; behaviour expanded — now cascades) | `invoices.controller.ts:117` |
| ◐ POST | `/invoices/:id/payments` | `{ amount: number, method, reference?, notes? }` | Internally calls `PaymentsService.create` with single allocation `[{ invoiceId: id, amount }]` |
| · GET | `/invoices/:id/pdf` | — | unchanged |

### Payments module (NEW)

| Method | Path | Body shape |
|---|---|---|
| ★ POST | `/payments` | `{ customerId, amount, method, reference?, date?, notes?, allocations: [{ invoiceId, amount }] }` |
| ★ GET  | `/payments` | query: `customerId?`, `invoiceId?`, `from?`, `to?`, `page?`, `pageSize?` |
| ★ GET  | `/payments/:id` | — |

### Customer credits (NEW, mounted under accounting)

| Method | Path | Body shape |
|---|---|---|
| ★ GET  | `/customers/:id/credits` | — | returns `CustomerCredit[]` with applications |
| ★ POST | `/customer-credits/:id/apply` | `{ invoiceId: string, amount: number }` | manual apply |

### Customer statement (NEW)

| Method | Path | Query |
|---|---|---|
| ★ GET  | `/customers/:id/statement` | `from?`, `to?` → `StatementResult` JSON |
| ★ GET  | `/customers/:id/statement/pdf` | `from?`, `to?` → `application/pdf` |

(The existing `/customers/:id/ledger` is RETAINED but marked deprecated — the new statement endpoint supersedes it.)

## 7. Frontend file list

| File | Change |
|---|---|
| `apps/web/src/app/(app)/invoices/[id]/edit/page.tsx` | Remove the `linesEditable = isProforma && !hasPayments` gate. Posted invoices now allow line/discount/roundOff edits. Show an amber banner explaining the cascade: "Editing will reverse the existing sales voucher, repost, and reconcile payments. Excess payments become customer credit." Keep the existing UI shape. |
| `apps/web/src/app/(app)/invoices/[id]/page.tsx` | Payments table: replace single-amount column with allocations list (each payment may show multiple invoice numbers; for THIS invoice show only the allocated portion). Add small "Customer credits" panel when `customer.credits.length`. Keep existing "Record payment" form as a shortcut that POSTs to `/invoices/:id/payments` (single-invoice). |
| `apps/web/src/app/(app)/customers/[id]/page.tsx` | Add "Statement" button linking to `/customers/[id]/statement`. Add a "Credits" section showing open credits. |
| `apps/web/src/app/(app)/customers/[id]/statement/page.tsx` ★ | NEW. Date-range picker (from/to defaults: FY start → today). Render StatementResult as a table identical to the PDF columns. Buttons: Print, Download PDF. Re-uses `printAuthedFile`/`openAuthedFile` from `@/lib/api`. |
| `apps/web/src/app/(app)/payments/new/page.tsx` ★ | NEW. Multi-invoice payment composer: pick customer → list outstanding invoices → enter per-invoice amounts → header total auto-sums → excess shown as "Will be saved as credit". POSTs to `/payments`. |
| `apps/web/src/app/(app)/payments/page.tsx` ★ | NEW. List `/payments` filtered by customer/date. |
| `apps/web/src/components/payments-table.tsx` ★ | NEW shared component. |
| `apps/web/src/lib/format.ts` | No change — `fmtOmr` already exists. |

i18n strings: add to `apps/web/messages/en.json` (and ar.json) — keys `statement.*`, `payment.*`, `credit.*`. Out-of-scope file paths to be located by frontend-coder.

## 8. Module wiring

| Module file | Change |
|---|---|
| `apps/api/src/app.module.ts` | Register `PaymentsModule`. (CustomersModule already there.) |
| `apps/api/src/modules/invoices/invoices.module.ts` | Import `NumberingModule` (already imported elsewhere), keep exports. |
| `apps/api/src/modules/payments/payments.module.ts` ★ | imports: `InvoicesModule`, `NumberingModule`, `AccountingModule` (for `CustomerCreditsService`). providers/exports: `PaymentsService`. controllers: `PaymentsController`. |
| `apps/api/src/modules/accounting/accounting.module.ts` | Add `CustomerCreditsService` provider + `CustomerCreditsController`. Export `CustomerCreditsService`. |
| `apps/api/src/modules/customers/customers.module.ts` | Add `CustomerStatementService` provider + extend `CustomersController` with `/statement` + `/statement/pdf` routes (reuse existing controller, don't spawn a new one). |

## 9. Test plan (TDD London)

Files under `apps/api/test/`:
- `invoices.update-cascade.spec.ts` — edit invoice up in value, down in value, with/without payments; assert voucher reversal + repost + allocation trim + credit creation.
- `payments.allocate.spec.ts` — multi-invoice payment, excess generates credit, oldest-first auto-apply.
- `credits.apply.spec.ts` — manual apply, double-apply rejected, full apply flips status.
- `customer-statement.spec.ts` — opening balance, range filter, ordering, mixed entries.
- `customer-statement.pdf.spec.ts` — render does not throw, basic content sniff.

## 10. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Voucher reversal loses audit trail | `AuditLog` captures diff + reversed/new voucher numbers |
| Race on simultaneous edits and payments | All cascades wrapped in `prisma.$transaction` with `Serializable` isolation (matches `numbering.allocate`) |
| Negative AR balance from over-credit | `apply` clamps `amount` to invoice outstanding; auto-apply stops at last open invoice |
| Backfill mis-aligns paidTotal | Reconcile script in §5.2 |
| Existing `addPayment` callers (frontend, tests) | Controller wrapper preserves shape; remove server method only when safe |

## 11. Acceptance criteria

1. Posted invoice with one payment: change a line rate → invoice totals recompute → SALES voucher replaced → `paidTotal` unchanged if still ≤ new grandTotal → status correctly derives PARTIAL/PAID/OPEN.
2. Posted invoice grandTotal lowered below paidTotal → overflow becomes `CustomerCredit` → autoApplyToOldest drains to next open invoice (if any).
3. `POST /payments` with 2 allocations summing to less than amount → 1 credit row created with remainder → both invoices' `paidTotal` updated.
4. `GET /customers/:id/statement?from=…&to=…` returns opening/closing balances that reconcile with `/customers/:id/outstanding`.
5. `GET /customers/:id/statement/pdf` returns a printable PDF with header, table, totals, and signature block.
6. Audit log row written for every invoice update that touched lines.

---

## Files referenced (absolute paths)

- `/var/apps/garage-erp/apps/api/prisma/schema.prisma`
- `/var/apps/garage-erp/apps/api/src/modules/invoices/invoices.service.ts`
- `/var/apps/garage-erp/apps/api/src/modules/invoices/invoices.controller.ts`
- `/var/apps/garage-erp/apps/api/src/modules/invoices/invoices.module.ts`
- `/var/apps/garage-erp/apps/api/src/modules/invoices/invoice.pdf.ts`
- `/var/apps/garage-erp/apps/api/src/modules/customers/customers.service.ts`
- `/var/apps/garage-erp/apps/api/src/modules/customers/customers.controller.ts`
- `/var/apps/garage-erp/apps/api/src/modules/customers/customers.module.ts`
- `/var/apps/garage-erp/apps/api/src/modules/accounting/accounting.controller.ts`
- `/var/apps/garage-erp/apps/api/src/modules/accounting/accounting.module.ts`
- `/var/apps/garage-erp/apps/api/src/modules/numbering/numbering.service.ts`
- `/var/apps/garage-erp/apps/api/src/common/totals.ts`
- `/var/apps/garage-erp/apps/api/src/common/pdf/doc-layout.ts`
- `/var/apps/garage-erp/apps/web/src/app/(app)/invoices/[id]/page.tsx`
- `/var/apps/garage-erp/apps/web/src/app/(app)/invoices/[id]/edit/page.tsx`
- `/var/apps/garage-erp/apps/web/src/app/(app)/customers/[id]/page.tsx`
