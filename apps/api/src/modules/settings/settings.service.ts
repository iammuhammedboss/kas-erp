import { BadRequestException, Injectable } from '@nestjs/common';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import sharp from 'sharp';
import { PrismaService } from '../../prisma/prisma.service';

const ALLOWED_LOGO_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const SETTING_KEYS = {
  COMPANY: 'company',
  VAT_PERCENT: 'vatPercent',
  CURRENCY: 'currency',
  ROUND_OFF_ENABLED: 'roundOffEnabled',
  DISCOUNT_ENABLED: 'discountEnabled',
  MANDATORY_PHOTOS: 'mandatoryPhotos',  // { onVehicleSave, onQuotation, onJobCard, onClose, onDelivery }
  CUSTOMER_PRIVACY: 'customerPrivacy',  // what tracking page exposes
  STICKER_DEFAULT: 'stickerDefault',
} as const;

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) {}

  async get<T = any>(key: string, fallback?: T): Promise<T | undefined> {
    const row = await this.prisma.setting.findUnique({ where: { key } });
    return row ? (row.value as T) : fallback;
  }

  async getAll() {
    const rows = await this.prisma.setting.findMany();
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  }

  async set(key: string, value: any) {
    return this.prisma.setting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }

  async vatPercent(): Promise<number> {
    const v = await this.get<number>(SETTING_KEYS.VAT_PERCENT, 5);
    return Number(v ?? 5);
  }

  private uploadDir = path.resolve(process.cwd(), process.env.LOCAL_UPLOAD_DIR ?? 'uploads');

  /** Store a company logo: normalise to PNG (≤400×400), save under
   *  uploads/branding, and record its URL on the company setting. */
  async uploadLogo(file: Express.Multer.File) {
    if (!file?.buffer?.length) throw new BadRequestException('file required');
    if (!ALLOWED_LOGO_MIME.has(file.mimetype)) {
      throw new BadRequestException(`Unsupported image type: ${file.mimetype}`);
    }
    const png = await sharp(file.buffer)
      .rotate()
      .resize({ width: 400, height: 400, fit: 'inside', withoutEnlargement: true })
      .png()
      .toBuffer();

    const dir = path.join(this.uploadDir, 'branding');
    await fs.mkdir(dir, { recursive: true });
    const fileName = `logo-${Date.now()}.png`;
    await fs.writeFile(path.join(dir, fileName), png);
    const url = `/uploads/branding/${fileName}`;

    const company = (await this.get<Record<string, any>>(SETTING_KEYS.COMPANY, {})) ?? {};
    const previousLogo = company.logo;
    const updated = { ...company, logo: url };
    await this.set(SETTING_KEYS.COMPANY, updated);
    // Best-effort: remove the old logo file so we don't accumulate orphans.
    await this.deleteUpload(previousLogo);
    return updated;
  }

  /** Remove the company logo (file + setting). */
  async clearLogo() {
    const company = (await this.get<Record<string, any>>(SETTING_KEYS.COMPANY, {})) ?? {};
    const { logo, ...rest } = company;
    await this.set(SETTING_KEYS.COMPANY, rest);
    await this.deleteUpload(logo);
    return rest;
  }

  private async deleteUpload(url: string | undefined) {
    if (!url) return;
    const rel = String(url).replace(/^\/?uploads\//, '');
    const abs = path.resolve(this.uploadDir, rel);
    if (abs.startsWith(path.resolve(this.uploadDir) + path.sep)) {
      await fs.unlink(abs).catch(() => {});
    }
  }
}
