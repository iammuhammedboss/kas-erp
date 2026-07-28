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
var CustomerCreditsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.CustomerCreditsService = void 0;
exports.ensureAccount = ensureAccount;
exports.assertBalanced = assertBalanced;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../../prisma/prisma.service");
const numbering_service_1 = require("../numbering/numbering.service");
const totals_1 = require("../../common/totals");
let CustomerCreditsService = CustomerCreditsService_1 = class CustomerCreditsService {
    prisma;
    numbering;
    constructor(prisma, numbering) {
        this.prisma = prisma;
        this.numbering = numbering;
    }
    static balanceOf(c) {
        return (0, totals_1.round3)(Number(c.amount) - Number(c.appliedTotal));
    }
    async list(customerId) {
        const rows = await this.prisma.customerCredit.findMany({
            where: { customerId, status: 'OPEN' },
            orderBy: { createdAt: 'asc' },
            include: { applications: { include: { invoice: { select: { number: true } } } } },
        });
        return rows
            .map((c) => ({ ...c, balance: CustomerCreditsService_1.balanceOf(c) }))
            .filter((c) => c.balance > 0.001);
    }
    async apply(params) {
        const amount = (0, totals_1.round3)(Number(params.amount));
        if (!Number.isFinite(amount) || amount <= 0) {
            throw new common_1.BadRequestException('Apply amount must be greater than zero');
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
    async autoApplyToOldest(customerId, amountHint, tx, opts) {
        if (tx) {
            await this.autoApplyWithin(tx, customerId, amountHint, opts);
            return;
        }
        await this.prisma.$transaction((innerTx) => this.autoApplyWithin(innerTx, customerId, amountHint, opts));
    }
    async refund(params) {
        return this.prisma.$transaction(async (tx) => {
            const credit = await tx.customerCredit.findUnique({
                where: { id: params.creditId },
            });
            if (!credit)
                throw new common_1.NotFoundException('Credit not found');
            if (credit.status !== 'OPEN') {
                throw new common_1.BadRequestException('Only OPEN credits can be refunded');
            }
            const balance = CustomerCreditsService_1.balanceOf(credit);
            if (balance <= 0.001) {
                throw new common_1.BadRequestException('Credit balance is zero');
            }
            const method = (params.method ?? 'CASH').toUpperCase();
            if (!['CASH', 'BANK', 'CARD', 'TRANSFER'].includes(method)) {
                throw new common_1.BadRequestException(`Invalid refund method: ${method}`);
            }
            const advances = await ensureAccount(tx, '2300', 'Customer Advances', 'LIABILITY');
            const cashOrBank = method === 'CASH'
                ? await ensureAccount(tx, '1000', 'Cash', 'ASSET')
                : await ensureAccount(tx, '1010', 'Bank', 'ASSET');
            const number = await this.numbering.allocate({
                docType: client_1.DocType.PAYMENT_VOUCHER,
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
            return tx.customerCredit.update({
                where: { id: credit.id },
                data: { appliedTotal: credit.amount, status: 'REFUNDED' },
            });
        });
    }
    async applyChecked(tx, params) {
        const amount = (0, totals_1.round3)(params.amount);
        if (amount <= 0)
            return;
        const credit = await tx.customerCredit.findUnique({
            where: { id: params.creditId },
        });
        if (!credit)
            throw new common_1.NotFoundException('Credit not found');
        if (credit.status !== 'OPEN') {
            throw new common_1.BadRequestException('Credit is not OPEN');
        }
        const balance = CustomerCreditsService_1.balanceOf(credit);
        if (amount > balance + 0.001) {
            throw new common_1.BadRequestException(`Credit balance is ${balance.toFixed(3)} but requested ${amount.toFixed(3)}`);
        }
        const invoice = await tx.invoice.findUnique({
            where: { id: params.invoiceId },
        });
        if (!invoice)
            throw new common_1.NotFoundException('Invoice not found');
        if (invoice.customerId !== credit.customerId) {
            throw new common_1.BadRequestException('Credit and invoice belong to different customers');
        }
        if (invoice.status === 'CANCELLED') {
            throw new common_1.BadRequestException('Cannot apply credit to a cancelled invoice');
        }
        const outstanding = (0, totals_1.round3)(Number(invoice.grandTotal) - Number(invoice.paidTotal));
        if (amount > outstanding + 0.001) {
            throw new common_1.BadRequestException(`Invoice outstanding is ${outstanding.toFixed(3)} but requested ${amount.toFixed(3)}`);
        }
        await this.applyOnce(tx, {
            creditId: credit.id,
            customerId: credit.customerId,
            invoiceId: invoice.id,
            amount,
        });
    }
    async applyOnce(tx, params) {
        const amount = (0, totals_1.round3)(params.amount);
        if (amount <= 0)
            return;
        const ar = await ensureAccount(tx, '1100', 'Accounts Receivable', 'ASSET');
        const voucherNumber = await this.numbering.allocate({
            docType: client_1.DocType.JOURNAL_VOUCHER,
        });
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
        const newApplied = (0, totals_1.round3)(Number(credit.appliedTotal) + amount);
        const newBalance = (0, totals_1.round3)(Number(credit.amount) - newApplied);
        await tx.customerCredit.update({
            where: { id: params.creditId },
            data: {
                appliedTotal: newApplied,
                status: newBalance <= 0.001 ? 'APPLIED' : 'OPEN',
            },
        });
        const invoice = await tx.invoice.findUniqueOrThrow({
            where: { id: params.invoiceId },
        });
        const newPaid = (0, totals_1.round3)(Number(invoice.paidTotal) + amount);
        const status = newPaid >= Number(invoice.grandTotal) - 0.001
            ? 'PAID'
            : newPaid > 0
                ? 'PARTIAL'
                : 'OPEN';
        await tx.invoice.update({
            where: { id: params.invoiceId },
            data: { paidTotal: newPaid, status },
        });
    }
    async autoApplyWithin(tx, customerId, amountHint, opts) {
        let remaining = amountHint !== undefined ? (0, totals_1.round3)(amountHint) : Infinity;
        const exclude = new Set(opts?.excludeInvoiceIds ?? []);
        while (true) {
            if (remaining !== Infinity && remaining <= 0.001)
                return;
            const creditWhere = opts?.sourceCreditId
                ? { id: opts.sourceCreditId, status: 'OPEN' }
                : { customerId, status: 'OPEN' };
            const credit = await tx.customerCredit.findFirst({
                where: creditWhere,
                orderBy: { createdAt: 'asc' },
            });
            if (!credit)
                return;
            const creditBalance = CustomerCreditsService_1.balanceOf(credit);
            if (creditBalance <= 0.001) {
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
            if (!invoice)
                return;
            const outstanding = (0, totals_1.round3)(Number(invoice.grandTotal) - Number(invoice.paidTotal));
            if (outstanding <= 0.001) {
                await tx.invoice.update({
                    where: { id: invoice.id },
                    data: { status: 'PAID' },
                });
                continue;
            }
            const amount = (0, totals_1.round3)(Math.min(creditBalance, outstanding, remaining));
            if (amount <= 0.001)
                return;
            await this.applyOnce(tx, {
                creditId: credit.id,
                customerId,
                invoiceId: invoice.id,
                amount,
            });
            if (remaining !== Infinity)
                remaining = (0, totals_1.round3)(remaining - amount);
            if (opts?.sourceCreditId) {
                continue;
            }
        }
    }
};
exports.CustomerCreditsService = CustomerCreditsService;
exports.CustomerCreditsService = CustomerCreditsService = CustomerCreditsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        numbering_service_1.NumberingService])
], CustomerCreditsService);
async function ensureAccount(tx, code, name, type) {
    return tx.account.upsert({
        where: { code },
        update: {},
        create: { code, name, type },
    });
}
function assertBalanced(entries) {
    const dr = entries.reduce((a, e) => a + Number(e.debit ?? 0), 0);
    const cr = entries.reduce((a, e) => a + Number(e.credit ?? 0), 0);
    if (Math.abs(dr - cr) > 0.001) {
        throw new Error(`Voucher is unbalanced: debits=${dr.toFixed(3)} credits=${cr.toFixed(3)}`);
    }
}
//# sourceMappingURL=customer-credits.service.js.map