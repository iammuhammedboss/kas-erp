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
exports.NumberingController = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const prisma_service_1 = require("../../prisma/prisma.service");
let NumberingController = class NumberingController {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    list(docType) {
        return this.prisma.documentNumberSeries.findMany({
            where: docType ? { docType } : undefined,
            include: { customer: { select: { id: true, name: true, alias: true } } },
            orderBy: [{ docType: 'asc' }, { financialYear: 'desc' }],
        });
    }
    create(body) {
        return this.prisma.documentNumberSeries.create({ data: body });
    }
    update(id, body) {
        return this.prisma.documentNumberSeries.update({ where: { id }, data: body });
    }
    remove(id) {
        return this.prisma.documentNumberSeries.update({
            where: { id }, data: { active: false },
        });
    }
};
exports.NumberingController = NumberingController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Query)('docType')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], NumberingController.prototype, "list", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN),
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], NumberingController.prototype, "create", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN),
    (0, common_1.Put)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], NumberingController.prototype, "update", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN),
    (0, common_1.Delete)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], NumberingController.prototype, "remove", null);
exports.NumberingController = NumberingController = __decorate([
    (0, common_1.Controller)('numbering-series'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], NumberingController);
//# sourceMappingURL=numbering.controller.js.map