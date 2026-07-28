"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentsService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const pdfkit_1 = __importDefault(require("pdfkit"));
const prisma_service_1 = require("../../prisma/prisma.service");
const numbering_service_1 = require("../numbering/numbering.service");
const amount_words_1 = require("../../common/pdf/amount-words");
const customer_credits_service_1 = require("../customer-credits/customer-credits.service");
const totals_1 = require("../../common/totals");
const ALLOWED_METHODS = ['CASH', 'BANK', 'CARD', 'TRANSFER'];
let PaymentsService = class PaymentsService {
    prisma;
    numbering;
    credits;
    constructor(prisma, numbering, credits) {
        this.prisma = prisma;
        this.numbering = numbering;
        this.credits = credits;
    }
    async create(input) {
        const amount = (0, totals_1.round3)(Number(input.amount));
        if (!Number.isFinite(amount) || amount <= 0) {
            throw new common_1.BadRequestException('Payment amount must be greater than zero');
        }
        const method = (input.method ?? '').toUpperCase();
        if (!ALLOWED_METHODS.includes(method)) {
            throw new common_1.BadRequestException(`Invalid payment method: ${input.method}`);
        }
        const allocations = (input.allocations ?? []).map((a) => ({
            invoiceId: a.invoiceId,
            amount: (0, totals_1.round3)(Number(a.amount)),
        }));
        for (const a of allocations) {
            if (!Number.isFinite(a.amount) || a.amount <= 0) {
                throw new common_1.BadRequestException('Allocation amounts must be > 0');
            }
        }
        const allocTotal = (0, totals_1.round3)(allocations.reduce((s, a) => s + a.amount, 0));
        if (allocTotal > amount + 0.001) {
            throw new common_1.BadRequestException(`Allocations (${allocTotal.toFixed(3)}) exceed payment amount (${amount.toFixed(3)})`);
        }
        return this.prisma.$transaction(async (tx) => {
            const customer = await tx.customer.findUnique({
                where: { id: input.customerId },
                select: { id: true },
            });
            if (!customer)
                throw new common_1.NotFoundException('Customer not found');
            const invoiceCache = new Map();
            for (const a of allocations) {
                const inv = await tx.invoice.findUnique({
                    where: { id: a.invoiceId },
                    select: {
                        id: true,
                        customerId: true,
                        grandTotal: true,
                        paidTotal: true,
                        status: true,
                    },
                });
                if (!inv) {
                    throw new common_1.NotFoundException(`Invoice ${a.invoiceId} not found`);
                }
                if (inv.customerId !== input.customerId) {
                    throw new common_1.BadRequestException(`Invoice ${a.invoiceId} does not belong to this customer`);
                }
                if (inv.status === 'CANCELLED') {
                    throw new common_1.BadRequestException(`Invoice ${a.invoiceId} is cancelled and cannot be paid`);
                }
                const outstanding = (0, totals_1.round3)(Number(inv.grandTotal) - Number(inv.paidTotal));
                if (a.amount > outstanding + 0.001) {
                    throw new common_1.BadRequestException(`Allocation to ${a.invoiceId} (${a.amount.toFixed(3)}) exceeds outstanding (${outstanding.toFixed(3)})`);
                }
                invoiceCache.set(inv.id, {
                    id: inv.id,
                    customerId: inv.customerId,
                    grandTotal: Number(inv.grandTotal),
                    paidTotal: Number(inv.paidTotal),
                    status: inv.status,
                });
            }
            const remainder = (0, totals_1.round3)(amount - allocTotal);
            const voucherNumber = await this.numbering.allocate({
                docType: client_1.DocType.RECEIPT_VOUCHER,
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
                    invoiceId: allocations.length === 1 ? allocations[0].invoiceId : null,
                    allocations: {
                        create: allocations.map((a) => ({
                            invoiceId: a.invoiceId,
                            amount: a.amount,
                        })),
                    },
                },
                include: { allocations: true },
            });
            for (const a of allocations) {
                const inv = invoiceCache.get(a.invoiceId);
                const newPaid = (0, totals_1.round3)(inv.paidTotal + a.amount);
                const status = newPaid >= inv.grandTotal - 0.001
                    ? 'PAID'
                    : newPaid > 0
                        ? 'PARTIAL'
                        : 'OPEN';
                await tx.invoice.update({
                    where: { id: a.invoiceId },
                    data: { paidTotal: newPaid, status },
                });
            }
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
            let newCreditId = null;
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
    async list(opts) {
        const page = opts.page ?? 1;
        const pageSize = Math.min(opts.pageSize ?? 25, 100);
        const where = {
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
    async findOne(id) {
        const p = await this.prisma.payment.findUnique({
            where: { id },
            include: {
                allocations: { include: { invoice: { select: { id: true, number: true } } } },
                credit: true,
                customer: { select: { id: true, name: true, code: true, vatin: true } },
            },
        });
        if (!p)
            throw new common_1.NotFoundException('Payment not found');
        return p;
    }
    async renderReceiptPdf(id, res) {
        const p = await this.findOne(id);
        const company = (await this.prisma.setting.findUnique({ where: { key: 'company' } }))?.value ?? {};
        const amt = Number(p.amount);
        const doc = new pdfkit_1.default({ size: 'A4', margin: 48 });
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="receipt-${p.voucherNumber ?? p.id}.pdf"`);
        doc.pipe(res);
        const L = 48;
        const W = doc.page.width - 96;
        doc.font('Helvetica-Bold').fontSize(15).fillColor('#000').text(company.name ?? 'Garage ERP', L, 56, { width: W, align: 'center' });
        const sub = [company.address, company.vatin ? `VATIN: ${company.vatin}` : null].filter(Boolean).join('   ·   ');
        if (sub)
            doc.font('Helvetica').fontSize(9).fillColor('#444').text(sub, L, doc.y + 2, { width: W, align: 'center' });
        doc.fillColor('#000').moveDown(1.2);
        doc.font('Helvetica-Bold').fontSize(14).text('PAYMENT RECEIPT', { align: 'center' });
        doc.moveDown(1);
        const rows = [
            ['Receipt No.', p.voucherNumber ?? p.id.slice(-8).toUpperCase()],
            ['Date', new Date(p.date).toLocaleDateString('en-GB')],
            ['Received From', `${p.customer?.name ?? ''}${p.customer?.code ? ` (${p.customer.code})` : ''}`],
            ['Payment Method', p.method],
            ...(p.reference ? [['Reference', p.reference]] : []),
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
            .text(`Amount in words:  ${(0, amount_words_1.omrInWords)(amt)}`, L, doc.y, { width: W });
        doc.moveDown(4);
        doc.font('Helvetica').fontSize(10).text('Received by: ______________________', L, doc.y);
        doc.lineWidth(0.8).strokeColor('#000').rect(36, 36, doc.page.width - 72, doc.page.height - 72).stroke();
        doc.end();
    }
    async createForInvoice(invoiceId, body) {
        const inv = await this.prisma.invoice.findUnique({
            where: { id: invoiceId },
            select: { id: true, customerId: true, status: true },
        });
        if (!inv)
            throw new common_1.NotFoundException('Invoice not found');
        if (inv.status === 'CANCELLED') {
            throw new common_1.BadRequestException('Cannot record payment on a cancelled invoice');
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
    async postReceiptVoucher(tx, params) {
        const ar = await (0, customer_credits_service_1.ensureAccount)(tx, '1100', 'Accounts Receivable', 'ASSET');
        const cashOrBank = params.method === 'CASH'
            ? await (0, customer_credits_service_1.ensureAccount)(tx, '1000', 'Cash', 'ASSET')
            : await (0, customer_credits_service_1.ensureAccount)(tx, '1010', 'Bank', 'ASSET');
        const advances = params.advanceAmount > 0
            ? await (0, customer_credits_service_1.ensureAccount)(tx, '2300', 'Customer Advances', 'LIABILITY')
            : null;
        const entries = [
            {
                accountId: cashOrBank.id,
                debit: (0, totals_1.round3)(params.amount),
                credit: 0,
                narration: `Receipt ${params.voucherNumber} (${params.method})`,
            },
        ];
        for (const a of params.allocations) {
            entries.push({
                accountId: ar.id,
                customerId: params.customerId,
                invoiceId: a.invoiceId,
                debit: 0,
                credit: (0, totals_1.round3)(a.amount),
                narration: 'Receipt allocation',
            });
        }
        if (advances && params.advanceAmount > 0) {
            entries.push({
                accountId: advances.id,
                customerId: params.customerId,
                debit: 0,
                credit: (0, totals_1.round3)(params.advanceAmount),
                narration: 'Unallocated advance',
            });
        }
        (0, customer_credits_service_1.assertBalanced)(entries);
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
};
exports.PaymentsService = PaymentsService;
exports.PaymentsService = PaymentsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        numbering_service_1.NumberingService,
        customer_credits_service_1.CustomerCreditsService])
], PaymentsService);
//# sourceMappingURL=payments.service.js.map