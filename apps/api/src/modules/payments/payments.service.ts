import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DocType, Prisma } from '@prisma/client';
import PDFDocument from 'pdfkit';
import type { Response } from 'express';
import { PrismaService } from '../../prisma/prisma.service';
import { NumberingService } from '../numbering/numbering.service';
import { omrInWords } from '../../common/pdf/amount-words';
import {
  CustomerCreditsService,
  assertBalanced,
  ensureAccount,
} from '../customer-credits/customer-credits.service';
import { round3 } from '../../common/totals';

type Tx = Prisma.TransactionClient;

export interface PaymentAllocationInput {
  invoiceId: string;
  amount: number;
}

export interface CreatePaymentInput {
  customerId: string;
  amount: number;
  method: string;
  reference?: string;
  date?: string | Date;
  notes?: string;
  allocations: PaymentAllocationInput[];
}

const ALLOWED_METHODS = ['CASH', 'BANK', 'CARD', 'TRANSFER'];

/**
 * Customer payments.
 *
 * A single payment may settle multiple invoices via PaymentAllocation rows.
 * Any unallocated remainder becomes a CustomerCredit (status OPEN, sourcePayment
 * pointing at this payment), which is then auto-applied to the customer's
 * oldest still-open invoices.
 *
 * Ledger posting (single RECEIPT voucher per payment):
 *   Dr Cash or Bank                  amount
 *     Cr Accounts Receivable           sum(allocations.amount)   customerId-tagged
 *       (one credit line per allocation, invoiceId-tagged, so the per-invoice
 *        movement lands on LedgerEntry.invoiceId for the statement view)
 *     Cr Customer Advances (2300)      remainder                  customerId-tagged
 */
@Injectable()
export class PaymentsService {
  constructor(
    private prisma: PrismaService,
    private numbering: NumberingService,
    private credits: CustomerCreditsService,
  ) {}

