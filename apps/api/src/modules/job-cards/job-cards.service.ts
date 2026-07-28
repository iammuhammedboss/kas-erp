import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DocType, LineItemType, Prisma } from '@prisma/client';
import * as crypto from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { NumberingService } from '../numbering/numbering.service';
import { SettingsService } from '../settings/settings.service';
import {
  InsuranceClaimInput,
  InsuranceClaimService,
} from '../insurance/insurance-claim.service';
import { lineAmount } from '../../common/totals';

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
export class JobCardsService {
  constructor(
    private prisma: PrismaService,
    private numbering: NumberingService,
    private settings: SettingsService,
    private insurance: InsuranceClaimService,
  ) {}

  async list(opts: { q?: string; statusId?: string; mechanicId?: string; page?: number; pageSize?: number }) {
    const page = opts.page ?? 1;
    const pageSize = Math.min(opts.pageSize ?? 25, 100);
    const where: Prisma.JobCardWhereInput = {
      ...(opts.statusId ? { statusId: opts.statusId } : {}),
      ...(opts.mechanicId ? { assignments: { some: { userId: opts.mechanicId, releasedAt: null } } } : {}),
      ...(opts.q ? { number: { contains: opts.q, mode: 'insensitive' } } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.jobCard.findMany({
        where, skip: (page - 1) * pageSize, take: pageSize,
        include: {
          customer: { select: { id: true, name: true, type: true } },
          vehicle: { select: { id: true, plateNumber: true, make: true, model: true, ownerName: true } },
          insuranceClaim: { select: { id: true, vehicleOwnerName: true } },
          status: true, priority: true,
        },
        orderBy: { date: 'desc' },
      }),
      this.prisma.jobCard.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }

  listStatuses() {
    return this.prisma.jobStatus.findMany({
      where: { active: true },
      orderBy: { position: 'asc' },
    });
  }

  listPriorities() {
    return this.prisma.jobPriority.findMany({
      where: { active: true },
      orderBy: { position: 'asc' },
    });
  }

  async findOne(id: string) {
    const j = await this.prisma.jobCard.findUnique({
      where: { id },
      include: {
        customer: true, vehicle: true,
        insuranceClaim: { include: { insuranceCompany: { select: { id: true, name: true, alias: true, address: true, vatin: true } } } },
        status: true, priority: true,
        items: { orderBy: { position: 'asc' } },
        tasks: { orderBy: { position: 'asc' } },
        assignments: { include: { user: { select: { id: true, fullName: true } }, department: true } },
        photos: { orderBy: { createdAt: 'desc' } },
        damageReports: { include: { marks: true } },
      },
    });
    if (!j) throw new NotFoundException('Job card not found');
    return j;
  }

  async findByQrPayload(payload: string) {
    return this.prisma.jobCard.findUnique({
      where: { qrPayload: payload },
      include: { customer: true, vehicle: true, status: true },
    });
  }

  async create(data: any) {
    const { customerId, insuranceClaimId } = await this.insurance.resolveForDoc({
      customerId: data.customerId,
      insurance: (data.insurance ?? null) as InsuranceClaimInput | null,
      existingClaimId: data.insuranceClaimId ?? null,
    });

    const defaultVat = await this.settings.vatPercent();
    const items = ((data.items as LineInput[]) ?? []).map((l, i) => ({
      ...l,
      vatPercent: l.vatPercent ?? defaultVat,
      discount: l.discount ?? 0,
      amount: lineAmount({ ...l, discount: l.discount ?? 0 }),
      position: i,
    }));
    const number = await this.numbering.allocate({ docType: DocType.JOB_CARD });
    const qrPayload = signedPayload(number);

    return this.prisma.jobCard.create({
      data: {
        number,
        qrPayload,
        customerId,
        vehicleId: data.vehicleId,
        insuranceClaimId,
        sourceQuotationId: data.sourceQuotationId,
        receptionChecklist: data.receptionChecklist ?? undefined,
        jobType: data.jobType ?? undefined,
        customerComplaint: data.customerComplaint,
        serviceAdvisorNotes: data.serviceAdvisorNotes,
        internalRemarks: data.internalRemarks,
        date: data.date ? new Date(data.date) : undefined,
        receivedDate: data.receivedDate ? new Date(data.receivedDate) : undefined,
        expectedDelivery: data.expectedDelivery ? new Date(data.expectedDelivery) : undefined,
        priorityId: data.priorityId,
        statusId: data.statusId,
        items: { create: items },
        tasks: data.tasks
          ? { create: (data.tasks as any[]).map((t: any, i: number) => ({ name: t.name, position: i })) }
          : undefined,
      },
      include: { items: true, tasks: true },
    });
  }

  async update(id: string, data: any) {
    const existing = await this.prisma.jobCard.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    if (existing.closedAt && data.items) {
      throw new BadRequestException('Cannot edit items on a closed job card');
    }

    const resolved = await this.insurance.resolveForDoc({
      customerId: data.customerId ?? existing.customerId,
      insurance: (data.insurance ?? null) as InsuranceClaimInput | null,
      existingClaimId: data.insuranceClaimId ?? existing.insuranceClaimId ?? null,
    });

    const baseUpdate: Prisma.JobCardUpdateInput = {
      customer: { connect: { id: resolved.customerId } },
      ...(data.vehicleId ? { vehicle: { connect: { id: data.vehicleId } } } : {}),
      ...(resolved.insuranceClaimId
        ? { insuranceClaim: { connect: { id: resolved.insuranceClaimId } } }
        : { insuranceClaim: { disconnect: true } }),
      ...(data.receptionChecklist !== undefined ? { receptionChecklist: data.receptionChecklist } : {}),
      ...(data.jobType !== undefined ? { jobType: data.jobType } : {}),
      ...(data.customerComplaint !== undefined ? { customerComplaint: data.customerComplaint } : {}),
      ...(data.serviceAdvisorNotes !== undefined ? { serviceAdvisorNotes: data.serviceAdvisorNotes } : {}),
      ...(data.internalRemarks !== undefined ? { internalRemarks: data.internalRemarks } : {}),
      ...(data.date ? { date: new Date(data.date) } : {}),
      ...(data.receivedDate !== undefined
        ? { receivedDate: data.receivedDate ? new Date(data.receivedDate) : null }
        : {}),
      ...(data.expectedDelivery !== undefined
        ? { expectedDelivery: data.expectedDelivery ? new Date(data.expectedDelivery) : null }
        : {}),
      ...(data.priorityId !== undefined
        ? data.priorityId
          ? { priority: { connect: { id: data.priorityId } } }
          : { priority: { disconnect: true } }
        : {}),
      ...(data.statusId !== undefined
        ? data.statusId
          ? { status: { connect: { id: data.statusId } } }
          : { status: { disconnect: true } }
        : {}),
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
      return this.prisma.$transaction(async (tx) => {
        await tx.jobCardItem.deleteMany({ where: { jobCardId: id } });
        return tx.jobCard.update({
          where: { id },
          data: { ...baseUpdate, items: { create: lines } },
          include: { items: true, tasks: true },
        });
      });
    }
    return this.prisma.jobCard.update({ where: { id }, data: baseUpdate });
  }

  async fromQuotation(quotationId: string) {
    const q = await this.prisma.quotation.findUnique({
      where: { id: quotationId }, include: { items: true },
    });
    if (!q) throw new NotFoundException();
    if (q.status !== 'APPROVED') {
      throw new BadRequestException('Quotation must be APPROVED before converting to job card');
    }
    if (q.convertedJobCardId) {
      throw new BadRequestException('Quotation has already been converted to a job card');
    }
    if (!q.vehicleId) {
      throw new BadRequestException(
        'Quotation has no vehicle attached — cannot create a job card from it',
      );
    }
    const created = await this.create({
      customerId: q.customerId,
      vehicleId: q.vehicleId,
      insuranceClaimId: q.insuranceClaimId,
      sourceQuotationId: q.id,
      items: q.items.map((i) => ({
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
    await this.prisma.quotation.update({
      where: { id: q.id }, data: { convertedJobCardId: created.id },
    });
    return created;
  }

  async duplicate(id: string) {
    const src = await this.findOne(id);
    return this.create({
      customerId: src.customerId,
      vehicleId: src.vehicleId,
      insuranceClaimId: src.insuranceClaimId ?? undefined,
      customerComplaint: src.customerComplaint ?? undefined,
      serviceAdvisorNotes: src.serviceAdvisorNotes ?? undefined,
      internalRemarks: src.internalRemarks ?? undefined,
      priorityId: src.priorityId ?? undefined,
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
      tasks: src.tasks.map((t) => ({ name: t.name })),
    });
  }

  async delete(id: string) {
    const existing = await this.prisma.jobCard.findUnique({
      where: { id },
      include: { invoices: { select: { id: true, number: true } } },
    });
    if (!existing) throw new NotFoundException();
    if (existing.invoices.length) {
      const numbers = existing.invoices.map((i) => i.number).join(', ');
      throw new BadRequestException(
        `Job card has invoice(s) (${numbers}); cancel and delete those first`,
      );
    }
    if (existing.closedAt) {
      throw new BadRequestException('Cannot delete a closed job card');
    }
    // Detach the source quotation marker so it can be re-converted later.
    await this.prisma.quotation.updateMany({
      where: { convertedJobCardId: id },
      data: { convertedJobCardId: null },
    });
    await this.prisma.$transaction([
      this.prisma.jobCardItem.deleteMany({ where: { jobCardId: id } }),
      this.prisma.jobCardTask.deleteMany({ where: { jobCardId: id } }),
      this.prisma.jobCardAssignment.deleteMany({ where: { jobCardId: id } }),
      this.prisma.damageReport.updateMany({ where: { jobCardId: id }, data: { jobCardId: null } }),
      this.prisma.vehiclePhoto.updateMany({ where: { jobCardId: id }, data: { jobCardId: null } }),
      this.prisma.jobCard.delete({ where: { id } }),
    ]);
  }

  async setStatus(id: string, statusId: string) {
    return this.prisma.jobCard.update({ where: { id }, data: { statusId } });
  }

  async assignMechanic(id: string, userId: string, departmentId?: string) {
    return this.prisma.jobCardAssignment.create({
      data: { jobCardId: id, userId, departmentId },
    });
  }

  async releaseAssignment(assignmentId: string) {
    return this.prisma.jobCardAssignment.update({
      where: { id: assignmentId }, data: { releasedAt: new Date() },
    });
  }

  async toggleTask(jobCardId: string, taskId: string, done: boolean, userId: string) {
    return this.prisma.jobCardTask.update({
      where: { id: taskId },
      data: {
        done,
        completedAt: done ? new Date() : null,
        completedById: done ? userId : null,
      },
    });
  }

  async addTasks(jobCardId: string, tasks: { name: string }[]) {
    const existing = await this.prisma.jobCardTask.count({ where: { jobCardId } });
    return this.prisma.jobCardTask.createMany({
      data: tasks.map((t, i) => ({ jobCardId, name: t.name, position: existing + i })),
    });
  }

  async close(id: string) {
    return this.prisma.jobCard.update({
      where: { id }, data: { closedAt: new Date() },
    });
  }
}

function signedPayload(seed: string): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is required to sign QR payloads');
  }
  return crypto.createHmac('sha256', secret).update(seed).digest('hex').slice(0, 32);
}
