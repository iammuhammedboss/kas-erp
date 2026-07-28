-- Migration: align Payment / PaymentAllocation / CustomerCredit / CreditApplication
-- with the contract at docs/feature-contracts/invoice-edit-payments-statement.md.
--
-- The prior migration 20260525120000 created skeletal tables. This migration:
--   1. Backfills Payment.customerId from invoice.customerId and enforces NOT NULL.
--   2. Adds @@index([customerId, date]) on Payment.
--   3. Adds @@unique([paymentId, invoiceId]) on PaymentAllocation.
--   4. Backfills 1 PaymentAllocation row per legacy Payment.invoiceId where missing.
--   5. Renames CustomerCredit.originPaymentId → sourcePaymentId (with UNIQUE).
--   6. Renames CustomerCredit.balance → appliedTotal AND inverts semantics
--      (appliedTotal = amount - balance). Adds default 0.
--   7. Adds CustomerCredit.reference column.
--   8. Switches CustomerCredit.status from enum CustomerCreditStatus to TEXT
--      with values OPEN|APPLIED (data mapped: AVAILABLE→OPEN, CONSUMED→APPLIED,
--      REFUNDED→APPLIED). Drops the enum afterwards.
--   9. Adds UNIQUE on CreditApplication.voucherNumber.
--  10. Switches CreditApplication.creditId FK to ON DELETE CASCADE (was RESTRICT).
--
-- NOTE on backfill IDs: existing IDs are cuid()-style opaque strings. We use
-- gen_random_uuid()::text for backfilled allocation rows because IDs are
-- opaque — no app code parses them.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ──────────────────────────────────────────────────────────────────────────────
-- 1. Payment.customerId: backfill then enforce NOT NULL
-- ──────────────────────────────────────────────────────────────────────────────
UPDATE "Payment" p
   SET "customerId" = i."customerId"
  FROM "Invoice" i
 WHERE p."invoiceId" = i."id"
   AND p."customerId" IS NULL;

-- Any remaining NULLs would block the NOT NULL alter. Fail loud rather than
-- silently dropping rows.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "Payment" WHERE "customerId" IS NULL) THEN
    RAISE EXCEPTION 'Payment.customerId backfill incomplete — some rows still NULL';
  END IF;
END $$;

-- Drop old SET NULL FK and re-add with stricter RESTRICT (required NOT NULL).
ALTER TABLE "Payment" DROP CONSTRAINT IF EXISTS "Payment_customerId_fkey";
ALTER TABLE "Payment" ALTER COLUMN "customerId" SET NOT NULL;
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_customerId_fkey"
  FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Replace single-column index with composite (customerId, date).
DROP INDEX IF EXISTS "Payment_customerId_idx";
CREATE INDEX "Payment_customerId_date_idx" ON "Payment"("customerId", "date");

-- ──────────────────────────────────────────────────────────────────────────────
-- 2. PaymentAllocation: backfill 1 row per legacy Payment.invoiceId, then UNIQUE
-- ──────────────────────────────────────────────────────────────────────────────
INSERT INTO "PaymentAllocation" ("id", "paymentId", "invoiceId", "amount", "createdAt")
SELECT
  gen_random_uuid()::text,
  p."id",
  p."invoiceId",
  p."amount",
  p."createdAt"
  FROM "Payment" p
 WHERE p."invoiceId" IS NOT NULL
   AND NOT EXISTS (
     SELECT 1 FROM "PaymentAllocation" a
      WHERE a."paymentId" = p."id" AND a."invoiceId" = p."invoiceId"
   );

CREATE UNIQUE INDEX "PaymentAllocation_paymentId_invoiceId_key"
  ON "PaymentAllocation"("paymentId", "invoiceId");

-- ──────────────────────────────────────────────────────────────────────────────
-- 3. CustomerCredit: rename columns, add reference, swap status enum → text
-- ──────────────────────────────────────────────────────────────────────────────

-- 3a. Rename originPaymentId → sourcePaymentId (preserves data + FK).
ALTER TABLE "CustomerCredit" DROP CONSTRAINT IF EXISTS "CustomerCredit_originPaymentId_fkey";
ALTER TABLE "CustomerCredit" RENAME COLUMN "originPaymentId" TO "sourcePaymentId";
CREATE UNIQUE INDEX "CustomerCredit_sourcePaymentId_key"
  ON "CustomerCredit"("sourcePaymentId");
ALTER TABLE "CustomerCredit" ADD CONSTRAINT "CustomerCredit_sourcePaymentId_fkey"
  FOREIGN KEY ("sourcePaymentId") REFERENCES "Payment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- 3b. Add appliedTotal (inverse of balance). Compute from existing balance.
ALTER TABLE "CustomerCredit" ADD COLUMN "appliedTotal" DECIMAL(14,3) NOT NULL DEFAULT 0;
UPDATE "CustomerCredit" SET "appliedTotal" = "amount" - "balance";
ALTER TABLE "CustomerCredit" DROP COLUMN "balance";

-- 3c. Add reference column.
ALTER TABLE "CustomerCredit" ADD COLUMN "reference" TEXT;

-- 3d. Switch status from enum CustomerCreditStatus to TEXT OPEN|APPLIED.
ALTER TABLE "CustomerCredit" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "CustomerCredit"
  ALTER COLUMN "status" TYPE TEXT
  USING CASE "status"::text
          WHEN 'AVAILABLE' THEN 'OPEN'
          WHEN 'CONSUMED'  THEN 'APPLIED'
          WHEN 'REFUNDED'  THEN 'APPLIED'
          ELSE 'OPEN'
        END;
ALTER TABLE "CustomerCredit" ALTER COLUMN "status" SET DEFAULT 'OPEN';
DROP TYPE IF EXISTS "CustomerCreditStatus";

-- ──────────────────────────────────────────────────────────────────────────────
-- 4. CreditApplication: UNIQUE voucherNumber + cascade on creditId delete
-- ──────────────────────────────────────────────────────────────────────────────
CREATE UNIQUE INDEX "CreditApplication_voucherNumber_key"
  ON "CreditApplication"("voucherNumber");

ALTER TABLE "CreditApplication" DROP CONSTRAINT IF EXISTS "CreditApplication_creditId_fkey";
ALTER TABLE "CreditApplication" ADD CONSTRAINT "CreditApplication_creditId_fkey"
  FOREIGN KEY ("creditId") REFERENCES "CustomerCredit"("id") ON DELETE CASCADE ON UPDATE CASCADE;
