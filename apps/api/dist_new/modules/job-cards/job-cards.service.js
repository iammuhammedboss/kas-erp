"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.JobCardsService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const crypto = __importStar(require("crypto"));
const prisma_service_1 = require("../../prisma/prisma.service");
const numbering_service_1 = require("../numbering/numbering.service");
const settings_service_1 = require("../settings/settings.service");
const insurance_claim_service_1 = require("../insurance/insurance-claim.service");
const totals_1 = require("../../common/totals");
let JobCardsService = class JobCardsService {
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
        const where = {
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
    async findOne(id) {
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
        if (!j)
            throw new common_1.NotFoundException('Job card not found');
        return j;
    }
    async findByQrPayload(payload) {
        return this.prisma.jobCard.findUnique({
            where: { qrPayload: payload },
            include: { customer: true, vehicle: true, status: true },
        });
    }
    async create(data) {
        const { customerId, insuranceClaimId } = await this.insurance.resolveForDoc({
            customerId: data.customerId,
            insurance: (data.insurance ?? null),
            existingClaimId: data.insuranceClaimId ?? null,
        });
        const defaultVat = await this.settings.vatPercent();
        const items = (data.items ?? []).map((l, i) => ({
            ...l,
            vatPercent: l.vatPercent ?? defaultVat,
            discount: l.discount ?? 0,
            amount: (0, totals_1.lineAmount)({ ...l, discount: l.discount ?? 0 }),
            position: i,
        }));
        const number = await this.numbering.allocate({ docType: client_1.DocType.JOB_CARD });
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
                expectedDelivery: data.expectedDelivery ? new Date(data.expectedDelivery) : undefined,
                priorityId: data.priorityId,
                statusId: data.statusId,
                items: { create: items },
                tasks: data.tasks
                    ? { create: data.tasks.map((t, i) => ({ name: t.name, position: i })) }
                    : undefined,
            },
            include: { items: true, tasks: true },
        });
    }
    async update(id, data) {
        const existing = await this.prisma.jobCard.findUnique({ where: { id } });
        if (!existing)
            throw new common_1.NotFoundException();
        if (existing.closedAt && data.items) {
            throw new common_1.BadRequestException('Cannot edit items on a closed job card');
        }
        const resolved = await this.insurance.resolveForDoc({
            customerId: data.customerId ?? existing.customerId,
            insurance: (data.insurance ?? null),
            existingClaimId: data.insuranceClaimId ?? existing.insuranceClaimId ?? null,
        });
        const baseUpdate = {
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
            const lines = data.items.map((l, i) => ({
                ...l,
                vatPercent: l.vatPercent ?? defaultVat,
                discount: l.discount ?? 0,
                amount: (0, totals_1.lineAmount)({ ...l, discount: l.discount ?? 0 }),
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
    async fromQuotation(quotationId) {
        const q = await this.prisma.quotation.findUnique({
            where: { id: quotationId }, include: { items: true },
        });
        if (!q)
            throw new common_1.NotFoundException();
        if (q.status !== 'APPROVED') {
            throw new common_1.BadRequestException('Quotation must be APPROVED before converting to job card');
        }
        if (q.convertedJobCardId) {
            throw new common_1.BadRequestException('Quotation has already been converted to a job card');
        }
        if (!q.vehicleId) {
            throw new common_1.BadRequestException('Quotation has no vehicle attached — cannot create a job card from it');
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
    async duplicate(id) {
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
    async delete(id) {
        const existing = await this.prisma.jobCard.findUnique({
            where: { id },
            include: { invoices: { select: { id: true, number: true } } },
        });
        if (!existing)
            throw new common_1.NotFoundException();
        if (existing.invoices.length) {
            const numbers = existing.invoices.map((i) => i.number).join(', ');
            throw new common_1.BadRequestException(`Job card has invoice(s) (${numbers}); cancel and delete those first`);
        }
        if (existing.closedAt) {
            throw new common_1.BadRequestException('Cannot delete a closed job card');
        }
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
    async setStatus(id, statusId) {
        return this.prisma.jobCard.update({ where: { id }, data: { statusId } });
    }
    async assignMechanic(id, userId, departmentId) {
        return this.prisma.jobCardAssignment.create({
            data: { jobCardId: id, userId, departmentId },
        });
    }
    async releaseAssignment(assignmentId) {
        return this.prisma.jobCardAssignment.update({
            where: { id: assignmentId }, data: { releasedAt: new Date() },
        });
    }
    async toggleTask(jobCardId, taskId, done, userId) {
        return this.prisma.jobCardTask.update({
            where: { id: taskId },
            data: {
                done,
                completedAt: done ? new Date() : null,
                completedById: done ? userId : null,
            },
        });
    }
    async addTasks(jobCardId, tasks) {
        const existing = await this.prisma.jobCardTask.count({ where: { jobCardId } });
        return this.prisma.jobCardTask.createMany({
            data: tasks.map((t, i) => ({ jobCardId, name: t.name, position: existing + i })),
        });
    }
    async close(id) {
        return this.prisma.jobCard.update({
            where: { id }, data: { closedAt: new Date() },
        });
    }
};
exports.JobCardsService = JobCardsService;
exports.JobCardsService = JobCardsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        numbering_service_1.NumberingService,
        settings_service_1.SettingsService,
        insurance_claim_service_1.InsuranceClaimService])
], JobCardsService);
function signedPayload(seed) {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('JWT_SECRET is required to sign QR payloads');
    }
    return crypto.createHmac('sha256', secret).update(seed).digest('hex').slice(0, 32);
}
//# sourceMappingURL=job-cards.service.js.map