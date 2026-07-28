import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DocType, QuotationStatus, LineItemType, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { NumberingService } from '../numbering/numbering.service';
import { SettingsService } from '../settings/settings.service';
import {
  InsuranceClaimInput,
  InsuranceClaimService,
} from '../insurance/insurance-claim.service';
import { totals, lineAmount } from '../../common/totals';

interface LineInput {
  type: LineItemType;
  itemId?: string;
  name: string;
  description?: string;
  unit?: string;
  quantity: number;
  rate: number;
  discount?: number;
  vatPercent?: number;
}

@Injectable()
export class QuotationsService {
  constructor(
    private prisma: PrismaService,
    private numbering: NumberingService,
    private settings: SettingsService,
    private insurance: InsuranceClaimService,
  ) {}

  async list(opts: {
    q?: string;
    customerId?: string;
    status?: QuotationStatus;
    page?: number;
    pageSize?: number;
    from?: string;
    to?: string;
  }) {
    const page = opts.page ?? 1;
    const pageSize = Math.min(opts.pageSize ?? 25, 100);
    const dateFilter: Prisma.DateTimeFilter = {};
    if (opts.from) dateFilter.gte = new Date(opts.from);
    if (opts.to) dateFilter.lte = new Date(opts.to);
    const where: Prisma.QuotationWhereInput = {
      ...(opts.customerId ? { customerId: opts.customerId } : {}),
      ...(opts.status ? { status: opts.status } : {}),
      ...(opts.q ? { number: { contains: opts.q, mode: 'insensitive' } } : {}),
      ...(opts.from || opts.to ? { date: dateFilter } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.quotation.findMany({
        where, skip: (page - 1) * pageSize, take: pageSize,
        include: {
          customer: { select: { id: true, name: true, type: true } },
          vehicle: { select: { id: true, plateNumber: true, make: true, model: true } },
          insuranceClaim: { select: { id: true, vehicleOwnerName: true } },
        },
        orderBy: { date: 'desc' },
      }),
      this.prisma.quotation.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }

  async findOne(id: string) {
    const q = await this.prisma.quotation.findUnique({
      where: { id },
      include: {
        customer: true, vehicle: true,
        insuranceClaim: { include: { insuranceCompany: { select: { id: true, name: true, alias: true, address: true, vatin: true } } } },
        items: { orderBy: { position: 'asc' } },
      },
    });
    if (!q) throw new NotFoundException('Quotation not found');
    return q;
  }

  async create(data: {
    customerId: string;
    vehicleId?: string;
    insuranceClaimId?: string;
    insurance?: InsuranceClaimInput | null;
    notes?: string;
    termsConditions?: string;
    discount?: number;
    roundOff?: number;
    vehicleReceivedAt?: Date | string;
    items: LineInput[];
    status?: QuotationStatus;
  }) {
    const { customerId, insuranceClaimId } = await this.insurance.resolveForDoc({
      customerId: data.customerId,
      insurance: data.insurance ?? null,
      existingClaimId: data.insuranceClaimId ?? null,
    });

    const defaultVat = await this.settings.vatPercent();
    const lines = data.items.map((l, i) => ({
      ...l,
      vatPercent: l.vatPercent ?? defaultVat,
      discount: l.discount ?? 0,
      amount: lineAmount({ ...l, discount: l.discount ?? 0 }),
      position: i,
    }));
    const t = totals(lines, data.discount ?? 0, data.roundOff ?? 0);
    const number = await this.numbering.allocate({ docType: DocType.QUOTATION });

    return this.prisma.quotation.create({
      data: {
        number,
        customerId,
        vehicleId: data.vehicleId,
        insuranceClaimId,
        vehicleReceivedAt: data.vehicleReceivedAt
          ? new Date(data.vehicleReceivedAt)
          : undefined,
        notes: data.notes,
        termsConditions: data.termsConditions,
        discount: data.discount ?? 0,
        roundOff: data.roundOff ?? 0,
        subTotal: t.subTotal,
        vatTotal: t.vatTotal,
        grandTotal: t.grandTotal,
        status: data.status ?? QuotationStatus.DRAFT,
        items: { create: lines },
      },
      include: { items: true },
    });
  }

  async update(id: string, data: any) {
    const existing = await this.prisma.quotation.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    if (existing.status === QuotationStatus.APPROVED && data.items) {
      throw new BadRequestException('Cannot edit items on an approved quotation. Mark REVISED first.');
    }

    // Resolve customer/claim (preserve existing claim if no insurance payload sent).
    const resolved = await this.insurance.resolveForDoc({
      customerId: data.customerId ?? existing.customerId,
      insurance: data.insurance ?? null,
      existingClaimId: data.insuranceClaimId ?? existing.insuranceClaimId ?? null,
    });

    const baseUpdate: Prisma.QuotationUpdateInput = {
      customer: { connect: { id: resolved.customerId } },
      ...(data.vehicleId !== undefined
        ? data.vehicleId
          ? { vehicle: { connect: { id: data.vehicleId } } }
          : { vehicle: { disconnect: true } }
        : {}),
      ...(resolved.insuranceClaimId
        ? { insuranceClaim: { connect: { id: resolved.insuranceClaimId } } }
        : { insuranceClaim: { disconnect: true } }),
      ...(data.notes !== undefined ? { notes: data.notes } : {}),
      ...(data.termsConditions !== undefined ? { termsConditions: data.termsConditions } : {}),
      ...(data.vehicleReceivedAt !== undefined ? { vehicleReceivedAt: new Date(data.vehicleReceivedAt) } : {}),
    };

    if (data.items) {
      const defaultVat = await this.settings.vatPercent();
      const lines = (data.items as LineInput[]).map((l, i) => ({
        ...l,
        vatPercent: l.vatPercent ?? defaultVat,
        discount: l.discount ?? 0,
        amount: lineAmount({ ...l, discount: l.discount ?? 0 }),
        position: i,
      }));
      const t = totals(
        lines,
        data.discount ?? Number(existing.discount),
        data.roundOff ?? Number(existing.roundOff),
      );
      return this.prisma.$transaction(async (tx) => {
        await tx.quotationItem.deleteMany({ where: { quotationId: id } });
        return tx.quotation.update({
          where: { id },
          data: {
            ...baseUpdate,
            discount: data.discount ?? Number(existing.discount),
            roundOff: data.roundOff ?? Number(existing.roundOff),
            subTotal: t.subTotal,
            vatTotal: t.vatTotal,
            grandTotal: t.grandTotal,
            items: { create: lines },
          },
          include: { items: true },
        });
      });
    }
    return this.prisma.quotation.update({
      where: { id },
      data: {
        ...baseUpdate,
        ...(data.discount !== undefined ? { discount: data.discount } : {}),
        ...(data.roundOff !== undefined ? { roundOff: data.roundOff } : {}),
      },
    });
  }

  async setStatus(id: string, status: QuotationStatus) {
    const data: Prisma.QuotationUpdateInput = { status };
    if (status === QuotationStatus.APPROVED) data.approvedAt = new Date();
    if (status === QuotationStatus.REJECTED) data.rejectedAt = new Date();
    return this.prisma.quotation.update({ where: { id }, data });
  }

  async duplicate(id: string) {
    const src = await this.findOne(id);
    return this.create({
      customerId: src.customerId,
      vehicleId: src.vehicleId ?? undefined,
      insuranceClaimId: src.insuranceClaimId ?? undefined,
      notes: src.notes ?? undefined,
      termsConditions: src.termsConditions ?? undefined,
      discount: Number(src.discount),
      roundOff: Number(src.roundOff),
      vehicleReceivedAt: src.vehicleReceivedAt ?? undefined,
      items: src.items.map((i) => ({
        type: i.type,
        itemId: i.itemId ?? undefined,
        name: i.name,
        description: i.description ?? undefined,
        unit: i.unit ?? undefined,
        quantity: Number(i.quantity),
        rate: Number(i.rate),
        discount: Number(i.discount),
        vatPercent: Number(i.vatPercent),
      })),
    });
  }

  async delete(id: string) {
    const existing = await this.prisma.quotation.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    if (existing.convertedJobCardId) {
      throw new BadRequestException(
        'Quotation has been converted to a job card and cannot be deleted',
      );
    }
    await this.prisma.$transaction([
      this.prisma.quotationItem.deleteMany({ where: { quotationId: id } }),
      this.prisma.damageReport.updateMany({ where: { quotationId: id }, data: { quotationId: null } }),
      this.prisma.quotation.delete({ where: { id } }),
    ]);
  }
}
