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
exports.CustomerStatementService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../prisma/prisma.service");
const totals_1 = require("../../common/totals");
let CustomerStatementService = class CustomerStatementService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getStatement(opts) {
        const customer = await this.prisma.customer.findUnique({
            where: { id: opts.customerId },
            select: { id: true, name: true, vatin: true, code: true },
        });
        if (!customer)
            throw new common_1.NotFoundException('Customer not found');
        const from = opts.from ? new Date(opts.from) : null;
        const to = opts.to ? new Date(opts.to) : null;
        let openingBalance = 0;
        if (from) {
            const agg = await this.prisma.ledgerEntry.aggregate({
                where: { customerId: customer.id, date: { lt: from } },
                _sum: { debit: true, credit: true },
            });
            openingBalance = (0, totals_1.round3)(Number(agg._sum.debit ?? 0) - Number(agg._sum.credit ?? 0));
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
        });
        rows.sort((a, b) => {
            const da = a.date.getTime();
            const db = b.date.getTime();
            if (da !== db)
                return da - db;
            const va = a.voucher?.number ?? '';
            const vb = b.voucher?.number ?? '';
            if (va !== vb)
                return va < vb ? -1 : 1;
            return a.id < b.id ? -1 : 1;
        });
        let balance = openingBalance;
        const entries = rows.map((r) => {
            const debit = Number(r.debit);
            const credit = Number(r.credit);
            balance = (0, totals_1.round3)(balance + debit - credit);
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
        };
    }
};
exports.CustomerStatementService = CustomerStatementService;
exports.CustomerStatementService = CustomerStatementService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], CustomerStatementService);
//# sourceMappingURL=customer-statement.service.js.map