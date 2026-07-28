import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

/** Map a Prisma unique-constraint violation (P2002) to a friendly 409 naming
 *  the clashing field (e.g. barcode/code) instead of leaking a 500. */
function rethrowUnique(e: unknown): never {
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
    const target = e.meta?.target;
    const fields = Array.isArray(target) ? target.join(', ') : String(target ?? 'value');
    throw new ConflictException(`An item with this ${fields} already exists`);
  }
  throw e;
}

@Injectable()
export class InventoryService {
  constructor(private prisma: PrismaService) {}

  async listItems(opts: { q?: string; categoryId?: string; lowStock?: boolean; page?: number; pageSize?: number }) {
    const page = opts.page ?? 1;
    const pageSize = Math.min(opts.pageSize ?? 50, 200);
    const where: Prisma.ItemWhereInput = {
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

  async create(data: any) {
    const code = data.code ?? (await this.nextCode());
    try {
      return await this.prisma.item.create({
        data: {
          ...data,
          code,
          currentStock: data.openingStock ?? 0,
        },
      });
    } catch (e) {
      rethrowUnique(e);
    }
  }

  async update(id: string, data: any) {
    try {
      return await this.prisma.item.update({ where: { id }, data });
    } catch (e) {
      rethrowUnique(e);
    }
  }

  async getOne(id: string) {
    const item = await this.prisma.item.findUnique({
      where: { id },
      include: {
        category: true,
        movements: { orderBy: { createdAt: 'desc' }, take: 50 },
      },
    });
    if (!item) throw new NotFoundException();
    return item;
  }

  async lookupByBarcode(barcode: string) {
    return this.prisma.item.findFirst({ where: { OR: [{ barcode }, { code: barcode }] } });
  }

  async adjust(id: string, delta: number, notes?: string) {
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

  createCategory(name: string) {
    return this.prisma.itemCategory.create({ data: { name } });
  }

  private async nextCode() {
    const last = await this.prisma.item.findFirst({
      orderBy: { createdAt: 'desc' }, select: { code: true },
    });
    const lastNum = last?.code?.match(/(\d+)$/)?.[1];
    const next = (lastNum ? parseInt(lastNum, 10) : 0) + 1;
    return `ITM-${String(next).padStart(5, '0')}`;
  }
}
