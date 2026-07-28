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
exports.SettingsService = exports.SETTING_KEYS = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../prisma/prisma.service");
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
};
exports.SettingsService = SettingsService;
exports.SettingsService = SettingsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], SettingsService);
//# sourceMappingURL=settings.service.js.map