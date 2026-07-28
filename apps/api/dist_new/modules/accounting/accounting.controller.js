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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccountingController = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const prisma_service_1 = require("../../prisma/prisma.service");
const numbering_service_1 = require("../numbering/numbering.service");
const client_2 = require("@prisma/client");
let AccountingController = class AccountingController {
    prisma;
    numbering;
    constructor(prisma, numbering) {
        this.prisma = prisma;
        this.numbering = numbering;
    }
    accounts() {
        return this.prisma.account.findMany({ where: { active: true }, orderBy: { code: 'asc' } });
    }
    createAccount(body) { return this.prisma.account.create({ data: body }); }
    vouchers(type) {
        return this.prisma.voucher.findMany({
            where: type ? { type } : undefined,
            include: { entries: { include: { account: true } } },
            orderBy: { date: 'desc' }, take: 100,
        });
    }
    async createVoucher(body) {
        const docType = voucherDocType(body.type);
        const number = await this.numbering.allocate({ docType });
        return this.prisma.voucher.create({
            data: {
                number,
                type: body.type,
                date: body.date ? new Date(body.date) : new Date(),
                narration: body.narration,
                postedAt: new Date(),
                entries: { create: body.entries },
            },
            include: { entries: true },
        });
    }
    ledger(id) {
        return this.prisma.ledgerEntry.findMany({
            where: { accountId: id },
            include: { voucher: true, customer: true },
            orderBy: { date: 'asc' },
        });
    }
    async vatReport(from, to) {
        const fromDate = from ? new Date(from) : new Date(Date.UTC(new Date().getFullYear(), 0, 1));
        const toDate = to ? new Date(to) : new Date();
        const invoices = await this.prisma.invoice.findMany({
            where: {
                date: { gte: fromDate, lte: toDate },
                type: { in: ['TAX_INVOICE', 'INSURANCE_INVOICE', 'SALES_INVOICE', 'WALK_IN_INVOICE', 'SALVAGE_INVOICE'] },
            },
            select: { number: true, date: true, subTotal: true, vatTotal: true, grandTotal: true },
        });
        const totalSub = invoices.reduce((a, i) => a + Number(i.subTotal), 0);
        const totalVat = invoices.reduce((a, i) => a + Number(i.vatTotal), 0);
        return { from: fromDate, to: toDate, totalSub, totalVat, count: invoices.length, invoices };
    }
};
exports.AccountingController = AccountingController;
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN, client_1.RoleName.MANAGER, client_1.RoleName.ACCOUNTANT),
    (0, common_1.Get)('accounts'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AccountingController.prototype, "accounts", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN, client_1.RoleName.ACCOUNTANT),
    (0, common_1.Post)('accounts'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AccountingController.prototype, "createAccount", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN, client_1.RoleName.MANAGER, client_1.RoleName.ACCOUNTANT),
    (0, common_1.Get)('vouchers'),
    __param(0, (0, common_1.Query)('type')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AccountingController.prototype, "vouchers", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN, client_1.RoleName.ACCOUNTANT),
    (0, common_1.Post)('vouchers'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AccountingController.prototype, "createVoucher", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN, client_1.RoleName.MANAGER, client_1.RoleName.ACCOUNTANT),
    (0, common_1.Get)('ledger/:accountId'),
    __param(0, (0, common_1.Param)('accountId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AccountingController.prototype, "ledger", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN, client_1.RoleName.MANAGER, client_1.RoleName.ACCOUNTANT),
    (0, common_1.Get)('vat-report'),
    __param(0, (0, common_1.Query)('from')),
    __param(1, (0, common_1.Query)('to')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], AccountingController.prototype, "vatReport", null);
exports.AccountingController = AccountingController = __decorate([
    (0, common_1.Controller)('accounting'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService, numbering_service_1.NumberingService])
], AccountingController);
function voucherDocType(t) {
    switch (t) {
        case 'RECEIPT': return client_2.DocType.RECEIPT_VOUCHER;
        case 'PAYMENT': return client_2.DocType.PAYMENT_VOUCHER;
        case 'SALARY': return client_2.DocType.SALARY_VOUCHER;
        case 'PURCHASE': return client_2.DocType.PURCHASE_BILL;
        default: return client_2.DocType.JOURNAL_VOUCHER;
    }
}
//# sourceMappingURL=accounting.controller.js.map