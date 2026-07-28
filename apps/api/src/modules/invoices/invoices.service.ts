import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { DocType, InvoiceType, LineItemType, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { NumberingService } from '../numbering/numbering.service';
import { SettingsService } from '../settings/settings.service';
import {
  InsuranceClaimInput,
  InsuranceClaimService,
} from '../insurance/insurance-claim.service';
import { totals, lineAmount, round3 } from '../../common/totals';
import { CustomerCreditsService, assertBalanced, ensureAccount } from '../customer-credits/customer-credits.service';
import { PaymentsService } from '../payments/payments.service';

type Tx = Prisma.TransactionClient;

interface LineInput {
  type: LineItemType;
  itemId?: string;
  name: string;
  description?: string;
  unit?: string;
  quantity: number;
  rate: number;
  discount?: number;
  vatPercent?: number;
}

@Injectable()
export class InvoicesService {
  constructor(
    private prisma: PrismaService,
    private numbering: NumberingService,
    private settings: SettingsService,
    private insurance: InsuranceClaimService,
    private credits: CustomerCreditsService,
    private payments: PaymentsService,
  ) {}

  async list(opts: {
    q?: string;
    type?: InvoiceType;
    customerId?: string;
    status?: string;
    page?: number;
    pageSize?: number;
  }) {
    const page = opts.page ?? 1;
    const pageSize = Math.min(opts.pageSize ?? 25, 100);
    const where: Prisma.InvoiceWhereInput = {
      ...(opts.type ? { type: opts.type } : {}),
      ...(opts.customerId ? { customerId: opts.customerId } : {}),
      ...(opts.status ? { status: opts.status } : {}),
      ...(opts.q ? { number: { contains: opts.q, mode: 'insensitive' } } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.invoice.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          customer: { select: { id: true, name: true, vatin: true, type: true } },
          vehicle: {
            select: { id: true, plateNumber: true, make: true, model: true, ownerName: true },
          },
          insuranceClaim: { select: { id: true, vehicleOwnerName: true } },
        },
        orderBy: { date: 'desc' },
      }),
      this.prisma.invoice.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }

  async findOne(id: string) {
    const inv = await this.prisma.invoice.findUnique({
      where: { id },
      include: {
        customer: true,
        vehicle: true,
        jobCard: true,
        insuranceClaim: {
          include: { insuranceCompany: { select: { id: true, name: true, alias: true, address: true, vatin: true } } },
        },
        items: { orderBy: { position: 'asc' } },
        payments: true,
        paymentAllocations: { include: { payment: true } },
        creditApplications: { include: { credit: true } },
      },
    });
    if (!inv) throw new NotFoundException('Invoice not found');
    return inv;
  }

  async create(data: {
    type: InvoiceType;
    customerId: string;
    vehicleId?: string;
    jobCardId?: string;
    insuranceClaimId?: string;
    insurance?: InsuranceClaimInput | null;
    notes?: string;
    terms?: string;
    discount?: number;
    roundOff?: number;
    vehicleReceivedAt?: Date | string;
    vehicleDeliveredAt?: Date | string;
    items: LineInput[];
  }) {
    const resolved = await this.insurance.resolveForDoc({
      customerId: data.customerId,
      insurance: data.insurance ?? null,
      existingClaimId: data.insuranceClaimId ?? null,
    });
    let type = data.type;
    if (
      resolved.insuranceClaimId &&
      type !== InvoiceType.INSURANCE_INVOICE &&
      type !== InvoiceType.PROFORMA_INVOICE
    ) {
      const cust = await this.prisma.customer.findUnique({
        where: { id: resolved.customerId },
        select: { type: true },
      });
      if (cust?.type === 'INSURANCE') type = InvoiceType.INSURANCE_INVOICE;
    }

    const defaultVat = await this.settings.vatPercent();
    const lines = data.items.map((l, i) => ({
      ...l,
      vatPercent: l.vatPercent ?? defaultVat,
      discount: l.discount ?? 0,
      amount: lineAmount({ ...l, discount: l.discount ?? 0 }),
      position: i,
    }));
    const t = totals(lines, data.discount ?? 0, data.roundOff ?? 0);

    const docType = invoiceDocType(type);
    const number = await this.numbering.allocate({
      docType,
      customerId: type === 'INSURANCE_INVOICE' ? resolved.customerId : null,
    });

    const inv = await this.prisma.invoice.create({
      data: {
        number,
        type,
        customerId: resolved.customerId,
        vehicleId: data.vehicleId,
        jobCardId: data.jobCardId,
        insuranceClaimId: resolved.insuranceClaimId,
        vehicleReceivedAt: data.vehicleReceivedAt
          ? new Date(data.vehicleReceivedAt)
          : undefined,
        vehicleDeliveredAt: data.vehicleDeliveredAt
          ? new Date(data.vehicleDeliveredAt)
          : undefined,
        notes: data.notes,
        terms: data.terms,
        discount: data.discount ?? 0,
        roundOff: data.roundOff ?? 0,
        subTotal: t.subTotal,
        vatTotal: t.vatTotal,
        grandTotal: t.grandTotal,
        items: { create: lines },
      },
      include: { items: true, customer: true },
    });

    if (type !== InvoiceType.PROFORMA_INVOICE) {
      await this.postToLedger(inv.id);
      await this.consumeStock(inv.id);
    }
    return inv;
  }

  async update(id: string, data: any) {
    const existing = await this.prisma.invoice.findUnique({
      where: { id },
      include: { payments: true, paymentAllocations: true, items: true },
    });
    if (!existing) throw new NotFoundException();
    if (existing.status === 'CANCELLED') {
      throw new BadRequestException('Cancelled invoices are read-only');
    }

    const itemsChange = !!data.items;
    const totalsChange = data.discount !== undefined || data.roundOff !== undefined;

    const resolved = await this.insurance.resolveForDoc({
      customerId: data.customerId ?? existing.customerId,
      insurance: data.insurance ?? null,
      existingClaimId: data.insuranceClaimId ?? existing.insuranceClaimId ?? null,
    });

    const baseUpdate: Prisma.InvoiceUpdateInput = {
      customer: { connect: { id: resolved.customerId } },
      ...(data.vehicleId !== undefined
        ? data.vehicleId
          ? { vehicle: { connect: { id: data.vehicleId } } }
          : { vehicle: { disconnect: true } }
        : {}),
      ...(resolved.insuranceClaimId
        ? { insuranceClaim: { connect: { id: resolved.insuranceClaimId } } }
        : { insuranceClaim: { disconnect: true } }),
      ...(data.notes !== undefined ? { notes: data.notes } : {}),
      ...(data.terms !== undefined ? { terms: data.terms } : {}),
      ...(data.vehicleReceivedAt !== undefined
        ? { vehicleReceivedAt: new Date(data.vehicleReceivedAt) }
        : {}),
      ...(data.vehicleDeliveredAt !== undefined
        ? { vehicleDeliveredAt: new Date(data.vehicleDeliveredAt) }
        : {}),
    };

    if (!itemsChange && !totalsChange) {
      return this.prisma.invoice.update({ where: { id }, data: baseUpdate });
    }

    // Items or totals changed — perform the full edit cascade in one transaction:
    //   1. Reverse old SALES voucher (post offsetting JOURNAL preserving audit trail)
    //   2. Reverse stock movements (post inverse rows + restore Item.currentStock)
    //   3. Replace items / update totals
    //   4. Re-post SALES voucher + consume stock for the new state (non-proforma only)
    //   5. recomputeInvoice() → trim allocations, route excess to a new credit, auto-apply
    const isProforma = existing.type === InvoiceType.PROFORMA_INVOICE;
    const defaultVat = await this.settings.vatPercent();
    const lines = itemsChange
      ? (data.items as LineInput[]).map((l, i) => ({
          ...l,
          vatPercent: l.vatPercent ?? defaultVat,
          discount: l.discount ?? 0,
          amount: lineAmount({ ...l, discount: l.discount ?? 0 }),
          position: i,
        }))
      : null;

    const t = lines
      ? totals(
          lines,
          data.discount ?? Number(existing.discount),
          data.roundOff ?? Number(existing.roundOff),
        )
      : null;

    await this.prisma.$transaction(async (tx) => {
      if (!isProforma) {
        await this.reverseLedgerForInvoice(tx, id);
        // Stock only needs reversing/reconsuming when the line items actually
        // changed — a discount/roundOff-only edit doesn't touch quantities,
        // so reversing+reconsuming identical amounts was pure overhead (plus
        // two phantom StockMovement audit rows) for zero net effect.
        if (itemsChange) await this.reverseStockForInvoice(tx, id);
      }

      // Replace items / totals
      if (itemsChange) {
        await tx.invoiceItem.deleteMany({ where: { invoiceId: id } });
      }
      await tx.invoice.update({
        where: { id },
        data: {
          ...baseUpdate,
          ...(itemsChange
            ? {
                items: { create: lines! },
              }
            : {}),
          ...(totalsChange
            ? {
                discount: data.discount ?? Number(existing.discount),
                roundOff: data.roundOff ?? Number(existing.roundOff),
              }
            : {}),
          ...(t
            ? {
                subTotal: t.subTotal,
                vatTotal: t.vatTotal,
                grandTotal: t.grandTotal,
              }
            : {}),
        },
      });

      if (!isProforma) {
        await this.postToLedgerWithin(tx, id);
        if (itemsChange) await this.consumeStockWithin(tx, id);
      }

      await this.recomputeInvoice(tx, id);
    });

    return this.findOne(id);
  }

  async duplicate(id: string) {
    const src = await this.findOne(id);
    return this.create({
      type: InvoiceType.PROFORMA_INVOICE,
      customerId: src.customerId,
      vehicleId: src.vehicleId ?? undefined,
      insuranceClaimId: src.insuranceClaimId ?? undefined,
      notes: src.notes ?? undefined,
      terms: src.terms ?? undefined,
      discount: Number(src.discount),
      roundOff: Number(src.roundOff),
      vehicleReceivedAt: src.vehicleReceivedAt ?? undefined,
      vehicleDeliveredAt: src.vehicleDeliveredAt ?? undefined,
      items: src.items.map((i) => ({
        type: i.type,
        itemId: i.itemId ?? undefined,
        name: i.name,
        description: i.description ?? undefined,
        unit: i.unit ?? undefined,
        quantity: Number(i.quantity),
        rate: Number(i.rate),
        discount: Number(i.discount),
        vatPercent: Number(i.vatPercent),
      })),
    });
  }

  async delete(id: string) {
    const existing = await this.prisma.invoice.findUnique({
      where: { id },
      include: { payments: true, ledgerEntries: true },
    });
    if (!existing) throw new NotFoundException();
    if (existing.payments.length) {
      throw new BadRequestException(
        'Invoice has recorded payments; reverse them before deleting',
      );
    }
    const isProforma = existing.type === InvoiceType.PROFORMA_INVOICE;
    const isCancelled = existing.status === 'CANCELLED';
    if (!isProforma && !isCancelled) {
      throw new BadRequestException(
        'Posted invoices must be cancelled first (status=CANCELLED) before deletion',
      );
    }
    await this.prisma.$transaction([
      this.prisma.invoiceItem.deleteMany({ where: { invoiceId: id } }),
      this.prisma.ledgerEntry.deleteMany({ where: { invoiceId: id } }),
      this.prisma.invoice.delete({ where: { id } }),
    ]);
  }

  async fromJobCard(jobCardId: string, type: InvoiceType = InvoiceType.TAX_INVOICE) {
    const jc = await this.prisma.jobCard.findUnique({
      where: { id: jobCardId },
      include: { items: true, customer: true, insuranceClaim: true, invoices: true },
    });
    if (!jc) throw new NotFoundException();
    if (!jc.items.length) {
      throw new BadRequestException('Job card has no line items to invoice');
    }
    const existing = jc.invoices.find((i) => i.status !== 'CANCELLED');
    if (existing) {
      throw new BadRequestException(
        `Job card already has an invoice (${existing.number}). Cancel it first or open it.`,
      );
    }
    const isInsurance = jc.customer.type === 'INSURANCE' || !!jc.insuranceClaimId;
    const invoiceType = isInsurance ? InvoiceType.INSURANCE_INVOICE : type;

    return this.create({
      type: invoiceType,
      customerId: jc.customerId,
      vehicleId: jc.vehicleId,
      jobCardId: jc.id,
      insuranceClaimId: jc.insuranceClaimId ?? undefined,
      items: jc.items.map((i) => ({
        type: i.type,
        itemId: i.itemId ?? undefined,
        name: i.name,
        description: i.description ?? undefined,
        unit: i.unit ?? undefined,
        quantity: Number(i.quantity),
        rate: Number(i.rate),
        discount: Number(i.discount),
        vatPercent: Number(i.vatPercent),
      })),
    });
  }

  /**
   * Thin shim around PaymentsService.create — kept so the existing in-invoice
   * quick-pay UI continues to work without change.
   */
  async addPayment(
    id: string,
    body: { amount: number; method: string; reference?: string; notes?: string },
  ) {
    return this.payments.createForInvoice(id, body);
  }

  // ─────────────────────────── Cascade / recompute ───────────────────────────

  /**
   * Recompute paidTotal/status from PaymentAllocations + CreditApplications.
   *
   * If the invoice is now overpaid (paidTotal > grandTotal), trim the newest
   * allocations first and route the excess into a new CustomerCredit
   * (AVAILABLE), then auto-apply that credit to the customer's oldest still-
   * open invoices (excluding the current one).
   *
   * Caller MUST already be inside a transaction.
   */
  private async recomputeInvoice(tx: Tx, id: string): Promise<void> {
    const inv = await tx.invoice.findUniqueOrThrow({
      where: { id },
      include: {
        paymentAllocations: { orderBy: { createdAt: 'desc' } },
        creditApplications: { orderBy: { createdAt: 'desc' } },
      },
    });
    const grand = round3(Number(inv.grandTotal));

    // Sum currently-attached settlements (PaymentAllocation + CreditApplication).
    const allocSum = round3(
      inv.paymentAllocations.reduce((s, a) => s + Number(a.amount), 0),
    );
    const creditSum = round3(
      inv.creditApplications.reduce((s, a) => s + Number(a.amount), 0),
    );
    let paid = round3(allocSum + creditSum);

    let excess = round3(paid - grand);
    if (excess > 0.001) {
      // Trim newest allocations first. CreditApplications stay intact because
      // they came from credits, not direct payments — refunding through them
      // is a separate operation. Only PaymentAllocations are trimmed.
      // Walk newest→oldest, reducing or deleting until total settles to grand.
      // The "deleted" amounts must be returned to the originating Payment as a
      // CustomerCredit so the customer's cash isn't lost.
      const newestFirst = [...inv.paymentAllocations].sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
      );
      let remainingExcess = excess;
      const refundsByPayment = new Map<string, number>();
      for (const a of newestFirst) {
        if (remainingExcess <= 0.001) break;
        const aAmt = Number(a.amount);
        if (aAmt <= remainingExcess + 0.001) {
          // Remove this allocation entirely.
          await tx.paymentAllocation.delete({ where: { id: a.id } });
          refundsByPayment.set(
            a.paymentId,
            round3((refundsByPayment.get(a.paymentId) ?? 0) + aAmt),
          );
          remainingExcess = round3(remainingExcess - aAmt);
        } else {
          // Trim this allocation.
          const trimmedTo = round3(aAmt - remainingExcess);
          await tx.paymentAllocation.update({
            where: { id: a.id },
            data: { amount: trimmedTo },
          });
          refundsByPayment.set(
            a.paymentId,
            round3(
              (refundsByPayment.get(a.paymentId) ?? 0) + remainingExcess,
            ),
          );
          remainingExcess = 0;
          break;
        }
      }

      // Convert the trimmed amounts into CustomerCredits (one per origin payment).
      for (const [paymentId, refundAmt] of refundsByPayment.entries()) {
        if (refundAmt <= 0.001) continue;
        const payment = await tx.payment.findUniqueOrThrow({
          where: { id: paymentId },
          select: { customerId: true, voucherNumber: true },
        });
        const customerId = payment.customerId ?? inv.customerId;
        await tx.customerCredit.create({
          data: {
            customerId,
            amount: refundAmt,
            // balance is derived (amount - appliedTotal); appliedTotal defaults to 0.
            sourcePaymentId: paymentId,
            status: 'OPEN',
            notes: `Excess from invoice ${inv.number} after edit`,
          },
        });
        // Post offsetting journal: original receipt credited AR for this amount;
        // now move that credit from AR back to Customer Advances.
        await this.postExcessToAdvances(tx, customerId, refundAmt, inv.id);
        // Auto-apply this credit to the customer's other open invoices.
        await this.credits.autoApplyToOldest(customerId, refundAmt, tx);
      }
      paid = grand;
      excess = 0;
    }

    const status = paid >= grand - 0.001 ? 'PAID' : paid > 0 ? 'PARTIAL' : 'OPEN';
    await tx.invoice.update({
      where: { id },
      data: { paidTotal: round3(paid), status },
    });
  }

  /**
   * Post a JOURNAL voucher that reclassifies an overpaid amount from AR to
   * Customer Advances. The original RECEIPT voucher remains intact (audit).
   *
   *   Dr Accounts Receivable        amount     (reverses AR credit from original receipt)
   *     Cr Customer Advances        amount     (raises liability owed back to customer)
   */
  private async postExcessToAdvances(
    tx: Tx,
    customerId: string,
    amount: number,
    invoiceId: string,
  ) {
    const ar = await ensureAccount(tx, '1100', 'Accounts Receivable', 'ASSET');
    const advances = await ensureAccount(tx, '2300', 'Customer Advances', 'LIABILITY');
    const voucherNumber = await this.numbering.allocate({
      docType: DocType.JOURNAL_VOUCHER,
    });
    const entries = [
      {
        accountId: ar.id,
        customerId,
        invoiceId,
        debit: round3(amount),
        credit: 0,
      },
      {
        accountId: advances.id,
        customerId,
        invoiceId,
        debit: 0,
        credit: round3(amount),
      },
    ];
    assertBalanced(entries);
    await tx.voucher.create({
      data: {
        number: voucherNumber,
        type: 'JOURNAL',
        narration: `Reclass overpayment to advances (invoice ${invoiceId})`,
        refType: 'Invoice',
        refId: invoiceId,
        postedAt: new Date(),
        entries: { create: entries },
      },
    });
  }

  // ─────────────────────────── Ledger / stock helpers ───────────────────────────

  /**
   * Reverse the SALES voucher previously posted for this invoice.
   *
   * To preserve the audit trail, we don't delete the original — instead we
   * post a balanced REVERSAL JOURNAL voucher that flips its entries:
   *   Dr Sales / VAT Output                Cr Accounts Receivable
   */
  private async reverseLedgerForInvoice(tx: Tx, invoiceId: string) {
    const original = await tx.voucher.findFirst({
      where: { refType: 'Invoice', refId: invoiceId, type: 'SALES' },
      include: { entries: true },
      orderBy: { createdAt: 'desc' },
    });
    if (!original) return; // nothing to reverse
    const entries = original.entries.map((e) => ({
      accountId: e.accountId,
      customerId: e.customerId ?? undefined,
      invoiceId: e.invoiceId ?? undefined,
      debit: Number(e.credit), // flipped
      credit: Number(e.debit),
      narration: `Reversal of ${original.number}`,
    }));
    assertBalanced(entries);
    const reversalNumber = await this.numbering.allocate({
      docType: DocType.JOURNAL_VOUCHER,
    });
    await tx.voucher.create({
      data: {
        number: reversalNumber,
        type: 'JOURNAL',
        narration: `Reversal of SALES voucher ${original.number}`,
        refType: 'Invoice',
        refId: invoiceId,
        postedAt: new Date(),
        entries: { create: entries },
      },
    });
  }

  /**
   * Reverse stock consumption from a previous post: walk the StockMovement
   * rows we wrote with refType='Invoice', refId=invoiceId, and post inverse
   * movements (restoring Item.currentStock).
   */
  private async reverseStockForInvoice(tx: Tx, invoiceId: string) {
    const movements = await tx.stockMovement.findMany({
      where: { refType: 'Invoice', refId: invoiceId, reason: 'INVOICE' },
    });
    if (!movements.length) return;
    // Filter to rows we haven't already reversed (avoid double-undo when an
    // invoice is edited multiple times). A reversal row carries reason='INVOICE_REVERSAL'.
    // We can detect already-reversed rows by checking whether a matching reversal exists.
    const reversed = await tx.stockMovement.findMany({
      where: { refType: 'Invoice', refId: invoiceId, reason: 'INVOICE_REVERSAL' },
    });
    const reversedDeltaByItem = new Map<string, number>();
    for (const r of reversed) {
      reversedDeltaByItem.set(
        r.itemId,
        (reversedDeltaByItem.get(r.itemId) ?? 0) + Number(r.delta),
      );
    }
    // Aggregate to one reverse delta per item first, then issue one update +
    // one batched insert instead of two round trips per original movement row.
    const netByItem = new Map<string, number>();
    for (const m of movements) {
      netByItem.set(m.itemId, (netByItem.get(m.itemId) ?? 0) + Number(m.delta));
    }
    const reversals: { itemId: string; reverseDelta: number }[] = [];
    for (const [itemId, rawDelta] of netByItem.entries()) {
      const alreadyReversed = reversedDeltaByItem.get(itemId) ?? 0;
      const netDelta = rawDelta + alreadyReversed; // delta is negative
      if (netDelta >= -0.001) continue; // already fully reversed
      reversals.push({ itemId, reverseDelta: -netDelta }); // positive, restoring stock
    }
    if (!reversals.length) return;
    await Promise.all(
      reversals.map((r) =>
        tx.item.update({ where: { id: r.itemId }, data: { currentStock: { increment: r.reverseDelta } } }),
      ),
    );
    await tx.stockMovement.createMany({
      data: reversals.map((r) => ({
        itemId: r.itemId,
        delta: r.reverseDelta,
        reason: 'INVOICE_REVERSAL',
        refType: 'Invoice',
        refId: invoiceId,
      })),
    });
  }

  /** Same as consumeStock() but inside an outer transaction. */
  private async consumeStockWithin(tx: Tx, invoiceId: string) {
    const items = await tx.invoiceItem.findMany({
      where: { invoiceId, itemId: { not: null } },
    });
    if (!items.length) return;
    const itemIds = Array.from(new Set(items.map((i) => i.itemId!).filter(Boolean)));
    const stocks = await tx.item.findMany({
      where: { id: { in: itemIds } },
      select: { id: true, name: true, currentStock: true },
    });
    const need = new Map<string, number>();
    for (const i of items) {
      need.set(i.itemId!, (need.get(i.itemId!) ?? 0) + Number(i.quantity));
    }
    for (const s of stocks) {
      const want = need.get(s.id) ?? 0;
      if (Number(s.currentStock) < want) {
        throw new BadRequestException(
          `Not enough stock for "${s.name}" (need ${want}, have ${s.currentStock})`,
        );
      }
    }
    // One update per distinct item (not per line) + a single batched insert
    // for the movement rows, instead of two round trips per line item.
    await Promise.all(
      Array.from(need.entries()).map(([itemId, qty]) =>
        tx.item.update({ where: { id: itemId }, data: { currentStock: { decrement: qty } } }),
      ),
    );
    await tx.stockMovement.createMany({
      data: Array.from(need.entries()).map(([itemId, qty]) => ({
        itemId,
        delta: -qty,
        reason: 'INVOICE',
        refType: 'Invoice',
        refId: invoiceId,
      })),
    });
  }

  /** Same as postToLedger() but inside an outer transaction. */
  private async postToLedgerWithin(tx: Tx, invoiceId: string) {
    const inv = await tx.invoice.findUniqueOrThrow({
      where: { id: invoiceId },
      include: { items: true },
    });
    const ar = await ensureAccount(tx, '1100', 'Accounts Receivable', 'ASSET');
    const sales = await ensureAccount(tx, '4000', 'Sales — Service', 'INCOME');
    const vat = await ensureAccount(tx, '2200', 'VAT Output', 'LIABILITY');

    const voucherNumber = await this.numbering.allocate({
      docType: DocType.JOURNAL_VOUCHER,
    });
    const entries = [
      {
        accountId: ar.id,
        customerId: inv.customerId,
        invoiceId: inv.id,
        debit: round3(Number(inv.grandTotal)),
        credit: 0,
      },
      {
        accountId: sales.id,
        invoiceId: inv.id,
        debit: 0,
        credit: round3(Number(inv.subTotal)),
      },
      {
        accountId: vat.id,
        invoiceId: inv.id,
        debit: 0,
        credit: round3(Number(inv.vatTotal)),
      },
    ];
    assertBalanced(entries);
    await tx.voucher.create({
      data: {
        number: voucherNumber,
        type: 'SALES',
        narration: `Auto-post: ${inv.number}`,
        refType: 'Invoice',
        refId: inv.id,
        postedAt: new Date(),
        entries: { create: entries },
      },
    });
  }

  private async consumeStock(invoiceId: string) {
    await this.prisma.$transaction((tx) => this.consumeStockWithin(tx, invoiceId));
  }

  private async postToLedger(invoiceId: string) {
    await this.prisma.$transaction((tx) => this.postToLedgerWithin(tx, invoiceId));
  }
}

function invoiceDocType(t: InvoiceType): DocType {
  switch (t) {
    case 'PROFORMA_INVOICE':
      return DocType.PROFORMA_INVOICE;
    case 'TAX_INVOICE':
      return DocType.TAX_INVOICE;
    default:
      return DocType.SALES_INVOICE;
  }
}
