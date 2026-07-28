import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { round3 } from '../../common/totals';

export interface StatementEntry {
  id: string;
  date: Date;
  voucherNumber: string | null;
  voucherType: string | null;
  invoiceNumber: string | null;
  refType: string | null;
  refId: string | null;
  narration: string | null;
  debit: number;
  credit: number;
  balance: number;
}

export interface StatementResult {
  customer: { id: string; name: string; vatin: string | null; code: string };
  from: Date | null;
  to: Date | null;
  openingBalance: number;
  closingBalance: number;
  entries: StatementEntry[];
  truncated: boolean;
}

// Safety backstop for full-history requests (no from/to) on an old, active
// account — without this a multi-year account returns its entire ledger in
// one response with no bound at all.
const MAX_ENTRIES = 5000;

/**
 * Customer statement of account.
 *
 *  openingBalance = Σ (debit - credit) for ledger entries dated before `from`
 *  entries        = ledger entries within [from, to] with running balance
 *  closingBalance = openingBalance + Σ (debit - credit) within window
 *
 * When `from`/`to` are omitted, the entire ledger history is returned and the
 * opening balance is zero.
 */
@Injectable()
export class CustomerStatementService {
  constructor(private prisma: PrismaService) {}

  async getStatement(opts: {
    customerId: string;
    from?: string | Date | null;
    to?: string | Date | null;
  }): Promise<StatementResult> {
    const customer = await this.prisma.customer.findUnique({
      where: { id: opts.customerId },
      select: { id: true, name: true, vatin: true, code: true },
    });
    if (!customer) throw new NotFoundException('Customer not found');

    const from = opts.from ? new Date(opts.from) : null;
    const to = opts.to ? new Date(opts.to) : null;

    // Opening balance = sum of debits/credits strictly before `from`.
    let openingBalance = 0;
    if (from) {
      const agg = await this.prisma.ledgerEntry.aggregate({
        where: { customerId: customer.id, date: { lt: from } },
        _sum: { debit: true, credit: true },
      });
      openingBalance = round3(
        Number(agg._sum.debit ?? 0) - Number(agg._sum.credit ?? 0),
      );
    }

    const rows = await this.prisma.ledgerEntry.findMany({
      where: {
        customerId: customer.id,
        ...(from || to
          ? {
              date: {
                ...(from ? { gte: from } : {}),
                ...(to ? { lte: to } : {}),
              },
            }
          : {}),
      },
      include: {
        voucher: { select: { number: true, type: true, refType: true, refId: true } },
        invoice: { select: { number: true } },
      },
      orderBy: [{ date: 'asc' }, { id: 'asc' }],
      take: MAX_ENTRIES + 1,
    });

    const truncated = rows.length > MAX_ENTRIES;
    if (truncated) rows.length = MAX_ENTRIES;

    // Sort by date asc, then by voucher number (string) asc, then by entry id.
    rows.sort((a, b) => {
      const da = a.date.getTime();
      const db = b.date.getTime();
      if (da !== db) return da - db;
      const va = a.voucher?.number ?? '';
      const vb = b.voucher?.number ?? '';
      if (va !== vb) return va < vb ? -1 : 1;
      return a.id < b.id ? -1 : 1;
    });

    let balance = openingBalance;
    const entries: StatementEntry[] = rows.map((r) => {
      const debit = Number(r.debit);
      const credit = Number(r.credit);
      balance = round3(balance + debit - credit);
      return {
        id: r.id,
        date: r.date,
        voucherNumber: r.voucher?.number ?? null,
        voucherType: r.voucher?.type ?? null,
        invoiceNumber: r.invoice?.number ?? null,
        refType: r.voucher?.refType ?? null,
        refId: r.voucher?.refId ?? null,
        narration: r.narration,
        debit,
        credit,
        balance,
      };
    });

    return {
      customer,
      from,
      to,
      openingBalance,
      closingBalance: balance,
      entries,
      truncated,
    };
  }
}
