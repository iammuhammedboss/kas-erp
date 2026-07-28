import { Injectable, NotFoundException } from '@nestjs/common';
import { DocType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { NumberingService } from '../numbering/numbering.service';
import { totals, lineAmount } from '../../common/totals';

@Injectable()
export class PurchaseService {
  constructor(private prisma: PrismaService, private numbering: NumberingService) {}

  async list(opts: { q?: string; page?: number; pageSize?: number }) {
    const page = opts.page ?? 1;
    const pageSize = Math.min(opts.pageSize ?? 25, 100);
    const where = opts.q ? { number: { contains: opts.q, mode: 'insensitive' as const } } : undefined;
    const [items, total] = await Promise.all([
      this.prisma.purchaseBill.findMany({
        where,
        include: { items: true, supplier: { select: { id: true, name: true, code: true } } },
        orderBy: { date: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.purchaseBill.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }

  async findOne(id: string) {
    const bill = await this.prisma.purchaseBill.findUnique({
      where: { id }, include: { items: { include: { item: true } } },
    });
    if (!bill) throw new NotFoundException();
    return bill;
  }

  async create(data: any) {
    const lines = (data.items as any[]).map((l) => ({
      ...l,
      amount: lineAmount({ ...l, discount: l.discount ?? 0 }),
    }));
    const t = totals(lines, data.discount ?? 0);
    const number = await this.numbering.allocate({ docType: DocType.PURCHASE_BILL });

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

    // Increase stock + record movements
    await this.prisma.$transaction(
      bill.items.flatMap((i) => [
        this.prisma.item.update({
          where: { id: i.itemId }, data: { currentStock: { increment: Number(i.quantity) } },
        }),
        this.prisma.stockMovement.create({
          data: { itemId: i.itemId, delta: Number(i.quantity), reason: 'PURCHASE', refType: 'PurchaseBill', refId: bill.id },
        }),
      ]),
    );
    return bill;
  }
}
