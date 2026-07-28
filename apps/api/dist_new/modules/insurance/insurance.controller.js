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
exports.InsuranceController = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const class_validator_1 = require("class-validator");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const prisma_service_1 = require("../../prisma/prisma.service");
class InsuranceCompanyDto {
    name;
    alias;
    prefix;
    startNumber;
    padding;
    mobile;
    email;
    address;
    vatin;
    contactPerson;
    notes;
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], InsuranceCompanyDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], InsuranceCompanyDto.prototype, "alias", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], InsuranceCompanyDto.prototype, "prefix", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], InsuranceCompanyDto.prototype, "startNumber", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], InsuranceCompanyDto.prototype, "padding", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], InsuranceCompanyDto.prototype, "mobile", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEmail)(),
    __metadata("design:type", String)
], InsuranceCompanyDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], InsuranceCompanyDto.prototype, "address", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], InsuranceCompanyDto.prototype, "vatin", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], InsuranceCompanyDto.prototype, "contactPerson", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], InsuranceCompanyDto.prototype, "notes", void 0);
class InsuranceCompanyUpdateDto {
    name;
    alias;
    mobile;
    email;
    address;
    vatin;
    contactPerson;
    notes;
}
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], InsuranceCompanyUpdateDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], InsuranceCompanyUpdateDto.prototype, "alias", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], InsuranceCompanyUpdateDto.prototype, "mobile", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEmail)(),
    __metadata("design:type", String)
], InsuranceCompanyUpdateDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], InsuranceCompanyUpdateDto.prototype, "address", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], InsuranceCompanyUpdateDto.prototype, "vatin", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], InsuranceCompanyUpdateDto.prototype, "contactPerson", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], InsuranceCompanyUpdateDto.prototype, "notes", void 0);
let InsuranceController = class InsuranceController {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    companies(q) {
        return this.prisma.customer.findMany({
            where: {
                type: client_1.CustomerType.INSURANCE,
                ...(q ? { name: { contains: q, mode: 'insensitive' } } : {}),
            },
            orderBy: { name: 'asc' },
        });
    }
    async company(id) {
        const company = await this.prisma.customer.findUnique({
            where: { id },
            include: {
                numberSeries: {
                    where: { active: true },
                    orderBy: [{ docType: 'asc' }, { financialYear: 'desc' }],
                },
                vehicles: { orderBy: { createdAt: 'desc' }, take: 10 },
            },
        });
        if (!company || company.type !== client_1.CustomerType.INSURANCE) {
            throw new common_1.NotFoundException('Insurance company not found');
        }
        return company;
    }
    async createCompany(dto) {
        const alias = sanitiseAlias(dto.alias);
        if (!alias)
            throw new common_1.BadRequestException('alias is required for insurance numbering');
        const prefix = (dto.prefix ?? 'INV').trim().toUpperCase();
        const startNumber = dto.startNumber ?? 10001;
        const padding = dto.padding ?? 5;
        const aliasInUse = await this.prisma.customer.findFirst({
            where: { type: client_1.CustomerType.INSURANCE, alias },
            select: { id: true },
        });
        if (aliasInUse)
            throw new common_1.BadRequestException(`alias "${alias}" already in use`);
        return this.prisma.$transaction(async (tx) => {
            const code = await nextInsurerCode(tx);
            const company = await tx.customer.create({
                data: {
                    code,
                    name: dto.name,
                    alias,
                    type: client_1.CustomerType.INSURANCE,
                    mobile: dto.mobile,
                    email: dto.email,
                    address: dto.address,
                    vatin: dto.vatin,
                    contactPerson: dto.contactPerson,
                    notes: dto.notes,
                },
            });
            await tx.documentNumberSeries.create({
                data: {
                    docType: client_1.DocType.SALES_INVOICE,
                    prefix,
                    customerId: company.id,
                    customerAlias: alias,
                    startNumber,
                    nextNumber: startNumber,
                    padding,
                    separator: '-',
                    active: true,
                },
            });
            return company;
        });
    }
    async updateCompany(id, dto) {
        const existing = await this.prisma.customer.findUnique({ where: { id } });
        if (!existing || existing.type !== client_1.CustomerType.INSURANCE) {
            throw new common_1.NotFoundException('Insurance company not found');
        }
        const data = { ...dto };
        if (dto.alias !== undefined) {
            const alias = sanitiseAlias(dto.alias);
            if (!alias)
                throw new common_1.BadRequestException('alias must not be empty');
            if (alias !== existing.alias) {
                const dup = await this.prisma.customer.findFirst({
                    where: { type: client_1.CustomerType.INSURANCE, alias, NOT: { id } },
                    select: { id: true },
                });
                if (dup)
                    throw new common_1.BadRequestException(`alias "${alias}" already in use`);
            }
            data.alias = alias;
        }
        return this.prisma.$transaction(async (tx) => {
            const updated = await tx.customer.update({ where: { id }, data });
            if (data.alias && data.alias !== existing.alias) {
                await tx.documentNumberSeries.updateMany({
                    where: { customerId: id },
                    data: { customerAlias: data.alias },
                });
            }
            return updated;
        });
    }
    async insured(id) {
        const company = await this.prisma.customer.findUnique({ where: { id }, select: { type: true } });
        if (!company || company.type !== client_1.CustomerType.INSURANCE) {
            throw new common_1.NotFoundException('Insurance company not found');
        }
        return this.prisma.customer.findMany({
            where: { type: client_1.CustomerType.INSURED, insuranceCompanyId: id, active: true },
            orderBy: { name: 'asc' },
            select: { id: true, code: true, name: true, mobile: true, vatin: true },
        });
    }
    claims(insuranceCompanyId, status) {
        return this.prisma.insuranceClaim.findMany({
            where: {
                ...(insuranceCompanyId ? { insuranceCompanyId } : {}),
                ...(status ? { approvalStatus: status } : {}),
            },
            include: { insuranceCompany: { select: { id: true, name: true, alias: true } } },
            orderBy: { createdAt: 'desc' },
        });
    }
    claim(id) {
        return this.prisma.insuranceClaim.findUnique({
            where: { id },
            include: {
                insuranceCompany: true,
                quotations: true,
                jobCards: true,
                invoices: true,
            },
        });
    }
    createClaim(body) {
        return this.prisma.insuranceClaim.create({ data: body });
    }
    updateClaim(id, body) {
        return this.prisma.insuranceClaim.update({ where: { id }, data: body });
    }
};
exports.InsuranceController = InsuranceController;
__decorate([
    (0, roles_decorator_1.Roles)(...roles_decorator_1.FINANCE_ROLES),
    (0, common_1.Get)('companies'),
    __param(0, (0, common_1.Query)('q')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], InsuranceController.prototype, "companies", null);
__decorate([
    (0, roles_decorator_1.Roles)(...roles_decorator_1.FINANCE_ROLES),
    (0, common_1.Get)('companies/:id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], InsuranceController.prototype, "company", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN, client_1.RoleName.MANAGER, client_1.RoleName.ACCOUNTANT),
    (0, common_1.Post)('companies'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [InsuranceCompanyDto]),
    __metadata("design:returntype", Promise)
], InsuranceController.prototype, "createCompany", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN, client_1.RoleName.MANAGER, client_1.RoleName.ACCOUNTANT),
    (0, common_1.Put)('companies/:id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, InsuranceCompanyUpdateDto]),
    __metadata("design:returntype", Promise)
], InsuranceController.prototype, "updateCompany", null);
__decorate([
    (0, roles_decorator_1.Roles)(...roles_decorator_1.FINANCE_ROLES),
    (0, common_1.Get)('companies/:id/insured'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], InsuranceController.prototype, "insured", null);
__decorate([
    (0, roles_decorator_1.Roles)(...roles_decorator_1.FINANCE_ROLES),
    (0, common_1.Get)('claims'),
    __param(0, (0, common_1.Query)('insuranceCompanyId')),
    __param(1, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], InsuranceController.prototype, "claims", null);
__decorate([
    (0, roles_decorator_1.Roles)(...roles_decorator_1.FINANCE_ROLES),
    (0, common_1.Get)('claims/:id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], InsuranceController.prototype, "claim", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN, client_1.RoleName.MANAGER, client_1.RoleName.SERVICE_ADVISOR, client_1.RoleName.ACCOUNTANT),
    (0, common_1.Post)('claims'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], InsuranceController.prototype, "createClaim", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN, client_1.RoleName.MANAGER, client_1.RoleName.SERVICE_ADVISOR, client_1.RoleName.ACCOUNTANT),
    (0, common_1.Put)('claims/:id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], InsuranceController.prototype, "updateClaim", null);
exports.InsuranceController = InsuranceController = __decorate([
    (0, common_1.Controller)('insurance'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], InsuranceController);
function sanitiseAlias(raw) {
    return (raw ?? '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}
async function nextInsurerCode(tx) {
    const last = await tx.customer.findFirst({
        where: { code: { startsWith: 'INS-' } },
        orderBy: { code: 'desc' },
        select: { code: true },
    });
    const lastNum = last?.code?.match(/(\d+)$/)?.[1];
    const next = (lastNum ? parseInt(lastNum, 10) : 0) + 1;
    return `INS-${String(next).padStart(4, '0')}`;
}
//# sourceMappingURL=insurance.controller.js.map