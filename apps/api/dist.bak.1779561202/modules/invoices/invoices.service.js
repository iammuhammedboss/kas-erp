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
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoicesService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../../prisma/prisma.service");
const numbering_service_1 = require("../numbering/numbering.service");
const settings_service_1 = require("../settings/settings.service");
const insurance_claim_service_1 = require("../insurance/insurance-claim.service");
const totals_1 = require("../../common/totals");
let InvoicesService = class InvoicesService {
    prisma;
    numbering;
    settings;
    insurance;
    constructor(prisma, numbering, settings, insurance) {
        this.prisma = prisma;
        this.numbering = numbering;
        this.settings = settings;
        this.insurance = insurance;
    }
    async list(opts) {
        const page = opts.page ?? 1;
        const pageSize = Math.min(opts.pageSize ?? 25, 100);
        const where = {
            ...(opts.type ? { type: opts.type } : {}),
            ...(opts.customerId ? { customerId: opts.customerId } : {}),
            ...(opts.status ? { status: opts.status } : {}),
            ...(opts.q ? { number: { contains: opts.q, mode: 'insensitive' } } : {}),
        };
        const [items, total] = await Promise.all([
            this.prisma.invoice.findMany({
                where, skip: (page - 1) * pageSize, take: pageSize,
                include: {
                    customer: { select: { id: true, name: true, vatin: true, type: true } },
                    vehicle: { select: { id: true, plateNumber: true, make: true, model: true, ownerName: true } },
                    insuranceClaim: { select: { id: true, vehicleOwnerName: true } },
                },
                orderBy: { date: 'desc' },
            }),
            this.prisma.invoice.count({ where }),
        ]);
        return { items, total, page, pageSize };
    }
    async findOne(id) {
        const inv = await this.prisma.invoice.findUnique({
            where: { id },
            include: {
                customer: true, vehicle: true, jobCard: true,
                insuranceClaim: { include: { insuranceCompany: { select: { id: true, name: true, alias: true } } } },
                items: { orderBy: { position: 'asc' } },
                payments: true,
            },
        });
        if (!inv)
            throw new common_1.NotFoundException('Invoice not found');
        return inv;
    }
    async create(data) {
        const resolved = await this.insurance.resolveForDoc({
            customerId: data.customerId,
            insurance: data.insurance ?? null,
            existingClaimId: data.insuranceClaimId ?? null,
        });
        let type = data.type;
        if (resolved.insuranceClaimId &&
            type !== client_1.InvoiceType.INSURANCE_INVOICE &&
            type !== client_1.InvoiceType.PROFORMA_INVOICE) {
            const cust = await this.prisma.customer.findUnique({
                where: { id: resolved.customerId }, select: { type: true },
            });
            if (cust?.type === 'INSURANCE')
                type = client_1.InvoiceType.INSURANCE_INVOICE;
        }
        const defaultVat = await this.settings.vatPercent();
        const lines = data.items.map((l, i) => ({
            ...l,
            vatPercent: l.vatPercent ?? defaultVat,
            discount: l.discount ?? 0,
            amount: (0, totals_1.lineAmount)({ ...l, discount: l.discount ?? 0 }),
            position: i,
        }));
        const t = (0, totals_1.totals)(lines, data.discount ?? 0, data.roundOff ?? 0);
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
        if (type !== client_1.InvoiceType.PROFORMA_INVOICE) {
            await this.postToLedger(inv.id);
            await this.consumeStock(inv.id);
        }
        return inv;
    }
    async update(id, data) {
        const existing = await this.prisma.invoice.findUnique({
            where: { id },
            include: { payments: true },
        });
        if (!existing)
            throw new common_1.NotFoundException();
        const hasPayments = existing.payments.length > 0;
        const itemsChange = !!data.items;
        const totalsChange = data.discount !== undefined || data.roundOff !== undefined;
        if (hasPayments && (itemsChange || totalsChange)) {
            throw new common_1.BadRequestException('Cannot edit items or totals on an invoice with recorded payments');
        }
        if (existing.status === 'CANCELLED') {
            throw new common_1.BadRequestException('Cancelled invoices are read-only');
        }
        const resolved = await this.insurance.resolveForDoc({
            customerId: data.customerId ?? existing.customerId,
            insurance: data.insurance ?? null,
            existingClaimId: data.insuranceClaimId ?? existing.insuranceClaimId ?? null,
        });
        const baseUpdate = {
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
        };
        if (itemsChange) {
            const defaultVat = await this.settings.vatPercent();
            const lines = data.items.map((l, i) => ({
                ...l,
                vatPercent: l.vatPercent ?? defaultVat,
                discount: l.discount ?? 0,
                amount: (0, totals_1.lineAmount)({ ...l, discount: l.discount ?? 0 }),
                position: i,
            }));
            const t = (0, totals_1.totals)(lines, data.discount ?? Number(existing.discount), data.roundOff ?? Number(existing.roundOff));
            if (existing.type !== client_1.InvoiceType.PROFORMA_INVOICE) {
                throw new common_1.BadRequestException('Only proforma invoice line items can be edited. Cancel and recreate this invoice.');
            }
            return this.prisma.$transaction(async (tx) => {
                await tx.invoiceItem.deleteMany({ where: { invoiceId: id } });
                return tx.invoice.update({
                    where: { id },
                    data: {
                        ...baseUpdate,
                        discount: data.discount ?? Number(existing.discount),
                        roundOff: data.roundOff ?? Number(existing.roundOff),
                        subTotal: t.subTotal,
                        vatTotal: t.vatTotal,
                        grandTotal: t.grandTotal,
                        items: { create: lines },
                    },
                    include: { items: true },
                });
            });
        }
        return this.prisma.invoice.update({ where: { id }, data: baseUpdate });
    }
    async duplicate(id) {
        const src = await this.findOne(id);
        return this.create({
            type: client_1.InvoiceType.PROFORMA_INVOICE,
            customerId: src.customerId,
            vehicleId: src.vehicleId ?? undefined,
            insuranceClaimId: src.insuranceClaimId ?? undefined,
            notes: src.notes ?? undefined,
            terms: src.terms ?? undefined,
            discount: Number(src.discount),
            roundOff: Number(src.roundOff),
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
    async delete(id) {
        const existing = await this.prisma.invoice.findUnique({
            where: { id },
            include: { payments: true, ledgerEntries: true },
        });
        if (!existing)
            throw new common_1.NotFoundException();
        if (existing.payments.length) {
            throw new common_1.BadRequestException('Invoice has recorded payments; reverse them before deleting');
        }
        const isProforma = existing.type === client_1.InvoiceType.PROFORMA_INVOICE;
        const isCancelled = existing.status === 'CANCELLED';
        if (!isProforma && !isCancelled) {
            throw new common_1.BadRequestException('Posted invoices must be cancelled first (status=CANCELLED) before deletion');
        }
        await this.prisma.$transaction([
            this.prisma.invoiceItem.deleteMany({ where: { invoiceId: id } }),
            this.prisma.ledgerEntry.deleteMany({ where: { invoiceId: id } }),
            this.prisma.invoice.delete({ where: { id } }),
        ]);
    }
    async fromJobCard(jobCardId, type = client_1.InvoiceType.TAX_INVOICE) {
        const jc = await this.prisma.jobCard.findUnique({
            where: { id: jobCardId },
            include: { items: true, customer: true, insuranceClaim: true, invoices: true },
        });
        if (!jc)
            throw new common_1.NotFoundException();
        if (!jc.items.length) {
            throw new common_1.BadRequestException('Job card has no line items to invoice');
        }
        const existing = jc.invoices.find((i) => i.status !== 'CANCELLED');
        if (existing) {
            throw new common_1.BadRequestException(`Job card already has an invoice (${existing.number}). Cancel it first or open it.`);
        }
        const isInsurance = jc.customer.type === 'INSURANCE' || !!jc.insuranceClaimId;
        const invoiceType = isInsurance ? client_1.InvoiceType.INSURANCE_INVOICE : type;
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
    async addPayment(id, body) {
        const amount = Number(body.amount);
        if (!Number.isFinite(amount) || amount <= 0) {
            throw new common_1.BadRequestException('Payment amount must be greater than zero');
        }
        const allowedMethods = ['CASH', 'BANK', 'CARD', 'TRANSFER'];
        if (!allowedMethods.includes(body.method)) {
            throw new common_1.BadRequestException(`Invalid payment method: ${body.method}`);
        }
        const inv = await this.prisma.invoice.findUnique({ where: { id } });
        if (!inv)
            throw new common_1.NotFoundException();
        if (inv.status === 'CANCELLED') {
            throw new common_1.BadRequestException('Cannot record payment on a cancelled invoice');
        }
        const newPaid = Number(inv.paidTotal) + amount;
        if (newPaid > Number(inv.grandTotal) + 0.001) {
            throw new common_1.BadRequestException(`Payment exceeds outstanding balance (${(Number(inv.grandTotal) - Number(inv.paidTotal)).toFixed(3)})`);
        }
        const voucher = await this.numbering.allocate({ docType: client_1.DocType.RECEIPT_VOUCHER });
        const created = await this.prisma.payment.create({
            data: {
                invoiceId: id,
                customerId: inv.customerId,
                amount,
                method: body.method,
                reference: body.reference,
                notes: body.notes,
                voucherNumber: voucher,
            },
        });
        const status = newPaid >= Number(inv.grandTotal) - 0.001 ? 'PAID' : newPaid > 0 ? 'PARTIAL' : 'OPEN';
        await this.prisma.invoice.update({
            where: { id },
            data: { paidTotal: newPaid, status },
        });
        await this.postReceiptVoucher(inv.customerId, amount, voucher, body.method);
        return created;
    }
    async consumeStock(invoiceId) {
        const items = await this.prisma.invoiceItem.findMany({
            where: { invoiceId, itemId: { not: null } },
        });
        if (!items.length)
            return;
        const itemIds = Array.from(new Set(items.map((i) => i.itemId).filter(Boolean)));
        const stocks = await this.prisma.item.findMany({
            where: { id: { in: itemIds } },
            select: { id: true, name: true, currentStock: true },
        });
        const need = new Map();
        for (const i of items) {
            need.set(i.itemId, (need.get(i.itemId) ?? 0) + Number(i.quantity));
        }
        for (const s of stocks) {
            const want = need.get(s.id) ?? 0;
            if (Number(s.currentStock) < want) {
                throw new common_1.BadRequestException(`Not enough stock for "${s.name}" (need ${want}, have ${s.currentStock})`);
            }
        }
        await this.prisma.$transaction(items.flatMap((i) => [
            this.prisma.item.update({
                where: { id: i.itemId },
                data: { currentStock: { decrement: Number(i.quantity) } },
            }),
            this.prisma.stockMovement.create({
                data: {
                    itemId: i.itemId,
                    delta: -Number(i.quantity),
                    reason: 'INVOICE',
                    refType: 'Invoice',
                    refId: invoiceId,
                },
            }),
        ]));
    }
    async postToLedger(invoiceId) {
        const inv = await this.prisma.invoice.findUniqueOrThrow({
            where: { id: invoiceId }, include: { items: true },
        });
        const ar = await this.ensureAccount('1100', 'Accounts Receivable', 'ASSET');
        const sales = await this.ensureAccount('4000', 'Sales — Service', 'INCOME');
        const vat = await this.ensureAccount('2200', 'VAT Output', 'LIABILITY');
        const voucherNumber = await this.numbering.allocate({ docType: client_1.DocType.JOURNAL_VOUCHER });
        await this.prisma.voucher.create({
            data: {
                number: voucherNumber,
                type: 'SALES',
                narration: `Auto-post: ${inv.number}`,
                refType: 'Invoice',
                refId: inv.id,
                postedAt: new Date(),
                entries: {
                    create: [
                        { accountId: ar.id, customerId: inv.customerId, invoiceId: inv.id, debit: Number(inv.grandTotal), credit: 0 },
                        { accountId: sales.id, invoiceId: inv.id, debit: 0, credit: Number(inv.subTotal) },
                        { accountId: vat.id, invoiceId: inv.id, debit: 0, credit: Number(inv.vatTotal) },
                    ],
                },
            },
        });
    }
    async postReceiptVoucher(customerId, amount, voucherNumber, method) {
        const ar = await this.ensureAccount('1100', 'Accounts Receivable', 'ASSET');
        const cashOrBank = method === 'CASH'
            ? await this.ensureAccount('1000', 'Cash', 'ASSET')
            : await this.ensureAccount('1010', 'Bank', 'ASSET');
        await this.prisma.voucher.create({
            data: {
                number: voucherNumber,
                type: 'RECEIPT',
                narration: 'Customer receipt',
                postedAt: new Date(),
                entries: {
                    create: [
                        { accountId: cashOrBank.id, debit: amount, credit: 0 },
                        { accountId: ar.id, customerId, debit: 0, credit: amount },
                    ],
                },
            },
        });
    }
    async ensureAccount(code, name, type) {
        return this.prisma.account.upsert({
            where: { code },
            update: {},
            create: { code, name, type },
        });
    }
};
exports.InvoicesService = InvoicesService;
exports.InvoicesService = InvoicesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        numbering_service_1.NumberingService,
        settings_service_1.SettingsService,
        insurance_claim_service_1.InsuranceClaimService])
], InvoicesService);
function invoiceDocType(t) {
    switch (t) {
        case 'PROFORMA_INVOICE': return client_1.DocType.PROFORMA_INVOICE;
        case 'TAX_INVOICE': return client_1.DocType.TAX_INVOICE;
        default: return client_1.DocType.SALES_INVOICE;
    }
}
//# sourceMappingURL=invoices.service.js.map