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
exports.DamageController = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const prisma_service_1 = require("../../prisma/prisma.service");
let DamageController = class DamageController {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    categories() {
        return this.prisma.damageCategory.findMany({ where: { active: true }, orderBy: { position: 'asc' } });
    }
    createCategory(body) {
        return this.prisma.damageCategory.create({ data: body });
    }
    list() {
        return this.prisma.damageReport.findMany({
            include: { vehicle: { select: { plateNumber: true, make: true } }, marks: true },
            orderBy: { createdAt: 'desc' },
            take: 50,
        });
    }
    one(id) {
        return this.prisma.damageReport.findUnique({
            where: { id }, include: { vehicle: true, marks: { include: { category: true } } },
        });
    }
    createReport(body) {
        const { marks = [], ...rest } = body;
        return this.prisma.damageReport.create({
            data: {
                ...rest,
                marks: { create: marks.map((m) => ({ ...m, acceptedByStaff: m.acceptedByStaff ?? true })) },
            },
            include: { marks: true },
        });
    }
    addMark(id, body) {
        return this.prisma.damageMark.create({
            data: { damageReportId: id, ...body, acceptedByStaff: body.acceptedByStaff ?? true },
        });
    }
    updateMark(id, body) {
        return this.prisma.damageMark.update({ where: { id }, data: body });
    }
    deleteMark(id) {
        return this.prisma.damageMark.delete({ where: { id } });
    }
};
exports.DamageController = DamageController;
__decorate([
    (0, roles_decorator_1.Roles)(...roles_decorator_1.STAFF_ROLES),
    (0, common_1.Get)('categories'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], DamageController.prototype, "categories", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN),
    (0, common_1.Post)('categories'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], DamageController.prototype, "createCategory", null);
__decorate([
    (0, roles_decorator_1.Roles)(...roles_decorator_1.STAFF_ROLES),
    (0, common_1.Get)('reports'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], DamageController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('reports/:id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], DamageController.prototype, "one", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN, client_1.RoleName.MANAGER, client_1.RoleName.SERVICE_ADVISOR),
    (0, common_1.Post)('reports'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], DamageController.prototype, "createReport", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN, client_1.RoleName.MANAGER, client_1.RoleName.SERVICE_ADVISOR),
    (0, common_1.Post)('reports/:id/marks'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], DamageController.prototype, "addMark", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN, client_1.RoleName.MANAGER, client_1.RoleName.SERVICE_ADVISOR),
    (0, common_1.Put)('marks/:markId'),
    __param(0, (0, common_1.Param)('markId')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], DamageController.prototype, "updateMark", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN, client_1.RoleName.MANAGER, client_1.RoleName.SERVICE_ADVISOR),
    (0, common_1.Delete)('marks/:markId'),
    __param(0, (0, common_1.Param)('markId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], DamageController.prototype, "deleteMark", null);
exports.DamageController = DamageController = __decorate([
    (0, common_1.Controller)('damage'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], DamageController);
//# sourceMappingURL=damage.controller.js.map