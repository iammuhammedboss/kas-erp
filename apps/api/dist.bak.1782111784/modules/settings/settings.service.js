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
exports.SettingsService = exports.SETTING_KEYS = void 0;
const common_1 = require("@nestjs/common");
const fs = __importStar(require("node:fs/promises"));
const path = __importStar(require("node:path"));
const sharp_1 = __importDefault(require("sharp"));
const prisma_service_1 = require("../../prisma/prisma.service");
const ALLOWED_LOGO_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
exports.SETTING_KEYS = {
    COMPANY: 'company',
    VAT_PERCENT: 'vatPercent',
    CURRENCY: 'currency',
    ROUND_OFF_ENABLED: 'roundOffEnabled',
    DISCOUNT_ENABLED: 'discountEnabled',
    MANDATORY_PHOTOS: 'mandatoryPhotos',
    CUSTOMER_PRIVACY: 'customerPrivacy',
    STICKER_DEFAULT: 'stickerDefault',
};
let SettingsService = class SettingsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async get(key, fallback) {
        const row = await this.prisma.setting.findUnique({ where: { key } });
        return row ? row.value : fallback;
    }
    async getAll() {
        const rows = await this.prisma.setting.findMany();
        return Object.fromEntries(rows.map((r) => [r.key, r.value]));
    }
    async set(key, value) {
        return this.prisma.setting.upsert({
            where: { key },
            update: { value },
            create: { key, value },
        });
    }
    async vatPercent() {
        const v = await this.get(exports.SETTING_KEYS.VAT_PERCENT, 5);
        return Number(v ?? 5);
    }
    uploadDir = path.resolve(process.cwd(), process.env.LOCAL_UPLOAD_DIR ?? 'uploads');
    async uploadLogo(file) {
        if (!file?.buffer?.length)
            throw new common_1.BadRequestException('file required');
        if (!ALLOWED_LOGO_MIME.has(file.mimetype)) {
            throw new common_1.BadRequestException(`Unsupported image type: ${file.mimetype}`);
        }
        const png = await (0, sharp_1.default)(file.buffer)
            .rotate()
            .resize({ width: 400, height: 400, fit: 'inside', withoutEnlargement: true })
            .png()
            .toBuffer();
        const dir = path.join(this.uploadDir, 'branding');
        await fs.mkdir(dir, { recursive: true });
        const fileName = `logo-${Date.now()}.png`;
        await fs.writeFile(path.join(dir, fileName), png);
        const url = `/uploads/branding/${fileName}`;
        const company = (await this.get(exports.SETTING_KEYS.COMPANY, {})) ?? {};
        const previousLogo = company.logo;
        const updated = { ...company, logo: url };
        await this.set(exports.SETTING_KEYS.COMPANY, updated);
        await this.deleteUpload(previousLogo);
        return updated;
    }
    async clearLogo() {
        const company = (await this.get(exports.SETTING_KEYS.COMPANY, {})) ?? {};
        const { logo, ...rest } = company;
        await this.set(exports.SETTING_KEYS.COMPANY, rest);
        await this.deleteUpload(logo);
        return rest;
    }
    async deleteUpload(url) {
        if (!url)
            return;
        const rel = String(url).replace(/^\/?uploads\//, '');
        const abs = path.resolve(this.uploadDir, rel);
        if (abs.startsWith(path.resolve(this.uploadDir) + path.sep)) {
            await fs.unlink(abs).catch(() => { });
        }
    }
};
exports.SettingsService = SettingsService;
exports.SettingsService = SettingsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], SettingsService);
//# sourceMappingURL=settings.service.js.map