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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PhotosService = void 0;
const common_1 = require("@nestjs/common");
const fs = __importStar(require("node:fs/promises"));
const path = __importStar(require("node:path"));
const sharp_1 = __importDefault(require("sharp"));
const prisma_service_1 = require("../../prisma/prisma.service");
const settings_service_1 = require("../settings/settings.service");
const vehicle_report_pdf_1 = require("./vehicle-report.pdf");
const ALLOWED_MIME = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif',
]);
const ALLOWED_CATEGORIES = new Set([
    'FRONT', 'REAR', 'LEFT', 'RIGHT', 'PLATE', 'ODOMETER', 'INTERIOR',
    'DAMAGE_CLOSEUP', 'SPARE_PART', 'BEFORE_REPAIR', 'AFTER_REPAIR',
    'REGISTRATION_CARD', 'CIVIL_ID',
]);
function safeSlug(s) {
    return s.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}
let PhotosService = class PhotosService {
    prisma;
    settings;
    constructor(prisma, settings) {
        this.prisma = prisma;
        this.settings = settings;
    }
    uploadDir = path.resolve(process.cwd(), process.env.LOCAL_UPLOAD_DIR ?? 'uploads');
    async save(file, params) {
        if (!file?.buffer?.length)
            throw new common_1.BadRequestException('file required');
        if (!ALLOWED_MIME.has(file.mimetype)) {
            throw new common_1.BadRequestException(`Unsupported image type: ${file.mimetype}`);
        }
        if (!ALLOWED_CATEGORIES.has(params.category)) {
            throw new common_1.BadRequestException(`Unknown photo category: ${params.category}`);
        }
        const vehicle = await this.prisma.vehicle.findUnique({
            where: { id: params.vehicleId },
            select: { id: true },
        });
        if (!vehicle)
            throw new common_1.NotFoundException('Vehicle not found');
        const safeVehicleId = safeSlug(params.vehicleId);
        if (safeVehicleId !== params.vehicleId) {
            throw new common_1.BadRequestException('Invalid vehicle id');
        }
        const original = await (0, sharp_1.default)(file.buffer)
            .rotate()
            .jpeg({ quality: 85 })
            .toBuffer();
        const preview = await (0, sharp_1.default)(file.buffer)
            .rotate()
            .resize({ width: 800, withoutEnlargement: true })
            .jpeg({ quality: 80 })
            .toBuffer();
        const ts = Date.now();
        const dir = path.join(this.uploadDir, 'vehicles', safeVehicleId);
        const resolved = path.resolve(dir);
        if (!resolved.startsWith(path.resolve(this.uploadDir) + path.sep)) {
            throw new common_1.BadRequestException('Invalid path');
        }
        await fs.mkdir(resolved, { recursive: true });
        const fileName = `${ts}-${safeSlug(params.category)}.jpg`;
        const previewName = `${ts}-${safeSlug(params.category)}-prev.jpg`;
        await fs.writeFile(path.join(resolved, fileName), original);
        await fs.writeFile(path.join(resolved, previewName), preview);
        return this.prisma.vehiclePhoto.create({
            data: {
                vehicleId: params.vehicleId,
                jobCardId: params.jobCardId,
                category: params.category,
                notes: params.notes,
                uploadedById: params.uploadedById,
                fileUrl: `/uploads/vehicles/${safeVehicleId}/${fileName}`,
                previewUrl: `/uploads/vehicles/${safeVehicleId}/${previewName}`,
                fileName: file.originalname?.slice(0, 255) ?? fileName,
            },
        });
    }
    list(vehicleId, jobCardId) {
        return this.prisma.vehiclePhoto.findMany({
            where: { vehicleId, ...(jobCardId ? { jobCardId } : {}) },
            orderBy: { createdAt: 'desc' },
        });
    }
    async renderVehiclePhotosPdf(vehicleId, res, title, categories) {
        const vehicle = await this.prisma.vehicle.findUnique({
            where: { id: vehicleId },
            include: { customer: { select: { name: true } } },
        });
        if (!vehicle)
            throw new common_1.NotFoundException('Vehicle not found');
        const photos = await this.prisma.vehiclePhoto.findMany({
            where: { vehicleId, ...(categories ? { category: { in: categories } } : {}) },
            orderBy: { createdAt: 'asc' },
        });
        const company = (await this.settings.get('company', {})) ?? {};
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="vehicle-${vehicle.code ?? vehicleId}-report.pdf"`);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        await (0, vehicle_report_pdf_1.renderVehicleReportPdf)(res, vehicle, photos, company, {
            title,
            date: new Date(),
        });
    }
    async remove(id) {
        const photo = await this.prisma.vehiclePhoto.findUnique({ where: { id } });
        if (!photo)
            throw new common_1.NotFoundException('Photo not found');
        for (const url of [photo.fileUrl, photo.previewUrl]) {
            if (!url)
                continue;
            const rel = url.replace(/^\/uploads\//, '');
            const abs = path.resolve(this.uploadDir, rel);
            if (abs.startsWith(path.resolve(this.uploadDir) + path.sep)) {
                await fs.unlink(abs).catch(() => { });
            }
        }
        return this.prisma.vehiclePhoto.delete({ where: { id } });
    }
};
exports.PhotosService = PhotosService;
exports.PhotosService = PhotosService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        settings_service_1.SettingsService])
], PhotosService);
//# sourceMappingURL=photos.service.js.map