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
exports.NumberingService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../../prisma/prisma.service");
let NumberingService = class NumberingService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async allocate(opts) {
        const fy = opts.financialYear ?? String(new Date().getFullYear());
        return this.prisma.$transaction(async (tx) => {
            let series = null;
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
            if (series.customerAlias)
                parts.push(series.customerAlias);
            else if (series.financialYear)
                parts.push(series.financialYear);
            parts.push(padded);
            const formatted = parts.join(series.separator);
            await tx.documentNumberSeries.update({
                where: { id: series.id },
                data: { nextNumber: { increment: 1 } },
            });
            return formatted;
        }, { isolationLevel: client_1.Prisma.TransactionIsolationLevel.Serializable });
    }
};
exports.NumberingService = NumberingService;
exports.NumberingService = NumberingService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], NumberingService);
function defaultPrefix(t) {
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
//# sourceMappingURL=numbering.service.js.map