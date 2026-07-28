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
exports.VehiclesService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../prisma/prisma.service");
let VehiclesService = class VehiclesService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async list(opts) {
        const page = opts.page ?? 1;
        const pageSize = Math.min(opts.pageSize ?? 25, 100);
        const where = {
            ...(opts.customerId ? { customerId: opts.customerId } : {}),
            ...(opts.q
                ? {
                    OR: [
                        { plateNumber: { contains: opts.q, mode: 'insensitive' } },
                        { make: { contains: opts.q, mode: 'insensitive' } },
                        { model: { contains: opts.q, mode: 'insensitive' } },
                        { code: { contains: opts.q, mode: 'insensitive' } },
                        { chassisNumber: { contains: opts.q, mode: 'insensitive' } },
                    ],
                }
                : {}),
        };
        const [items, total] = await Promise.all([
            this.prisma.vehicle.findMany({
                where, skip: (page - 1) * pageSize, take: pageSize,
                include: { customer: { select: { id: true, name: true, mobile: true, type: true } } },
                orderBy: { createdAt: 'desc' },
            }),
            this.prisma.vehicle.count({ where }),
        ]);
        return { items, total, page, pageSize };
    }
    async create(data) {
        const code = data.code ?? (await this.nextCode());
        return this.prisma.vehicle.create({ data: { ...data, code } });
    }
    async update(id, data) {
        return this.prisma.vehicle.update({ where: { id }, data });
    }
    async findOne(id) {
        const v = await this.prisma.vehicle.findUnique({
            where: { id },
            include: {
                customer: true,
                photos: { orderBy: { createdAt: 'desc' } },
                damageReports: true,
            },
        });
        if (!v)
            throw new common_1.NotFoundException('Vehicle not found');
        return v;
    }
    async findByCode(code) {
        return this.prisma.vehicle.findUnique({
            where: { code },
            include: { customer: { select: { id: true, name: true } } },
        });
    }
    async history(id) {
        const [jobCards, invoices] = await Promise.all([
            this.prisma.jobCard.findMany({
                where: { vehicleId: id },
                include: { status: true },
                orderBy: { date: 'desc' },
            }),
            this.prisma.invoice.findMany({
                where: { vehicleId: id },
                orderBy: { date: 'desc' },
            }),
        ]);
        return { jobCards, invoices };
    }
    async nextCode() {
        const last = await this.prisma.vehicle.findFirst({
            orderBy: { createdAt: 'desc' }, select: { code: true },
        });
        const lastNum = last?.code?.match(/(\d+)$/)?.[1];
        const next = (lastNum ? parseInt(lastNum, 10) : 0) + 1;
        return `VEH-${String(next).padStart(4, '0')}`;
    }
};
exports.VehiclesService = VehiclesService;
exports.VehiclesService = VehiclesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], VehiclesService);
//# sourceMappingURL=vehicles.service.js.map