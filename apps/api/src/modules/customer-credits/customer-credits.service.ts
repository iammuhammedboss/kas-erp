import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DocType, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { NumberingService } from '../numbering/numbering.service';
import { round3 } from '../../common/totals';

type Tx = Prisma.TransactionClient;

/**
 * Customer credit (advance) management.
 *
 * Schema invariants (matches the locked schema):
 *   - amount          = the original credit (immutable once created)
 *   - appliedTotal    = running sum of CreditApplication.amount on this credit
 *   - balance         = amount - appliedTotal  (computed on read)
 *   - status          = "OPEN" while balance > 0, "APPLIED" when fully drawn down,
 *                       "REFUNDED" once the cash has been returned to the customer.
 *
 * Credits arise when:
 *   - A customer payment exceeds the allocated invoices (excess → CustomerCredit)
 *   - An invoice edit reduces the grand total below paidTotal (excess → CustomerCredit)
 *
 * Credits can be:
 *   - Auto-applied to the oldest open invoice for the same customer (recursive)
 *   - Manually applied to a specific invoice
 *   - Refunded back to cash/bank (PAYMENT voucher)
 *
 * Every credit movement posts a balanced journal voucher.
 *   apply():  Dr Accounts Receivable        Cr Accounts Receivable (per-invoice tagged)
 *             Both lines are customerId-tagged; net AR change is zero but the
 *             per-invoice credit lands on the target invoice via LedgerEntry.invoiceId.
 *   refund(): Dr Customer Advances (2300)   Cr Cash/Bank (1000/1010)
 */
@Injectable()
export class CustomerCreditsService {
  constructor(
    private prisma: PrismaService,
    private numbering: NumberingService,
  ) {}

  // ─────────────────────────── Public API ───────────────────────────

  /** Return a credit's remaining balance = amount - appliedTotal. */
  static balanceOf(c: {
    amount: Prisma.Decimal | number | string;
    appliedTotal: Prisma.Decimal | number | string;
  }): number {
    return round3(Number(c.amount) - Number(c.appliedTotal));
  }

  async list(customerId: string) {
    const rows = await this.prisma.customerCredit.findMany({
      where: { customerId, status: 'OPEN' },
      orderBy: { createdAt: 'asc' },
      include: { applications: { include: { invoice: { select: { number: true } } } } },
    });
    return rows
      .map((c) => ({ ...c, balance: CustomerCreditsService.balanceOf(c) }))
      .filter((c) => c.balance > 0.001);
  }

