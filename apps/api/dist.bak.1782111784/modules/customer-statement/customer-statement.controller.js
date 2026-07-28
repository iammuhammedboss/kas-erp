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
exports.CustomerStatementController = void 0;
const common_1 = require("@nestjs/common");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const customer_statement_service_1 = require("./customer-statement.service");
const settings_service_1 = require("../settings/settings.service");
const statement_pdf_1 = require("./statement.pdf");
let CustomerStatementController = class CustomerStatementController {
    svc;
    settings;
    constructor(svc, settings) {
        this.svc = svc;
        this.settings = settings;
    }
    async statement(customerId, from, to) {
        return this.svc.getStatement({ customerId, from, to });
    }
    async statementPdf(customerId, from, to, res) {
        const statement = await this.svc.getStatement({ customerId, from, to });
        const company = await this.settings.get('company', {});
        const filename = `statement-${statement.customer.code}.pdf`;
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        await (0, statement_pdf_1.renderStatementPdf)(res, statement, company ?? {});
    }
};
exports.CustomerStatementController = CustomerStatementController;
__decorate([
    (0, roles_decorator_1.Roles)(...roles_decorator_1.FINANCE_ROLES),
    (0, common_1.Get)('statement'),
    __param(0, (0, common_1.Param)('customerId')),
    __param(1, (0, common_1.Query)('from')),
    __param(2, (0, common_1.Query)('to')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], CustomerStatementController.prototype, "statement", null);
__decorate([
    (0, roles_decorator_1.Roles)(...roles_decorator_1.FINANCE_ROLES),
    (0, common_1.Get)('statement.pdf'),
    __param(0, (0, common_1.Param)('customerId')),
    __param(1, (0, common_1.Query)('from')),
    __param(2, (0, common_1.Query)('to')),
    __param(3, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object, Object]),
    __metadata("design:returntype", Promise)
], CustomerStatementController.prototype, "statementPdf", null);
exports.CustomerStatementController = CustomerStatementController = __decorate([
    (0, common_1.Controller)('customers/:customerId'),
    __metadata("design:paramtypes", [customer_statement_service_1.CustomerStatementService,
        settings_service_1.SettingsService])
], CustomerStatementController);
//# sourceMappingURL=customer-statement.controller.js.map