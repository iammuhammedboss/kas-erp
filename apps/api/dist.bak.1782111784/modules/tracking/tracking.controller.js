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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TrackingController = void 0;
const common_1 = require("@nestjs/common");
const public_decorator_1 = require("../../common/decorators/public.decorator");
const prisma_service_1 = require("../../prisma/prisma.service");
const settings_service_1 = require("../settings/settings.service");
const photos_service_1 = require("../photos/photos.service");
const PUBLIC_PHOTO_CATEGORIES = ['BEFORE_REPAIR', 'AFTER_REPAIR', 'FRONT', 'REAR'];
let TrackingController = class TrackingController {
    prisma;
    settings;
    photos;
    constructor(prisma, settings, photos) {
        this.prisma = prisma;
        this.settings = settings;
        this.photos = photos;
    }
    async track(vehicleCode, jobCardNumber, qr) {
        const privacy = (await this.settings.get('customerPrivacy', {})) ?? {};
        const company = (await this.settings.get('company', {})) ?? {};
        const job = await this.resolveJob({ vehicle: vehicleCode, jobCard: jobCardNumber, qr });
        if (!job)
            throw new common_1.NotFoundException('No active job found for that ID');
        const photos = privacy.showPhotos
            ? await this.prisma.vehiclePhoto.findMany({
                where: { vehicleId: job.vehicleId, category: { in: PUBLIC_PHOTO_CATEGORIES } },
                orderBy: { createdAt: 'desc' },
                select: { id: true, previewUrl: true, fileUrl: true, category: true },
            })
            : [];
        const reportQuery = qr
            ? `qr=${encodeURIComponent(qr)}`
            : jobCardNumber
                ? `jobCard=${encodeURIComponent(jobCardNumber)}`
                : vehicleCode
                    ? `vehicle=${encodeURIComponent(vehicleCode)}`
                    : '';
        return {
            garage: { name: company.name, phone: company.phone, email: company.email },
            vehicle: {
                plate: job.vehicle.plateNumber,
                make: job.vehicle.make,
                model: job.vehicle.model,
                code: job.vehicle.code,
            },
            jobCard: {
                number: job.number,
                receivedAt: job.date,
                expectedDelivery: job.expectedDelivery,
                status: job.status?.name ?? 'Unknown',
                statusColor: job.status?.color,
            },
            timeline: buildTimeline(job),
            photos,
            reportUrl: photos.length ? `/api/track/report?${reportQuery}` : null,
            ...(privacy.showQuotation && job.sourceQuotationId
                ? { quotationNumber: (await this.prisma.quotation.findUnique({ where: { id: job.sourceQuotationId }, select: { number: true } }))?.number }
                : {}),
        };
    }
    async report(res, vehicleCode, jobCardNumber, qr) {
        const privacy = (await this.settings.get('customerPrivacy', {})) ?? {};
        if (!privacy.showPhotos)
            throw new common_1.ForbiddenException('Photos are not shared for this job');
        const job = await this.resolveJob({ vehicle: vehicleCode, jobCard: jobCardNumber, qr });
        if (!job)
            throw new common_1.NotFoundException('No active job found for that ID');
        return this.photos.renderVehiclePhotosPdf(job.vehicleId, res, 'Vehicle Inspection Report', PUBLIC_PHOTO_CATEGORIES);
    }
    async resolveJob({ vehicle, jobCard, qr }) {
        if (qr) {
            return this.prisma.jobCard.findFirst({
                where: { OR: [{ qrPayload: qr }, { number: qr }] },
                include: jobInclude(),
            });
        }
        if (jobCard) {
            return this.prisma.jobCard.findUnique({
                where: { number: jobCard },
                include: jobInclude(),
            });
        }
        if (vehicle) {
            return this.prisma.jobCard.findFirst({
                where: { vehicle: { code: vehicle } },
                include: jobInclude(),
                orderBy: { date: 'desc' },
            });
        }
        return null;
    }
};
exports.TrackingController = TrackingController;
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)(),
    __param(0, (0, common_1.Query)('vehicle')),
    __param(1, (0, common_1.Query)('jobCard')),
    __param(2, (0, common_1.Query)('qr')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], TrackingController.prototype, "track", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('report'),
    __param(0, (0, common_1.Res)()),
    __param(1, (0, common_1.Query)('vehicle')),
    __param(2, (0, common_1.Query)('jobCard')),
    __param(3, (0, common_1.Query)('qr')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String]),
    __metadata("design:returntype", Promise)
], TrackingController.prototype, "report", null);
exports.TrackingController = TrackingController = __decorate([
    (0, common_1.Controller)('track'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        settings_service_1.SettingsService,
        photos_service_1.PhotosService])
], TrackingController);
function jobInclude() {
    return {
        vehicle: true,
        status: true,
        customer: { select: { name: true, mobile: true } },
        tasks: { orderBy: { position: 'asc' } },
    };
}
function buildTimeline(job) {
    const events = [{ at: job.date, label: 'Vehicle received' }];
    for (const t of job.tasks ?? []) {
        if (t.done && t.completedAt)
            events.push({ at: t.completedAt, label: t.name });
    }
    if (job.closedAt)
        events.push({ at: job.closedAt, label: 'Closed' });
    return events.sort((a, b) => +new Date(a.at) - +new Date(b.at));
}
//# sourceMappingURL=tracking.controller.js.map