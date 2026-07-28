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
exports.ReportsController = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../prisma/prisma.service");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
let ReportsController = class ReportsController {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async dashboard() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
        const [todayVehicles, openJobs, pendingQuotes, waitingApproval, readyForDelivery, lowStock, todaySales, monthSales, pendingInsurance,] = await Promise.all([
            this.prisma.jobCard.count({ where: { date: { gte: today } } }),
            this.prisma.jobCard.count({ where: { closedAt: null } }),
            this.prisma.quotation.count({ where: { status: 'PENDING' } }),
            this.prisma.quotation.count({ where: { status: { in: ['PENDING', 'DRAFT'] } } }),
            this.prisma.jobCard.count({ where: { status: { name: 'Ready for delivery' } } }),
            this.prisma.$queryRaw `SELECT COUNT(*)::int AS count FROM "Item" WHERE active = true AND "currentStock" <= "minStock"`,
            this.prisma.invoice.aggregate({ where: { date: { gte: today } }, _sum: { grandTotal: true } }),
            this.prisma.invoice.aggregate({ where: { date: { gte: monthStart } }, _sum: { grandTotal: true } }),
            this.prisma.insuranceClaim.count({ where: { approvalStatus: 'PENDING' } }),
        ]);
        const outstandingAgg = await this.prisma.invoice.aggregate({
            where: { status: { in: ['OPEN', 'PARTIAL'] } },
            _sum: { grandTotal: true, paidTotal: true },
        });
        const outstanding = Number(outstandingAgg._sum.grandTotal ?? 0) - Number(outstandingAgg._sum.paidTotal ?? 0);
        return {
            todayVehicles,
            openJobs,
            pendingQuotes,
            waitingApproval,
            readyForDelivery,
            lowStock: Number(lowStock?.[0]?.count ?? 0),
            todaySales: Number(todaySales._sum.grandTotal ?? 0),
            monthSales: Number(monthSales._sum.grandTotal ?? 0),
            outstanding,
            pendingInsurance,
        };
    }
    async mechanicWorkload() {
        const rows = await this.prisma.jobCardAssignment.groupBy({
            by: ['userId'],
            where: { releasedAt: null },
            _count: { _all: true },
        });
        const users = await this.prisma.user.findMany({
            where: { id: { in: rows.map((r) => r.userId) } },
            select: { id: true, fullName: true, role: true },
        });
        return rows.map((r) => ({
            user: users.find((u) => u.id === r.userId),
            activeJobs: r._count._all,
        }));
    }
};
exports.ReportsController = ReportsController;
__decorate([
    (0, roles_decorator_1.Roles)(...roles_decorator_1.STAFF_ROLES),
    (0, common_1.Get)('dashboard'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], ReportsController.prototype, "dashboard", null);
__decorate([
    (0, roles_decorator_1.Roles)(...roles_decorator_1.STAFF_ROLES),
    (0, common_1.Get)('mechanic-workload'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], ReportsController.prototype, "mechanicWorkload", null);
exports.ReportsController = ReportsController = __decorate([
    (0, common_1.Controller)('reports'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ReportsController);
//# sourceMappingURL=reports.controller.js.map