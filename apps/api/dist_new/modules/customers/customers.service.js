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
exports.CustomersService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../prisma/prisma.service");
let CustomersService = class CustomersService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async list(opts) {
        const page = opts.page ?? 1;
        const pageSize = Math.min(opts.pageSize ?? 25, 100);
        const where = {
            ...(opts.type ? { type: opts.type } : {}),
            ...(opts.insuranceCompanyId ? { insuranceCompanyId: opts.insuranceCompanyId } : {}),
            ...(opts.q
                ? {
                    OR: [
                        { name: { contains: opts.q, mode: 'insensitive' } },
                        { mobile: { contains: opts.q } },
                        { vatin: { contains: opts.q } },
                        { code: { contains: opts.q, mode: 'insensitive' } },
                        { alias: { contains: opts.q, mode: 'insensitive' } },
                    ],
                }
                : {}),
        };
        const [items, total] = await Promise.all([
            this.prisma.customer.findMany({
                where, skip: (page - 1) * pageSize, take: pageSize,
                orderBy: { createdAt: 'desc' },
            }),
            this.prisma.customer.count({ where }),
        ]);
        return { items, total, page, pageSize };
    }
    async create(data) {
        const code = data.code ?? (await this.nextCode());
        return this.prisma.customer.create({ data: { ...data, code } });
    }
    async update(id, data) {
        return this.prisma.customer.update({ where: { id }, data });
    }
    async findOne(id) {
        const c = await this.prisma.customer.findUnique({
            where: { id },
            include: {
                documents: true,
                vehicles: { orderBy: { createdAt: 'desc' } },
                insuranceCompany: { select: { id: true, code: true, name: true, alias: true } },
            },
        });
        if (!c)
            throw new common_1.NotFoundException('Customer not found');
        return c;
    }
    async findOneRaw(id) {
        const c = await this.prisma.customer.findUnique({ where: { id } });
        if (!c)
            throw new common_1.NotFoundException('Customer not found');
        return c;
    }
    async remove(id) {
        return this.prisma.customer.update({ where: { id }, data: { active: false } });
    }
    async ledger(id) {
        return this.prisma.ledgerEntry.findMany({
            where: { customerId: id },
            orderBy: { date: 'desc' },
            include: { invoice: { select: { number: true, date: true } } },
        });
    }
    async outstanding(id) {
        const r = await this.prisma.ledgerEntry.aggregate({
            where: { customerId: id },
            _sum: { debit: true, credit: true },
        });
        return Number(r._sum.debit ?? 0) - Number(r._sum.credit ?? 0);
    }
    async findDuplicates(input) {
        const or = [];
        if (input.mobile)
            or.push({ mobile: input.mobile });
        if (input.vatin)
            or.push({ vatin: input.vatin });
        if (input.name)
            or.push({ name: { equals: input.name, mode: 'insensitive' } });
        if (!or.length)
            return [];
        return this.prisma.customer.findMany({ where: { OR: or }, take: 5 });
    }
    async nextCode() {
        const last = await this.prisma.customer.findFirst({
            orderBy: { createdAt: 'desc' }, select: { code: true },
        });
        const lastNum = last?.code?.match(/(\d+)$/)?.[1];
        const next = (lastNum ? parseInt(lastNum, 10) : 0) + 1;
        return `CUST-${String(next).padStart(4, '0')}`;
    }
};
exports.CustomersService = CustomersService;
exports.CustomersService = CustomersService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], CustomersService);
//# sourceMappingURL=customers.service.js.map