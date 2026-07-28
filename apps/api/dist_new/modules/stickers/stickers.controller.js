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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StickersController = void 0;
const common_1 = require("@nestjs/common");
const QRCode = __importStar(require("qrcode"));
const bwip_js_1 = __importDefault(require("bwip-js"));
const pdfkit_1 = __importDefault(require("pdfkit"));
const client_1 = require("@prisma/client");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const prisma_service_1 = require("../../prisma/prisma.service");
const settings_service_1 = require("../settings/settings.service");
let StickersController = class StickersController {
    prisma;
    settings;
    constructor(prisma, settings) {
        this.prisma = prisma;
        this.settings = settings;
    }
    async png(id, res) {
        const jc = await this.prisma.jobCard.findUnique({
            where: { id },
            include: { customer: true, vehicle: true },
        });
        if (!jc)
            throw new common_1.NotFoundException();
        const trackUrl = `${process.env.PUBLIC_TRACKING_URL ?? 'http://localhost:3000/track'}?qr=${encodeURIComponent(jc.qrPayload ?? jc.number)}`;
        const qr = await QRCode.toBuffer(trackUrl, { width: 240, margin: 1 });
        res.setHeader('Content-Type', 'image/png');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.send(qr);
    }
    async pdf(id, res, size) {
        const jc = await this.prisma.jobCard.findUnique({
            where: { id },
            include: { customer: true, vehicle: true, assignments: { include: { user: true }, take: 1 } },
        });
        if (!jc)
            throw new common_1.NotFoundException();
        const company = (await this.settings.get('company', {})) ?? {};
        const [w, h] = size === 'small' ? [50 * 2.835, 30 * 2.835] : [80 * 2.835, 50 * 2.835];
        const trackUrl = `${process.env.PUBLIC_TRACKING_URL ?? 'http://localhost:3000/track'}?qr=${encodeURIComponent(jc.qrPayload ?? jc.number)}`;
        const qrPng = await QRCode.toBuffer(trackUrl, { width: 200, margin: 1 });
        const barcodePng = await bwip_js_1.default.toBuffer({
            bcid: 'code128', text: jc.number, scale: 2, height: 10, includetext: false,
        });
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="${jc.number}-sticker.pdf"`);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        const doc = new pdfkit_1.default({ size: [w, h], margin: 6 });
        doc.pipe(res);
        doc.fontSize(8).font('Helvetica-Bold').text(company.name ?? 'Garage', { align: 'left' });
        doc.fontSize(7).font('Helvetica').text(jc.number, { align: 'left' });
        doc.text(`Plate: ${jc.vehicle.plateNumber}`);
        doc.text(`${jc.vehicle.make} ${jc.vehicle.model}`);
        doc.text(`Cust: ${jc.customer.name}`);
        if (jc.customer.mobile)
            doc.text(`Mob: ${jc.customer.mobile}`);
        doc.text(`Recv: ${new Date(jc.date).toLocaleDateString('en-OM')}`);
        doc.image(qrPng, w - 70, 6, { width: 60, height: 60 });
        doc.image(barcodePng, 6, h - 28, { width: w - 12, height: 22 });
        doc.end();
        this.prisma.jobCard.update({ where: { id }, data: { stickerPrintedAt: new Date() } }).catch(() => { });
    }
};
exports.StickersController = StickersController;
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN, client_1.RoleName.MANAGER, client_1.RoleName.SERVICE_ADVISOR, client_1.RoleName.MECHANIC, client_1.RoleName.STOREKEEPER),
    (0, common_1.Get)('job-card/:id/png'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], StickersController.prototype, "png", null);
__decorate([
    (0, roles_decorator_1.Roles)(client_1.RoleName.ADMIN, client_1.RoleName.MANAGER, client_1.RoleName.SERVICE_ADVISOR, client_1.RoleName.MECHANIC, client_1.RoleName.STOREKEEPER),
    (0, common_1.Get)('job-card/:id/pdf'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Res)()),
    __param(2, (0, common_1.Query)('size')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String]),
    __metadata("design:returntype", Promise)
], StickersController.prototype, "pdf", null);
exports.StickersController = StickersController = __decorate([
    (0, common_1.Controller)('stickers'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService, settings_service_1.SettingsService])
], StickersController);
//# sourceMappingURL=stickers.controller.js.map