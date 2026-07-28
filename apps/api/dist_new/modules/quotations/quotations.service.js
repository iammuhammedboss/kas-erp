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
exports.QuotationsService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../../prisma/prisma.service");
const numbering_service_1 = require("../numbering/numbering.service");
const settings_service_1 = require("../settings/settings.service");
const insurance_claim_service_1 = require("../insurance/insurance-claim.service");
const totals_1 = require("../../common/totals");
let QuotationsService = class QuotationsService {
    prisma;
    numbering;
    settings;
    insurance;
    constructor(prisma, numbering, settings, insurance) {
        this.prisma = prisma;
        this.numbering = numbering;
        this.settings = settings;
        this.insurance = insurance;
    }
    async list(opts) {
        const page = opts.page ?? 1;
        const pageSize = Math.min(opts.pageSize ?? 25, 100);
        const dateFilter = {};
        if (opts.from)
            dateFilter.gte = new Date(opts.from);
        if (opts.to)
            dateFilter.lte = new Date(opts.to);
        const where = {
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
    async findOne(id) {
        const q = await this.prisma.quotation.findUnique({
            where: { id },
            include: {
                customer: true, vehicle: true,
                insuranceClaim: { include: { insuranceCompany: { select: { id: true, name: true, alias: true, address: true, vatin: true } } } },
                items: { orderBy: { position: 'asc' } },
            },
        });
        if (!q)
            throw new common_1.NotFoundException('Quotation not found');
        return q;
    }
    async create(data) {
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
            amount: (0, totals_1.lineAmount)({ ...l, discount: l.discount ?? 0 }),
            position: i,
        }));
        const t = (0, totals_1.totals)(lines, data.discount ?? 0, data.roundOff ?? 0);
        const number = await this.numbering.allocate({ docType: client_1.DocType.QUOTATION });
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
                status: data.status ?? client_1.QuotationStatus.DRAFT,
                items: { create: lines },
            },
            include: { items: true },
        });
    }
    async update(id, data) {
        const existing = await this.prisma.quotation.findUnique({ where: { id } });
        if (!existing)
            throw new common_1.NotFoundException();
        if (existing.status === client_1.QuotationStatus.APPROVED && data.items) {
            throw new common_1.BadRequestException('Cannot edit items on an approved quotation. Mark REVISED first.');
        }
        const resolved = await this.insurance.resolveForDoc({
            customerId: data.customerId ?? existing.customerId,
            insurance: data.insurance ?? null,
            existingClaimId: data.insuranceClaimId ?? existing.insuranceClaimId ?? null,
        });
        const baseUpdate = {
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
            const lines = data.items.map((l, i) => ({
                ...l,
                vatPercent: l.vatPercent ?? defaultVat,
                discount: l.discount ?? 0,
                amount: (0, totals_1.lineAmount)({ ...l, discount: l.discount ?? 0 }),
                position: i,
            }));
            const t = (0, totals_1.totals)(lines, data.discount ?? Number(existing.discount), data.roundOff ?? Number(existing.roundOff));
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
    async setStatus(id, status) {
        const data = { status };
        if (status === client_1.QuotationStatus.APPROVED)
            data.approvedAt = new Date();
        if (status === client_1.QuotationStatus.REJECTED)
            data.rejectedAt = new Date();
        return this.prisma.quotation.update({ where: { id }, data });
    }
    async duplicate(id) {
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
    async delete(id) {
        const existing = await this.prisma.quotation.findUnique({ where: { id } });
        if (!existing)
            throw new common_1.NotFoundException();
        if (existing.convertedJobCardId) {
            throw new common_1.BadRequestException('Quotation has been converted to a job card and cannot be deleted');
        }
        await this.prisma.$transaction([
            this.prisma.quotationItem.deleteMany({ where: { quotationId: id } }),
            this.prisma.damageReport.updateMany({ where: { quotationId: id }, data: { quotationId: null } }),
            this.prisma.quotation.delete({ where: { id } }),
        ]);
    }
};
exports.QuotationsService = QuotationsService;
exports.QuotationsService = QuotationsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        numbering_service_1.NumberingService,
        settings_service_1.SettingsService,
        insurance_claim_service_1.InsuranceClaimService])
], QuotationsService);
//# sourceMappingURL=quotations.service.js.map