  async apply(params: { creditId: string; invoiceId: string; amount: number }) {
    const amount = round3(Number(params.amount));
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('Apply amount must be greater than zero');
    }
    return this.prisma.$transaction(async (tx) => {
      await this.applyChecked(tx, {
        creditId: params.creditId,
        invoiceId: params.invoiceId,
        amount,
      });
      return tx.customerCredit.findUniqueOrThrow({
        where: { id: params.creditId },
        include: { applications: true },
      });
    });
  }

  /**
   * Auto-apply open credits to the oldest still-open invoices for the customer.
   *
   * @param amountHint  When given, cap total applied at this amount (used when
   *                    a fresh credit just landed and we want to drain only it,
   *                    not other older credits the customer also has).
   * @param opts        excludeInvoiceIds: skip these invoices (typically the
   *                    just-recomputed invoice that generated the excess).
   *                    sourceCreditId: when set, only this one credit is the
   *                    source of the drain (used to keep credit pools isolated).
   */
  async autoApplyToOldest(
    customerId: string,
    amountHint?: number,
    tx?: Tx,
    opts?: { excludeInvoiceIds?: string[]; sourceCreditId?: string },
  ): Promise<void> {
    if (tx) {
      await this.autoApplyWithin(tx, customerId, amountHint, opts);
      return;
    }
    await this.prisma.$transaction((innerTx) =>
      this.autoApplyWithin(innerTx, customerId, amountHint, opts),
    );
  }

  async refund(params: { creditId: string; method?: string }) {
    return this.prisma.$transaction(async (tx) => {
      const credit = await tx.customerCredit.findUnique({
        where: { id: params.creditId },
      });
      if (!credit) throw new NotFoundException('Credit not found');
      if (credit.status !== 'OPEN') {
        throw new BadRequestException('Only OPEN credits can be refunded');
      }
      const balance = CustomerCreditsService.balanceOf(credit);
      if (balance <= 0.001) {
        throw new BadRequestException('Credit balance is zero');
      }
      const method = (params.method ?? 'CASH').toUpperCase();
      if (!['CASH', 'BANK', 'CARD', 'TRANSFER'].includes(method)) {
        throw new BadRequestException(`Invalid refund method: ${method}`);
      }

      const advances = await ensureAccount(
        tx,
        '2300',
        'Customer Advances',
        'LIABILITY',
      );
      const cashOrBank =
        method === 'CASH'
          ? await ensureAccount(tx, '1000', 'Cash', 'ASSET')
          : await ensureAccount(tx, '1010', 'Bank', 'ASSET');

      const number = await this.numbering.allocate({
        docType: DocType.PAYMENT_VOUCHER,
      });
      const entries = [
        {
          accountId: advances.id,
          customerId: credit.customerId,
          debit: balance,
          credit: 0,
        },
        { accountId: cashOrBank.id, debit: 0, credit: balance },
      ];
      assertBalanced(entries);
      await tx.voucher.create({
        data: {
          number,
          type: 'PAYMENT',
          narration: `Refund customer advance (${method})`,
          refType: 'CustomerCredit',
          refId: credit.id,
          postedAt: new Date(),
          entries: { create: entries },
        },
      });
      // Set appliedTotal == amount so balance is zero, and mark REFUNDED.
      return tx.customerCredit.update({
        where: { id: credit.id },
        data: { appliedTotal: credit.amount, status: 'REFUNDED' },
      });
    });
  }

  // ─────────────────────────── Internal helpers ───────────────────────────

  /**
   * Validate (credit, invoice, amount) and apply. Used by both the public
   * apply() and autoApplyToOldest().
   */
  private async applyChecked(
    tx: Tx,
    params: { creditId: string; invoiceId: string; amount: number },
  ) {
    const amount = round3(params.amount);
    if (amount <= 0) return;

    const credit = await tx.customerCredit.findUnique({
      where: { id: params.creditId },
    });
    if (!credit) throw new NotFoundException('Credit not found');
    if (credit.status !== 'OPEN') {
      throw new BadRequestException('Credit is not OPEN');
    }
    const balance = CustomerCreditsService.balanceOf(credit);
    if (amount > balance + 0.001) {
      throw new BadRequestException(
        `Credit balance is ${balance.toFixed(3)} but requested ${amount.toFixed(3)}`,
      );
    }
    const invoice = await tx.invoice.findUnique({
      where: { id: params.invoiceId },
    });
    if (!invoice) throw new NotFoundException('Invoice not found');
    if (invoice.customerId !== credit.customerId) {
      throw new BadRequestException(
        'Credit and invoice belong to different customers',
      );
    }
    if (invoice.status === 'CANCELLED') {
      throw new BadRequestException(
        'Cannot apply credit to a cancelled invoice',
      );
    }
    const outstanding = round3(
      Number(invoice.grandTotal) - Number(invoice.paidTotal),
    );
    if (amount > outstanding + 0.001) {
      throw new BadRequestException(
        `Invoice outstanding is ${outstanding.toFixed(3)} but requested ${amount.toFixed(3)}`,
      );
    }

    await this.applyOnce(tx, {
      creditId: credit.id,
      customerId: credit.customerId,
      invoiceId: invoice.id,
      amount,
    });
  }

  /** Caller must have already validated. Performs the bookkeeping. */
  private async applyOnce(
    tx: Tx,
    params: {
      creditId: string;
      customerId: string;
      invoiceId: string;
      amount: number;
    },
  ) {
    const amount = round3(params.amount);
    if (amount <= 0) return;

    const ar = await ensureAccount(tx, '1100', 'Accounts Receivable', 'ASSET');
    const voucherNumber = await this.numbering.allocate({
      docType: DocType.JOURNAL_VOUCHER,
    });
    // Two-entry journal that nets to zero on AR but tags the invoice:
    //   Dr AR (untagged)                amount      — releases the open credit balance
    //     Cr AR (invoiceId tagged)      amount      — applies to this invoice
    const entries = [
      {
        accountId: ar.id,
        customerId: params.customerId,
        debit: amount,
        credit: 0,
        narration: `From credit ${params.creditId}`,
      },
      {
        accountId: ar.id,
        customerId: params.customerId,
        invoiceId: params.invoiceId,
        debit: 0,
        credit: amount,
        narration: 'Credit applied',
      },
    ];
    assertBalanced(entries);
    await tx.voucher.create({
      data: {
        number: voucherNumber,
        type: 'JOURNAL',
        narration: `Apply customer credit to invoice`,
        refType: 'Invoice',
        refId: params.invoiceId,
        postedAt: new Date(),
        entries: { create: entries },
      },
    });
    await tx.creditApplication.create({
      data: {
        creditId: params.creditId,
        invoiceId: params.invoiceId,
        amount,
        voucherNumber,
      },
    });

    const credit = await tx.customerCredit.findUniqueOrThrow({
      where: { id: params.creditId },
    });
    const newApplied = round3(Number(credit.appliedTotal) + amount);
    const newBalance = round3(Number(credit.amount) - newApplied);
    await tx.customerCredit.update({
      where: { id: params.creditId },
      data: {
        appliedTotal: newApplied,
        status: newBalance <= 0.001 ? 'APPLIED' : 'OPEN',
      },
    });

    // Update target invoice's paidTotal + status.
    const invoice = await tx.invoice.findUniqueOrThrow({
      where: { id: params.invoiceId },
    });
    const newPaid = round3(Number(invoice.paidTotal) + amount);
    const status =
      newPaid >= Number(invoice.grandTotal) - 0.001
        ? 'PAID'
        : newPaid > 0
          ? 'PARTIAL'
          : 'OPEN';
    await tx.invoice.update({
      where: { id: params.invoiceId },
      data: { paidTotal: newPaid, status },
    });
  }

  private async autoApplyWithin(
    tx: Tx,
    customerId: string,
    amountHint?: number,
    opts?: { excludeInvoiceIds?: string[]; sourceCreditId?: string },
  ): Promise<void> {
    let remaining = amountHint !== undefined ? round3(amountHint) : Infinity;
    const exclude = new Set(opts?.excludeInvoiceIds ?? []);
    // eslint-disable-next-line no-constant-condition
    while (true) {
      if (remaining !== Infinity && remaining <= 0.001) return;
      const creditWhere: Prisma.CustomerCreditWhereInput = opts?.sourceCreditId
        ? { id: opts.sourceCreditId, status: 'OPEN' }
        : { customerId, status: 'OPEN' };
      const credit = await tx.customerCredit.findFirst({
        where: creditWhere,
        orderBy: { createdAt: 'asc' },
      });
      if (!credit) return;
      const creditBalance = CustomerCreditsService.balanceOf(credit);
      if (creditBalance <= 0.001) {
        // Defensive: mark as APPLIED and continue.
        await tx.customerCredit.update({
          where: { id: credit.id },
          data: { status: 'APPLIED' },
        });
        continue;
      }
      const invoice = await tx.invoice.findFirst({
        where: {
          customerId,
          status: { in: ['OPEN', 'PARTIAL'] },
          ...(exclude.size ? { id: { notIn: Array.from(exclude) } } : {}),
        },
        orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
      });
      if (!invoice) return;
      const outstanding = round3(
        Number(invoice.grandTotal) - Number(invoice.paidTotal),
      );
      if (outstanding <= 0.001) {
        // Defensive: status is stale; mark as PAID and continue.
        await tx.invoice.update({
          where: { id: invoice.id },
          data: { status: 'PAID' },
        });
        continue;
      }
      const amount = round3(Math.min(creditBalance, outstanding, remaining));
      if (amount <= 0.001) return;
      await this.applyOnce(tx, {
        creditId: credit.id,
        customerId,
        invoiceId: invoice.id,
        amount,
      });
      if (remaining !== Infinity) remaining = round3(remaining - amount);
      if (opts?.sourceCreditId) {
        // After applying from a single source credit, re-loop to potentially
        // apply the rest of THAT credit to additional invoices.
        continue;
      }
    }
  }
}

// ─────────────────────────── Shared accounting helpers ───────────────────────────

export async function ensureAccount(
  tx: Tx | PrismaService,
  code: string,
  name: string,
  type: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'INCOME' | 'EXPENSE',
) {
  return tx.account.upsert({
    where: { code },
    update: {},
    create: { code, name, type },
  });
}

export interface LedgerEntryInput {
  accountId: string;
  customerId?: string;
  invoiceId?: string;
  debit?: number;
  credit?: number;
  narration?: string;
}

/**
 * Assert that a voucher's debits equal its credits. Throws if not balanced.
 * Tolerance of 0.001 OMR (one baisa) to absorb rounding noise.
 */
export function assertBalanced(entries: LedgerEntryInput[]): void {
  const dr = entries.reduce((a, e) => a + Number(e.debit ?? 0), 0);
  const cr = entries.reduce((a, e) => a + Number(e.credit ?? 0), 0);
  if (Math.abs(dr - cr) > 0.001) {
    throw new Error(
      `Voucher is unbalanced: debits=${dr.toFixed(3)} credits=${cr.toFixed(3)}`,
    );
  }
}
