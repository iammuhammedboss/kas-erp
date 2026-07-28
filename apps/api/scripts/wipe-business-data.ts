/**
 * Wipe ALL business / transactional data, keeping login + configuration.
 *
 *   DELETES: customers (incl. insurance companies), vehicles, insurance claims,
 *            quotations, job cards, invoices, payments, allocations, credits,
 *            vouchers + ledger entries, inventory items + stock movements,
 *            purchase bills, photos, damage reports, audit log, and the
 *            per-insurer document-number series. Resets all numbering counters.
 *
 *   KEEPS:   users (admin login), settings (company profile, VAT, etc.),
 *            departments, job statuses, job priorities, damage categories,
 *            item categories, chart of accounts, sticker templates.
 *
 * Run as root from the repo root (loads the project .env automatically):
 *   node -r ts-node/register/transpile-only apps/api/scripts/wipe-business-data.ts --yes
 */
import * as path from 'path';
import * as dotenv from 'dotenv';
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  if (!process.argv.includes('--yes')) {
    console.error('Refusing to run without --yes (this permanently deletes all business data).');
    process.exit(1);
  }

  const before = {
    customers: await prisma.customer.count(),
    vehicles: await prisma.vehicle.count(),
    quotations: await prisma.quotation.count(),
    jobCards: await prisma.jobCard.count(),
    invoices: await prisma.invoice.count(),
    items: await prisma.item.count(),
  };
  console.log('Before:', JSON.stringify(before));

  await prisma.$transaction(async (tx) => {
    // Accounting (leaf first)
    await tx.ledgerEntry.deleteMany({});
    await tx.voucher.deleteMany({});
    // Payments / credits — CustomerCredit.sourcePaymentId → Payment, so credits first
    await tx.creditApplication.deleteMany({});
    await tx.customerCredit.deleteMany({});
    await tx.paymentAllocation.deleteMany({});
    await tx.payment.deleteMany({});
    // Invoices
    await tx.invoiceItem.deleteMany({});
    await tx.invoice.deleteMany({});
    // Job cards + children
    await tx.jobCardAssignment.deleteMany({});
    await tx.jobCardTask.deleteMany({});
    await tx.jobCardItem.deleteMany({});
    await tx.damageMark.deleteMany({});
    await tx.damageReport.deleteMany({});
    await tx.vehiclePhoto.deleteMany({});
    await tx.jobCard.deleteMany({});
    // Quotations
    await tx.quotationItem.deleteMany({});
    await tx.quotation.deleteMany({});
    // Purchases + inventory
    await tx.purchaseBillItem.deleteMany({});
    await tx.purchaseBill.deleteMany({});
    await tx.stockMovement.deleteMany({});
    await tx.item.deleteMany({});
    // Vehicles / claims / customers
    await tx.insuranceClaim.deleteMany({});
    await tx.vehicle.deleteMany({});
    await tx.customerDocument.deleteMany({});
    // Per-insurer numbering series reference customers — drop before customers
    await tx.documentNumberSeries.deleteMany({ where: { customerId: { not: null } } });
    await tx.customer.deleteMany({});
    await tx.auditLog.deleteMany({});
    // Reset remaining (global) numbering counters back to their start
    await tx.$executeRawUnsafe('UPDATE "DocumentNumberSeries" SET "nextNumber" = "startNumber"');
  });

  const after = {
    customers: await prisma.customer.count(),
    vehicles: await prisma.vehicle.count(),
    quotations: await prisma.quotation.count(),
    jobCards: await prisma.jobCard.count(),
    invoices: await prisma.invoice.count(),
    items: await prisma.item.count(),
    users: await prisma.user.count(),
    settings: await prisma.setting.count(),
    numberSeries: await prisma.documentNumberSeries.count(),
  };
  console.log('After:', JSON.stringify(after));
  console.log('Done — business data wiped, login + config kept.');
}

main()
  .catch((e) => {
    console.error('Wipe failed (no changes committed):', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
