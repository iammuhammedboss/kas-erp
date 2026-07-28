import { Injectable } from '@nestjs/common';
import { DocType, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

interface AllocateOptions {
  docType: DocType;
  customerId?: string | null;     // for insurance alias series
  financialYear?: string | null;  // optional override; otherwise inferred
  branchCode?: string | null;
}

@Injectable()
export class NumberingService {
  constructor(private prisma: PrismaService) {}

  /**
   * Allocate the next document number atomically.
   * Format: prefix + sep + [alias + sep] + [FY + sep] + padded(number)
   *   e.g. "SQ-2026-0002", "KHT-DHI-10001", "SI-2026-0073"
   */
  async allocate(opts: AllocateOptions): Promise<string> {
    const fy = opts.financialYear ?? String(new Date().getFullYear());

    return this.prisma.$transaction(async (tx) => {
      let series = null;

      // Customer-specific series (e.g. a per-insurer series like "KHT-DHI-…")
      // are continuous and NOT bound to a financial year, so match them on
      // (docType, customerId) alone — otherwise they never match and we wrongly
      // fall through to the global "SI-2026-…" series.
      if (opts.customerId) {
        series = await tx.documentNumberSeries.findFirst({
          where: {
            docType: opts.docType,
            customerId: opts.customerId,
            branchCode: opts.branchCode ?? null,
            active: true,
          },
        });
      }

      // Global (year-bound) series for this docType when there's no customer match.
      if (!series) {
        series = await tx.documentNumberSeries.findFirst({
          where: {
            docType: opts.docType,
            customerId: null,
            financialYear: fy,
            branchCode: opts.branchCode ?? null,
            active: true,
          },
        });
      }

      // Auto-create a default series if none exists (lazy bootstrap)
      if (!series) {
        series = await tx.documentNumberSeries.create({
          data: {
            docType: opts.docType,
            prefix: defaultPrefix(opts.docType),
            financialYear: fy,
            branchCode: opts.branchCode ?? null,
            startNumber: 1,
            nextNumber: 1,
            padding: 4,
            separator: '-',
            active: true,
          },
        });
      }

      const number = series.nextNumber;
      const padded = String(number).padStart(series.padding, '0');
      const parts = [series.prefix];
      if (series.customerAlias) parts.push(series.customerAlias);
      else if (series.financialYear) parts.push(series.financialYear);
      parts.push(padded);
      const formatted = parts.join(series.separator);

      await tx.documentNumberSeries.update({
        where: { id: series.id },
        data: { nextNumber: { increment: 1 } },
      });
      return formatted;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }
}

function defaultPrefix(t: DocType): string {
  return {
    QUOTATION: 'SQ',
    JOB_CARD: 'JC',
    PROFORMA_INVOICE: 'PI',
    TAX_INVOICE: 'TI',
    SALES_INVOICE: 'SI',
    PURCHASE_BILL: 'PB',
    RECEIPT_VOUCHER: 'RV',
    PAYMENT_VOUCHER: 'PV',
    SALARY_VOUCHER: 'SAL',
    JOURNAL_VOUCHER: 'JV',
  }[t];
}