  async create(input: CreatePaymentInput) {
    const amount = round3(Number(input.amount));
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('Payment amount must be greater than zero');
    }
    const method = (input.method ?? '').toUpperCase();
    if (!ALLOWED_METHODS.includes(method)) {
      throw new BadRequestException(`Invalid payment method: ${input.method}`);
    }
    const allocations = (input.allocations ?? []).map((a) => ({
      invoiceId: a.invoiceId,
      amount: round3(Number(a.amount)),
    }));
    for (const a of allocations) {
      if (!Number.isFinite(a.amount) || a.amount <= 0) {
        throw new BadRequestException('Allocation amounts must be > 0');
      }
    }
    const allocTotal = round3(allocations.reduce((s, a) => s + a.amount, 0));
    if (allocTotal > amount + 0.001) {
      throw new BadRequestException(
        `Allocations (${allocTotal.toFixed(3)}) exceed payment amount (${amount.toFixed(3)})`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const customer = await tx.customer.findUnique({
        where: { id: input.customerId },
        select: { id: true },
      });
      if (!customer) throw new NotFoundException('Customer not found');

      // Validate every allocation: invoice belongs to customer, not cancelled,
      // and per-invoice amount fits within outstanding balance.
      const invoiceCache = new Map<
        string,
        {
          id: string;
          customerId: string;
          grandTotal: number;
          paidTotal: number;
          status: string;
        }
      >();
      const invoiceRows = await tx.invoice.findMany({
        where: { id: { in: Array.from(new Set(allocations.map((a) => a.invoiceId))) } },
        select: { id: true, customerId: true, grandTotal: true, paidTotal: true, status: true },
      });
      const invoiceById = new Map(invoiceRows.map((inv) => [inv.id, inv]));
      for (const a of allocations) {
        const inv = invoiceById.get(a.invoiceId);
        if (!inv) {
          throw new NotFoundException(`Invoice ${a.invoiceId} not found`);
        }
        if (inv.customerId !== input.customerId) {
          throw new BadRequestException(
            `Invoice ${a.invoiceId} does not belong to this customer`,
          );
        }
        if (inv.status === 'CANCELLED') {
          throw new BadRequestException(
            `Invoice ${a.invoiceId} is cancelled and cannot be paid`,
          );
        }
        const outstanding = round3(
          Number(inv.grandTotal) - Number(inv.paidTotal),
        );
        if (a.amount > outstanding + 0.001) {
          throw new BadRequestException(
            `Allocation to ${a.invoiceId} (${a.amount.toFixed(3)}) exceeds outstanding (${outstanding.toFixed(3)})`,
          );
        }
        invoiceCache.set(inv.id, {
          id: inv.id,
          customerId: inv.customerId,
          grandTotal: Number(inv.grandTotal),
          paidTotal: Number(inv.paidTotal),
          status: inv.status,
        });
      }

      const remainder = round3(amount - allocTotal);
      const voucherNumber = await this.numbering.allocate({
        docType: DocType.RECEIPT_VOUCHER,
      });
      const payment = await tx.payment.create({
        data: {
          customerId: input.customerId,
          amount,
          method,
          reference: input.reference,
          notes: input.notes,
          date: input.date ? new Date(input.date) : new Date(),
          voucherNumber,
          // Backwards-compat: keep legacy invoiceId pointing at the first
          // allocated invoice when there's exactly one allocation.
          invoiceId:
            allocations.length === 1 ? allocations[0].invoiceId : null,
          allocations: {
            create: allocations.map((a) => ({
              invoiceId: a.invoiceId,
              amount: a.amount,
            })),
          },
        },
        include: { allocations: true },
      });

      // Bump each allocated invoice's paidTotal/status.
      for (const a of allocations) {
        const inv = invoiceCache.get(a.invoiceId)!;
        const newPaid = round3(inv.paidTotal + a.amount);
        const status =
          newPaid >= inv.grandTotal - 0.001
            ? 'PAID'
            : newPaid > 0
              ? 'PARTIAL'
              : 'OPEN';
        await tx.invoice.update({
          where: { id: a.invoiceId },
          data: { paidTotal: newPaid, status },
        });
      }

      // Post the RECEIPT voucher.
      await this.postReceiptVoucher(tx, {
        voucherNumber,
        customerId: input.customerId,
        method,
        amount,
        allocations,
        advanceAmount: remainder,
        narration: `Customer receipt (${method})`,
        paymentId: payment.id,
      });

      // Create the credit row for any remainder and auto-apply.
      let newCreditId: string | null = null;
      if (remainder > 0.001) {
        const credit = await tx.customerCredit.create({
          data: {
            customerId: input.customerId,
            amount: remainder,
            appliedTotal: 0,
            sourcePaymentId: payment.id,
            status: 'OPEN',
            notes: `Unallocated remainder from payment ${voucherNumber}`,
          },
        });
        newCreditId = credit.id;
        await this.credits.autoApplyToOldest(input.customerId, remainder, tx, {
          excludeInvoiceIds: allocations.map((a) => a.invoiceId),
          sourceCreditId: newCreditId,
        });
      }

      return tx.payment.findUniqueOrThrow({
        where: { id: payment.id },
        include: {
          allocations: { include: { invoice: { select: { number: true } } } },
          credit: true,
        },
      });
    });
  }

  async list(opts: {
    customerId?: string;
    invoiceId?: string;
    from?: string;
    to?: string;
    page?: number;
    pageSize?: number;
  }) {
    const page = opts.page ?? 1;
    const pageSize = Math.min(opts.pageSize ?? 25, 100);
    const where: Prisma.PaymentWhereInput = {
      ...(opts.customerId ? { customerId: opts.customerId } : {}),
      ...(opts.invoiceId
        ? { allocations: { some: { invoiceId: opts.invoiceId } } }
        : {}),
      ...(opts.from || opts.to
        ? {
            date: {
              ...(opts.from ? { gte: new Date(opts.from) } : {}),
              ...(opts.to ? { lte: new Date(opts.to) } : {}),
            },
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { date: 'desc' },
        include: {
          allocations: { include: { invoice: { select: { number: true } } } },
          customer: { select: { id: true, name: true, code: true } },
        },
      }),
      this.prisma.payment.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }

  async findOne(id: string) {
    const p = await this.prisma.payment.findUnique({
      where: { id },
      include: {
        allocations: { include: { invoice: { select: { id: true, number: true } } } },
        credit: true,
        customer: { select: { id: true, name: true, code: true, vatin: true } },
      },
    });
    if (!p) throw new NotFoundException('Payment not found');
    return p;
  }

  /** Stream a printable A4 payment receipt. */
  async renderReceiptPdf(id: string, res: Response) {
    const p = await this.findOne(id);
    const company = ((await this.prisma.setting.findUnique({ where: { key: 'company' } }))?.value as any) ?? {};
    const amt = Number(p.amount);

    const doc = new PDFDocument({ size: 'A4', margin: 48 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="receipt-${p.voucherNumber ?? p.id}.pdf"`);
    doc.pipe(res);

    const L = 48;
    const W = doc.page.width - 96;
    doc.font('Helvetica-Bold').fontSize(15).fillColor('#000').text(company.name ?? 'Garage ERP', L, 56, { width: W, align: 'center' });
    const sub = [company.address, company.vatin ? `VATIN: ${company.vatin}` : null].filter(Boolean).join('   ·   ');
    if (sub) doc.font('Helvetica').fontSize(9).fillColor('#444').text(sub, L, doc.y + 2, { width: W, align: 'center' });
    doc.fillColor('#000').moveDown(1.2);
    doc.font('Helvetica-Bold').fontSize(14).text('PAYMENT RECEIPT', { align: 'center' });
    doc.moveDown(1);

    const rows: Array<[string, string]> = [
      ['Receipt No.', p.voucherNumber ?? p.id.slice(-8).toUpperCase()],
      ['Date', new Date(p.date).toLocaleDateString('en-GB')],
      ['Received From', `${p.customer?.name ?? ''}${p.customer?.code ? ` (${p.customer.code})` : ''}`],
      ['Payment Method', p.method],
      ...(p.reference ? ([['Reference', p.reference]] as Array<[string, string]>) : []),
      ['Amount', `OMR ${amt.toFixed(3)}`],
    ];
    let y = doc.y;
    for (const [k, v] of rows) {
      doc.font('Helvetica').fontSize(11).fillColor('#555').text(k, L, y, { width: 150, lineBreak: false });
      doc.font('Helvetica-Bold').fillColor('#000').text(v, L + 160, y, { width: W - 160 });
      y += 22;
    }
    doc.y = y + 8;

    if (p.allocations?.length) {
      doc.font('Helvetica-Bold').fontSize(10).text('Applied to invoices', L, doc.y);
      doc.moveDown(0.3);
      doc.font('Helvetica').fontSize(10);
      for (const a of p.allocations) {
        const ly = doc.y;
        doc.text(`•  ${a.invoice?.number ?? a.invoiceId}`, L + 6, ly, { width: W - 120, lineBreak: false });
        doc.text(`OMR ${Number(a.amount).toFixed(3)}`, L, ly, { width: W, align: 'right' });
      }
    }

    doc.moveDown(1.2);
    doc.font('Helvetica-Oblique').fontSize(10).fillColor('#000')
      .text(`Amount in words:  ${omrInWords(amt)}`, L, doc.y, { width: W });

    doc.moveDown(4);
    doc.font('Helvetica').fontSize(10).text('Received by: ______________________', L, doc.y);

    doc.lineWidth(0.8).strokeColor('#000').rect(36, 36, doc.page.width - 72, doc.page.height - 72).stroke();
    doc.end();
  }

  /**
   * Single-allocation shim — used by the legacy in-invoice quick-pay path.
   */
  async createForInvoice(
    invoiceId: string,
    body: { amount: number; method: string; reference?: string; notes?: string },
  ) {
    const inv = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
      select: { id: true, customerId: true, status: true },
    });
    if (!inv) throw new NotFoundException('Invoice not found');
    if (inv.status === 'CANCELLED') {
      throw new BadRequestException('Cannot record payment on a cancelled invoice');
    }
    return this.create({
      customerId: inv.customerId,
      amount: Number(body.amount),
      method: body.method,
      reference: body.reference,
      notes: body.notes,
      allocations: [{ invoiceId: inv.id, amount: Number(body.amount) }],
    });
  }

  // ─────────────────────────── Internal ───────────────────────────

  private async postReceiptVoucher(
    tx: Tx,
    params: {
      voucherNumber: string;
      customerId: string;
      method: string;
      amount: number;
      allocations: PaymentAllocationInput[];
      advanceAmount: number;
      narration: string;
      paymentId: string;
    },
  ) {
    const ar = await ensureAccount(tx, '1100', 'Accounts Receivable', 'ASSET');
    const cashOrBank =
      params.method === 'CASH'
        ? await ensureAccount(tx, '1000', 'Cash', 'ASSET')
        : await ensureAccount(tx, '1010', 'Bank', 'ASSET');
    const advances =
      params.advanceAmount > 0
        ? await ensureAccount(tx, '2300', 'Customer Advances', 'LIABILITY')
        : null;

    const entries: Array<{
      accountId: string;
      customerId?: string;
      invoiceId?: string;
      debit: number;
      credit: number;
      narration?: string;
    }> = [
      {
        accountId: cashOrBank.id,
        debit: round3(params.amount),
        credit: 0,
        narration: `Receipt ${params.voucherNumber} (${params.method})`,
      },
    ];
    // One AR credit line per allocated invoice, so the customer statement can
    // attribute the receipt to specific invoices via LedgerEntry.invoiceId.
    for (const a of params.allocations) {
      entries.push({
        accountId: ar.id,
        customerId: params.customerId,
        invoiceId: a.invoiceId,
        debit: 0,
        credit: round3(a.amount),
        narration: 'Receipt allocation',
      });
    }
    if (advances && params.advanceAmount > 0) {
      entries.push({
        accountId: advances.id,
        customerId: params.customerId,
        debit: 0,
        credit: round3(params.advanceAmount),
        narration: 'Unallocated advance',
      });
    }
    assertBalanced(entries);
    await tx.voucher.create({
      data: {
        number: params.voucherNumber,
        type: 'RECEIPT',
        narration: params.narration,
        refType: 'Payment',
        refId: params.paymentId,
        postedAt: new Date(),
        entries: { create: entries },
      },
    });
  }
}
