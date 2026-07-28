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
exports.CustomersController = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const class_validator_1 = require("class-validator");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const customers_service_1 = require("./customers.service");
class CustomerDto {
    name;
    type;
    mobile;
    email;
    address;
    vatin;
    alias;
    contactPerson;
    notes;
    insuranceCompanyId;
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CustomerDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(client_1.CustomerType),
    __metadata("design:type", String)
], CustomerDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CustomerDto.prototype, "mobile", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEmail)(),
    __metadata("design:type", String)
], CustomerDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CustomerDto.prototype, "address", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CustomerDto.prototype, "vatin", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CustomerDto.prototype, "alias", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CustomerDto.prototype, "contactPerson", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CustomerDto.prototype, "notes", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CustomerDto.prototype, "insuranceCompanyId", void 0);
let CustomersController = class CustomersController {
    svc;
    constructor(svc) {
        this.svc = svc;
    }
    list(q, type, insuranceCompanyId, page, pageSize) {
        return this.svc.list({
            q,
            type,
            insuranceCompanyId,
            page: page ? +page : undefined,
            pageSize: pageSize ? +pageSize : undefined,
        });
    }
    dup(mobile, vatin, name) {
        return this.svc.findDuplicates({ mobile, vatin, name });
    }
    one(id) { return this.svc.findOne(id); }
    ledger(id) { return this.svc.ledger(id); }
    outstanding(id) {
        return this.svc.outstanding(id).then((balance) => ({ balance }));
    }
    async create(dto) {
        await this.validateInsurerLink(dto.type, dto.insuranceCompanyId);
        return this.svc.create(dto);
    }
    async update(id, dto) {
        if (dto.insuranceCompanyId !== undefined || dto.type !== undefined) {
            const existing = dto.type ? undefined : await this.svc.findOne(id);
            await this.validateInsurerLink(dto.type ?? existing.type, dto.insuranceCompanyId);
        }
        return this.svc.update(id, dto);
    }
    async validateInsurerLink(type, insurerId) {
        if (!insurerId)
            return;
        if (type !== client_1.CustomerType.INSURED) {
            throw new common_1.BadRequestException('insuranceCompanyId is only valid for INSURED customers');
        }
        const insurer = await this.svc.findOneRaw(insurerId).catch(() => null);
        if (!insurer || insurer.type !== client_1.CustomerType.INSURANCE) {
            throw new common_1.BadRequestException('insuranceCompanyId must reference a Customer with type=INSURANCE');
        }
    }
    remove(id) { return this.svc.remove(id); }
};
exports.CustomersController = CustomersController;
__decorate([
    (0, roles_decorator_1.Roles)(...roles_decorator_1.FINANCE_ROLES),
    (0, common_1.Get)(),
    __param(0, (0, common_1.Query)('q')),
    __param(1, (0, common_1.Query)('type')),
    __param(2, (0, common_1.Query)('insuranceCompanyId')),
    __param(3, (0, common_1.Query)('page')),
    __param(4, (0, common_1.Query)('pageSize')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String]),
    __metadata("design:returntype", void 0)
], CustomersController.prototype, "list", null);
__decorate([
    (0, roles_decorator_1.Roles)(...roles_decorator_1.FINANCE_ROLES),
    (0, common_1.Get)('duplicates'),
    __param(0, (0, common_1.Query)('mobile')),
    __param(1, (0, common_1.Query)('vatin')),
    __param(2, (0, common_1.Query)('name')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], CustomersController.prototype, "dup", null);
__decorate([
    (0, roles_decorator_1.Roles)(...roles_decorator_1.FINANCE_ROLES),
    (0, common_1.Get)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], CustomersController.prototype, "one", null);
__decorate([
    (0, roles_decorator_1.Roles)(...roles_decorator_1.FINANCE_ROLES),
    (0, common_1.Get)(':id/ledger'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], CustomersController.prototype, "ledger", null);
__decorate([
    (0, roles_decorator_1.Roles)(...roles_decorator_1.FINANCE_ROLES),
    (0, common_1.Get)(':id/outstanding'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], CustomersController.prototype, "outstanding", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN, client_1.RoleName.MANAGER, client_1.RoleName.SERVICE_ADVISOR, client_1.RoleName.ACCOUNTANT),
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CustomerDto]),
    __metadata("design:returntype", Promise)
], CustomersController.prototype, "create", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN, client_1.RoleName.MANAGER, client_1.RoleName.SERVICE_ADVISOR, client_1.RoleName.ACCOUNTANT),
    (0, common_1.Put)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], CustomersController.prototype, "update", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN),
    (0, common_1.Delete)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], CustomersController.prototype, "remove", null);
exports.CustomersController = CustomersController = __decorate([
    (0, common_1.Controller)('customers'),
    __metadata("design:paramtypes", [customers_service_1.CustomersService])
], CustomersController);
//# sourceMappingURL=customers.controller.js.map