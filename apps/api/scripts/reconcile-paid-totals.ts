/**
 * Post-migration sanity script — reconcile Invoice.paidTotal with the sum
 * of PaymentAllocation + CreditApplication for every invoice.
 *
 * Read-only: logs diffs, does not write. Exits 0 if clean, 1 if any diff
 * exceeds the rounding tolerance.
 *
 * Usage:
 *   ts-node apps/api/scripts/reconcile-paid-totals.ts
 *
 * Contract: docs/feature-contracts/invoice-edit-payments-statement.md §5.2
 */
import { Prisma, PrismaClient } from '@prisma/client';

const TOLERANCE = 0.001; // matches the contract's §2.3 paidTotal tolerance.

const prisma = new PrismaClient();

interface Diff {
  invoiceId: string;
  number: string;
  status: string;
  storedPaid: number;
  computedPaid: number;
  delta: number;
  grandTotal: number;
}

function toNumber(d: Prisma.Decimal | number | null | undefined): number {
  if (d === null || d === undefined) return 0;
  return typeof d === 'number' ? d : Number(d.toString());
}

async function computePaid(invoiceId: string): Promise<number> {
  const [allocAgg, creditAgg] = await Promise.all([
    prisma.paymentAllocation.aggregate({
      _sum: { amount: true },
      where: { invoiceId },
    }),
    prisma.creditApplication.aggregate({
      _sum: { amount: true },
      where: { invoiceId },
    }),
  ]);
  return toNumber(allocAgg._sum.amount) + toNumber(creditAgg._sum.amount);
}

async function main(): Promise<void> {
  const total = await prisma.invoice.count();
  console.log(`Reconciling ${total} invoices …`);

  const pageSize = 200;
  const diffs: Diff[] = [];
  let scanned = 0;

  for (let cursor: string | undefined; ; ) {
    const batch = await prisma.invoice.findMany({
      take: pageSize,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { id: 'asc' },
      select: {
        id: true,
        number: true,
        status: true,
        grandTotal: true,
        paidTotal: true,
      },
    });
    if (batch.length === 0) break;

    for (const inv of batch) {
      const computed = await computePaid(inv.id);
      const stored = toNumber(inv.paidTotal);
      const delta = computed - stored;
      if (Math.abs(delta) > TOLERANCE) {
        diffs.push({
          invoiceId: inv.id,
          number: inv.number,
          status: inv.status,
          storedPaid: stored,
          computedPaid: computed,
          delta,
          grandTotal: toNumber(inv.grandTotal),
        });
      }
    }

    scanned += batch.length;
    cursor = batch[batch.length - 1]?.id;
    process.stdout.write(`  scanned ${scanned}/${total}\r`);
    if (batch.length < pageSize) break;
  }
  process.stdout.write('\n');

  if (diffs.length === 0) {
    console.log('OK: all invoice paidTotals reconcile within tolerance.');
    return;
  }

  console.log(`\nFOUND ${diffs.length} diff(s):`);
  for (const d of diffs) {
    console.log(
      `  ${d.number} [${d.status}] stored=${d.storedPaid.toFixed(3)} ` +
        `computed=${d.computedPaid.toFixed(3)} delta=${d.delta.toFixed(3)} ` +
        `grand=${d.grandTotal.toFixed(3)} id=${d.invoiceId}`,
    );
  }
  process.exitCode = 1;
}

main()
  .catch((err) => {
    console.error('Reconcile failed:', err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
