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
const customer_credits_service_1 = require("../customer-credits/customer-credits.service");
const payments_service_1 = require("../payments/payments.service");
let InvoicesService = class InvoicesService {
    prisma;
    numbering;
    settings;
    insurance;
    credits;
    payments;
    constructor(prisma, numbering, settings, insurance, credits, payments) {
        this.prisma = prisma;
        this.numbering = numbering;
        this.settings = settings;
        this.insurance = insurance;
        this.credits = credits;
        this.payments = payments;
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
    async findOne(id) {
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
                where: { id: resolved.customerId },
                select: { type: true },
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
        if (type !== client_1.InvoiceType.PROFORMA_INVOICE) {
            await this.postToLedger(inv.id);
            await this.consumeStock(inv.id);
        }
        return inv;
    }
    async update(id, data) {
        const existing = await this.prisma.invoice.findUnique({
            where: { id },
            include: { payments: true, paymentAllocations: true, items: true },
        });
        if (!existing)
            throw new common_1.NotFoundException();
        if (existing.status === 'CANCELLED') {
            throw new common_1.BadRequestException('Cancelled invoices are read-only');
        }
        const itemsChange = !!data.items;
        const totalsChange = data.discount !== undefined || data.roundOff !== undefined;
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
        const isProforma = existing.type === client_1.InvoiceType.PROFORMA_INVOICE;
        const defaultVat = await this.settings.vatPercent();
        const lines = itemsChange
            ? data.items.map((l, i) => ({
                ...l,
                vatPercent: l.vatPercent ?? defaultVat,
                discount: l.discount ?? 0,
                amount: (0, totals_1.lineAmount)({ ...l, discount: l.discount ?? 0 }),
                position: i,
            }))
            : null;
        const t = lines
            ? (0, totals_1.totals)(lines, data.discount ?? Number(existing.discount), data.roundOff ?? Number(existing.roundOff))
            : null;
        await this.prisma.$transaction(async (tx) => {
            if (!isProforma) {
                await this.reverseLedgerForInvoice(tx, id);
                await this.reverseStockForInvoice(tx, id);
            }
            if (itemsChange) {
                await tx.invoiceItem.deleteMany({ where: { invoiceId: id } });
            }
            await tx.invoice.update({
                where: { id },
                data: {
                    ...baseUpdate,
                    ...(itemsChange
                        ? {
                            items: { create: lines },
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
                await this.consumeStockWithin(tx, id);
            }
            await this.recomputeInvoice(tx, id);
        });
        return this.findOne(id);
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
        return this.payments.createForInvoice(id, body);
    }
    async recomputeInvoice(tx, id) {
        const inv = await tx.invoice.findUniqueOrThrow({
            where: { id },
            include: {
                paymentAllocations: { orderBy: { createdAt: 'desc' } },
                creditApplications: { orderBy: { createdAt: 'desc' } },
            },
        });
        const grand = (0, totals_1.round3)(Number(inv.grandTotal));
        const allocSum = (0, totals_1.round3)(inv.paymentAllocations.reduce((s, a) => s + Number(a.amount), 0));
        const creditSum = (0, totals_1.round3)(inv.creditApplications.reduce((s, a) => s + Number(a.amount), 0));
        let paid = (0, totals_1.round3)(allocSum + creditSum);
        let excess = (0, totals_1.round3)(paid - grand);
        if (excess > 0.001) {
            const newestFirst = [...inv.paymentAllocations].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
            let remainingExcess = excess;
            const refundsByPayment = new Map();
            for (const a of newestFirst) {
                if (remainingExcess <= 0.001)
                    break;
                const aAmt = Number(a.amount);
                if (aAmt <= remainingExcess + 0.001) {
                    await tx.paymentAllocation.delete({ where: { id: a.id } });
                    refundsByPayment.set(a.paymentId, (0, totals_1.round3)((refundsByPayment.get(a.paymentId) ?? 0) + aAmt));
                    remainingExcess = (0, totals_1.round3)(remainingExcess - aAmt);
                }
                else {
                    const trimmedTo = (0, totals_1.round3)(aAmt - remainingExcess);
                    await tx.paymentAllocation.update({
                        where: { id: a.id },
                        data: { amount: trimmedTo },
                    });
                    refundsByPayment.set(a.paymentId, (0, totals_1.round3)((refundsByPayment.get(a.paymentId) ?? 0) + remainingExcess));
                    remainingExcess = 0;
                    break;
                }
            }
            for (const [paymentId, refundAmt] of refundsByPayment.entries()) {
                if (refundAmt <= 0.001)
                    continue;
                const payment = await tx.payment.findUniqueOrThrow({
                    where: { id: paymentId },
                    select: { customerId: true, voucherNumber: true },
                });
                const customerId = payment.customerId ?? inv.customerId;
                await tx.customerCredit.create({
                    data: {
                        customerId,
                        amount: refundAmt,
                        sourcePaymentId: paymentId,
                        status: 'OPEN',
                        notes: `Excess from invoice ${inv.number} after edit`,
                    },
                });
                await this.postExcessToAdvances(tx, customerId, refundAmt, inv.id);
                await this.credits.autoApplyToOldest(customerId, refundAmt, tx);
            }
            paid = grand;
            excess = 0;
        }
        const status = paid >= grand - 0.001 ? 'PAID' : paid > 0 ? 'PARTIAL' : 'OPEN';
        await tx.invoice.update({
            where: { id },
            data: { paidTotal: (0, totals_1.round3)(paid), status },
        });
    }
    async postExcessToAdvances(tx, customerId, amount, invoiceId) {
        const ar = await (0, customer_credits_service_1.ensureAccount)(tx, '1100', 'Accounts Receivable', 'ASSET');
        const advances = await (0, customer_credits_service_1.ensureAccount)(tx, '2300', 'Customer Advances', 'LIABILITY');
        const voucherNumber = await this.numbering.allocate({
            docType: client_1.DocType.JOURNAL_VOUCHER,
        });
        const entries = [
            {
                accountId: ar.id,
                customerId,
                invoiceId,
                debit: (0, totals_1.round3)(amount),
                credit: 0,
            },
            {
                accountId: advances.id,
                customerId,
                invoiceId,
                debit: 0,
                credit: (0, totals_1.round3)(amount),
            },
        ];
        (0, customer_credits_service_1.assertBalanced)(entries);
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
    async reverseLedgerForInvoice(tx, invoiceId) {
        const original = await tx.voucher.findFirst({
            where: { refType: 'Invoice', refId: invoiceId, type: 'SALES' },
            include: { entries: true },
            orderBy: { createdAt: 'desc' },
        });
        if (!original)
            return;
        const entries = original.entries.map((e) => ({
            accountId: e.accountId,
            customerId: e.customerId ?? undefined,
            invoiceId: e.invoiceId ?? undefined,
            debit: Number(e.credit),
            credit: Number(e.debit),
            narration: `Reversal of ${original.number}`,
        }));
        (0, customer_credits_service_1.assertBalanced)(entries);
        const reversalNumber = await this.numbering.allocate({
            docType: client_1.DocType.JOURNAL_VOUCHER,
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
    async reverseStockForInvoice(tx, invoiceId) {
        const movements = await tx.stockMovement.findMany({
            where: { refType: 'Invoice', refId: invoiceId, reason: 'INVOICE' },
        });
        if (!movements.length)
            return;
        const reversed = await tx.stockMovement.findMany({
            where: { refType: 'Invoice', refId: invoiceId, reason: 'INVOICE_REVERSAL' },
        });
        const reversedDeltaByItem = new Map();
        for (const r of reversed) {
            reversedDeltaByItem.set(r.itemId, (reversedDeltaByItem.get(r.itemId) ?? 0) + Number(r.delta));
        }
        for (const m of movements) {
            const alreadyReversed = reversedDeltaByItem.get(m.itemId) ?? 0;
            const netDelta = Number(m.delta) + alreadyReversed;
            if (netDelta >= -0.001)
                continue;
            const reverseDelta = -netDelta;
            await tx.stockMovement.create({
                data: {
                    itemId: m.itemId,
                    delta: reverseDelta,
                    reason: 'INVOICE_REVERSAL',
                    refType: 'Invoice',
                    refId: invoiceId,
                },
            });
            await tx.item.update({
                where: { id: m.itemId },
                data: { currentStock: { increment: reverseDelta } },
            });
        }
    }
    async consumeStockWithin(tx, invoiceId) {
        const items = await tx.invoiceItem.findMany({
            where: { invoiceId, itemId: { not: null } },
        });
        if (!items.length)
            return;
        const itemIds = Array.from(new Set(items.map((i) => i.itemId).filter(Boolean)));
        const stocks = await tx.item.findMany({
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
        for (const i of items) {
            await tx.item.update({
                where: { id: i.itemId },
                data: { currentStock: { decrement: Number(i.quantity) } },
            });
            await tx.stockMovement.create({
                data: {
                    itemId: i.itemId,
                    delta: -Number(i.quantity),
                    reason: 'INVOICE',
                    refType: 'Invoice',
                    refId: invoiceId,
                },
            });
        }
    }
    async postToLedgerWithin(tx, invoiceId) {
        const inv = await tx.invoice.findUniqueOrThrow({
            where: { id: invoiceId },
            include: { items: true },
        });
        const ar = await (0, customer_credits_service_1.ensureAccount)(tx, '1100', 'Accounts Receivable', 'ASSET');
        const sales = await (0, customer_credits_service_1.ensureAccount)(tx, '4000', 'Sales — Service', 'INCOME');
        const vat = await (0, customer_credits_service_1.ensureAccount)(tx, '2200', 'VAT Output', 'LIABILITY');
        const voucherNumber = await this.numbering.allocate({
            docType: client_1.DocType.JOURNAL_VOUCHER,
        });
        const entries = [
            {
                accountId: ar.id,
                customerId: inv.customerId,
                invoiceId: inv.id,
                debit: (0, totals_1.round3)(Number(inv.grandTotal)),
                credit: 0,
            },
            {
                accountId: sales.id,
                invoiceId: inv.id,
                debit: 0,
                credit: (0, totals_1.round3)(Number(inv.subTotal)),
            },
            {
                accountId: vat.id,
                invoiceId: inv.id,
                debit: 0,
                credit: (0, totals_1.round3)(Number(inv.vatTotal)),
            },
        ];
        (0, customer_credits_service_1.assertBalanced)(entries);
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
    async consumeStock(invoiceId) {
        await this.prisma.$transaction((tx) => this.consumeStockWithin(tx, invoiceId));
    }
    async postToLedger(invoiceId) {
        await this.prisma.$transaction((tx) => this.postToLedgerWithin(tx, invoiceId));
    }
};
exports.InvoicesService = InvoicesService;
exports.InvoicesService = InvoicesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        numbering_service_1.NumberingService,
        settings_service_1.SettingsService,
        insurance_claim_service_1.InsuranceClaimService,
        customer_credits_service_1.CustomerCreditsService,
        payments_service_1.PaymentsService])
], InvoicesService);
function invoiceDocType(t) {
    switch (t) {
        case 'PROFORMA_INVOICE':
            return client_1.DocType.PROFORMA_INVOICE;
        case 'TAX_INVOICE':
            return client_1.DocType.TAX_INVOICE;
        default:
            return client_1.DocType.SALES_INVOICE;
    }
}
//# sourceMappingURL=invoices.service.js.map