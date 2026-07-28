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
exports.InventoryService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../../prisma/prisma.service");
function rethrowUnique(e) {
    if (e instanceof client_1.Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const target = e.meta?.target;
        const fields = Array.isArray(target) ? target.join(', ') : String(target ?? 'value');
        throw new common_1.ConflictException(`An item with this ${fields} already exists`);
    }
    throw e;
}
let InventoryService = class InventoryService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async listItems(opts) {
        const page = opts.page ?? 1;
        const pageSize = Math.min(opts.pageSize ?? 50, 200);
        const where = {
            active: true,
            ...(opts.categoryId ? { categoryId: opts.categoryId } : {}),
            ...(opts.q ? {
                OR: [
                    { name: { contains: opts.q, mode: 'insensitive' } },
                    { code: { contains: opts.q, mode: 'insensitive' } },
                    { barcode: { equals: opts.q } },
                ],
            } : {}),
        };
        const [items, total] = await Promise.all([
            this.prisma.item.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, include: { category: true } }),
            this.prisma.item.count({ where }),
        ]);
        if (opts.lowStock) {
            return {
                items: items.filter((i) => Number(i.currentStock) <= Number(i.minStock)),
                total, page, pageSize,
            };
        }
        return { items, total, page, pageSize };
    }
    async create(data) {
        const code = data.code ?? (await this.nextCode());
        try {
            return await this.prisma.item.create({
                data: {
                    ...data,
                    code,
                    currentStock: data.openingStock ?? 0,
                },
            });
        }
        catch (e) {
            rethrowUnique(e);
        }
    }
    async update(id, data) {
        try {
            return await this.prisma.item.update({ where: { id }, data });
        }
        catch (e) {
            rethrowUnique(e);
        }
    }
    async getOne(id) {
        const item = await this.prisma.item.findUnique({
            where: { id },
            include: {
                category: true,
                movements: { orderBy: { createdAt: 'desc' }, take: 50 },
            },
        });
        if (!item)
            throw new common_1.NotFoundException();
        return item;
    }
    async lookupByBarcode(barcode) {
        return this.prisma.item.findFirst({ where: { OR: [{ barcode }, { code: barcode }] } });
    }
    async adjust(id, delta, notes) {
        return this.prisma.$transaction([
            this.prisma.item.update({ where: { id }, data: { currentStock: { increment: delta } } }),
            this.prisma.stockMovement.create({
                data: { itemId: id, delta, reason: 'ADJUSTMENT', notes },
            }),
        ]);
    }
    listCategories() {
        return this.prisma.itemCategory.findMany({ where: { active: true }, orderBy: { name: 'asc' } });
    }
    createCategory(name) {
        return this.prisma.itemCategory.create({ data: { name } });
    }
    async nextCode() {
        const last = await this.prisma.item.findFirst({
            orderBy: { createdAt: 'desc' }, select: { code: true },
        });
        const lastNum = last?.code?.match(/(\d+)$/)?.[1];
        const next = (lastNum ? parseInt(lastNum, 10) : 0) + 1;
        return `ITM-${String(next).padStart(5, '0')}`;
    }
};
exports.InventoryService = InventoryService;
exports.InventoryService = InventoryService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], InventoryService);
//# sourceMappingURL=inventory.service.js.map