import { Injectable, NotFoundException } from '@nestjs/common';
import { CustomerType, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class CustomersService {
  constructor(private prisma: PrismaService) {}

  async list(opts: {
    q?: string;
    type?: CustomerType;
    insuranceCompanyId?: string;
    page?: number;
    pageSize?: number;
  }) {
    const page = opts.page ?? 1;
    const pageSize = Math.min(opts.pageSize ?? 25, 100);
    const where: Prisma.CustomerWhereInput = {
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

  async create(data: any) {
    const code = data.code ?? (await this.nextCode());
    return this.prisma.customer.create({ data: { ...data, code } });
  }

  async update(id: string, data: any) {
    return this.prisma.customer.update({ where: { id }, data });
  }

  async findOne(id: string) {
    const c = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        documents: true,
        vehicles: { orderBy: { createdAt: 'desc' } },
        insuranceCompany: { select: { id: true, code: true, name: true, alias: true } },
      },
    });
    if (!c) throw new NotFoundException('Customer not found');
    return c;
  }

  async findOneRaw(id: string) {
    const c = await this.prisma.customer.findUnique({ where: { id } });
    if (!c) throw new NotFoundException('Customer not found');
    return c;
  }

  async remove(id: string) {
    return this.prisma.customer.update({ where: { id }, data: { active: false } });
  }

  async ledger(id: string, page?: number, pageSize?: number) {
    const pageNum = page && page > 0 ? page : 1;
    const size = Math.min(pageSize && pageSize > 0 ? pageSize : 100, 500);
    return this.prisma.ledgerEntry.findMany({
      where: { customerId: id },
      orderBy: { date: 'desc' },
      include: { invoice: { select: { number: true, date: true } } },
      skip: (pageNum - 1) * size,
      take: size,
    });
  }

  async outstanding(id: string) {
    const r = await this.prisma.ledgerEntry.aggregate({
      where: { customerId: id },
      _sum: { debit: true, credit: true },
    });
    return Number(r._sum.debit ?? 0) - Number(r._sum.credit ?? 0);
  }

  async findDuplicates(input: { mobile?: string; vatin?: string; name?: string }) {
    const or: Prisma.CustomerWhereInput[] = [];
    if (input.mobile) or.push({ mobile: input.mobile });
    if (input.vatin) or.push({ vatin: input.vatin });
    if (input.name) or.push({ name: { equals: input.name, mode: 'insensitive' } });
    if (!or.length) return [];
    return this.prisma.customer.findMany({ where: { OR: or }, take: 5 });
  }

  private async nextCode() {
    const last = await this.prisma.customer.findFirst({
      orderBy: { createdAt: 'desc' }, select: { code: true },
    });
    const lastNum = last?.code?.match(/(\d+)$/)?.[1];
    const next = (lastNum ? parseInt(lastNum, 10) : 0) + 1;
    return `CUST-${String(next).padStart(4, '0')}`;
  }
}
