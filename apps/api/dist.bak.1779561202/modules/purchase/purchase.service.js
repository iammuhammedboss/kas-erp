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
exports.PurchaseService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../../prisma/prisma.service");
const numbering_service_1 = require("../numbering/numbering.service");
const totals_1 = require("../../common/totals");
let PurchaseService = class PurchaseService {
    prisma;
    numbering;
    constructor(prisma, numbering) {
        this.prisma = prisma;
        this.numbering = numbering;
    }
    async list(opts) {
        const bills = await this.prisma.purchaseBill.findMany({
            where: opts.q ? { number: { contains: opts.q, mode: 'insensitive' } } : undefined,
            include: { items: true },
            orderBy: { date: 'desc' },
            take: 100,
        });
        if (!bills.length)
            return bills;
        const supplierIds = Array.from(new Set(bills.map((b) => b.supplierId)));
        const suppliers = await this.prisma.customer.findMany({
            where: { id: { in: supplierIds } },
            select: { id: true, name: true, code: true },
        });
        const byId = new Map(suppliers.map((s) => [s.id, s]));
        return bills.map((b) => ({ ...b, supplier: byId.get(b.supplierId) ?? null }));
    }
    async findOne(id) {
        const bill = await this.prisma.purchaseBill.findUnique({
            where: { id }, include: { items: { include: { item: true } } },
        });
        if (!bill)
            throw new common_1.NotFoundException();
        return bill;
    }
    async create(data) {
        const lines = data.items.map((l) => ({
            ...l,
            amount: (0, totals_1.lineAmount)({ ...l, discount: l.discount ?? 0 }),
        }));
        const t = (0, totals_1.totals)(lines, data.discount ?? 0);
        const number = await this.numbering.allocate({ docType: client_1.DocType.PURCHASE_BILL });
        const bill = await this.prisma.purchaseBill.create({
            data: {
                number,
                supplierId: data.supplierId,
                supplierInvoiceNo: data.supplierInvoiceNo,
                notes: data.notes,
                discount: data.discount ?? 0,
                subTotal: t.subTotal, vatTotal: t.vatTotal, grandTotal: t.grandTotal,
                items: { create: lines },
            },
            include: { items: true },
        });
        await this.prisma.$transaction(bill.items.flatMap((i) => [
            this.prisma.item.update({
                where: { id: i.itemId }, data: { currentStock: { increment: Number(i.quantity) } },
            }),
            this.prisma.stockMovement.create({
                data: { itemId: i.itemId, delta: Number(i.quantity), reason: 'PURCHASE', refType: 'PurchaseBill', refId: bill.id },
            }),
        ]));
        return bill;
    }
};
exports.PurchaseService = PurchaseService;
exports.PurchaseService = PurchaseService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService, numbering_service_1.NumberingService])
], PurchaseService);
//# sourceMappingURL=purchase.service.js.map