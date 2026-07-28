import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class VehiclesService {
  constructor(private prisma: PrismaService) {}

  async list(opts: { q?: string; customerId?: string; page?: number; pageSize?: number }) {
    const page = opts.page ?? 1;
    const pageSize = Math.min(opts.pageSize ?? 25, 100);
    const where: Prisma.VehicleWhereInput = {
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

  async create(data: any) {
    const code = data.code ?? (await this.nextCode());
    return this.prisma.vehicle.create({ data: { ...data, code } });
  }

  async update(id: string, data: any) {
    return this.prisma.vehicle.update({ where: { id }, data });
  }

  async findOne(id: string) {
    const v = await this.prisma.vehicle.findUnique({
      where: { id },
      include: {
        customer: true,
        photos: { orderBy: { createdAt: 'desc' } },
        damageReports: true,
      },
    });
    if (!v) throw new NotFoundException('Vehicle not found');
    return v;
  }

  async findByCode(code: string) {
    return this.prisma.vehicle.findUnique({
      where: { code },
      include: { customer: { select: { id: true, name: true } } },
    });
  }

  async history(id: string) {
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

  private async nextCode() {
    const last = await this.prisma.vehicle.findFirst({
      orderBy: { createdAt: 'desc' }, select: { code: true },
    });
    const lastNum = last?.code?.match(/(\d+)$/)?.[1];
    const next = (lastNum ? parseInt(lastNum, 10) : 0) + 1;
    return `VEH-${String(next).padStart(4, '0')}`;
  }
}
