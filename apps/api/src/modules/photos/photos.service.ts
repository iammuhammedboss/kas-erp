import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import sharp from 'sharp';
import type { Response } from 'express';
import { PrismaService } from '../../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { renderVehicleReportPdfHtml } from './vehicle-report.html-pdf';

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

function safeSlug(s: string) {
  return s.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

@Injectable()
export class PhotosService {
  constructor(
    private prisma: PrismaService,
    private settings: SettingsService,
  ) {}

  private uploadDir = path.resolve(process.cwd(), process.env.LOCAL_UPLOAD_DIR ?? 'uploads');

  async save(
    file: Express.Multer.File,
    params: {
      vehicleId: string;
      jobCardId?: string;
      category: string;
      notes?: string;
      uploadedById?: string;
    },
  ) {
    if (!file?.buffer?.length) throw new BadRequestException('file required');
    if (!ALLOWED_MIME.has(file.mimetype)) {
      throw new BadRequestException(`Unsupported image type: ${file.mimetype}`);
    }
    if (!ALLOWED_CATEGORIES.has(params.category)) {
      throw new BadRequestException(`Unknown photo category: ${params.category}`);
    }

    // Confirm the vehicle exists before letting any path use the id.
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id: params.vehicleId },
      select: { id: true },
    });
    if (!vehicle) throw new NotFoundException('Vehicle not found');

    const safeVehicleId = safeSlug(params.vehicleId);
    if (safeVehicleId !== params.vehicleId) {
      throw new BadRequestException('Invalid vehicle id');
    }

    // Always normalize via sharp — strips EXIF, blocks polyglot files, picks our extension.
    // Cap the long edge — nothing in the app (UI, PDFs) ever renders beyond this,
    // so keeping the phone-camera original (often 4000px+) just wastes disk/backup space.
    const original = await sharp(file.buffer)
      .rotate()
      .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toBuffer();
    const preview = await sharp(file.buffer)
      .rotate()
      .resize({ width: 800, withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .toBuffer();

    const ts = Date.now();
    const dir = path.join(this.uploadDir, 'vehicles', safeVehicleId);
    // Resolve and verify the final dir is inside the upload root.
    const resolved = path.resolve(dir);
    if (!resolved.startsWith(path.resolve(this.uploadDir) + path.sep)) {
      throw new BadRequestException('Invalid path');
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

  list(vehicleId: string, jobCardId?: string) {
    return this.prisma.vehiclePhoto.findMany({
      where: { vehicleId, ...(jobCardId ? { jobCardId } : {}) },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Stream a Vehicle Preview / Inspection Report PDF — a 2-column album of all
   * the vehicle's uploaded images under the bilingual company letterhead. The
   * report title is configurable (defaults to "VEHICLE INSPECTION REPORT").
   */
  async renderVehiclePhotosPdf(
    vehicleId: string,
    res: Response,
    title?: string,
    section?: string,
    imageSize?: string,
  ) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id: vehicleId },
      include: { customer: { select: { name: true } } },
    });
    if (!vehicle) throw new NotFoundException('Vehicle not found');

    const validSection = section === 'before' || section === 'after' ? section : 'both';
    const validImageSize = imageSize === 'small' || imageSize === 'large' ? imageSize : 'medium';

    const categoryFilter =
      validSection === 'before' ? ['BEFORE_REPAIR'] :
      validSection === 'after'  ? ['AFTER_REPAIR']  : undefined;

    const photos = await this.prisma.vehiclePhoto.findMany({
      where: { vehicleId, ...(categoryFilter ? { category: { in: categoryFilter } } : {}) },
      orderBy: { createdAt: 'asc' },
    });
    const company = (await this.settings.get<any>('company', {})) ?? {};

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="vehicle-${vehicle.code ?? vehicleId}-report.pdf"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const pdfBuffer = await renderVehicleReportPdfHtml(vehicle as any, photos as any, company, {
      title,
      date: new Date(),
      section: validSection,
      imageSize: validImageSize,
    });
    res.end(pdfBuffer);
  }

  /**
   * Stream a photo file for authenticated staff only — used for sensitive
   * categories (CIVIL_ID, REGISTRATION_CARD) that are excluded from the
   * public /uploads static mount so a leaked URL can't expose an ID document.
   */
  async readFileForStaff(id: string, variant: 'file' | 'preview') {
    const photo = await this.prisma.vehiclePhoto.findUnique({ where: { id } });
    if (!photo) throw new NotFoundException('Photo not found');
    const url = variant === 'preview' ? photo.previewUrl ?? photo.fileUrl : photo.fileUrl;
    if (!url) throw new NotFoundException('Photo not found');
    const rel = url.replace(/^\/uploads\//, '');
    const abs = path.resolve(this.uploadDir, rel);
    if (!abs.startsWith(path.resolve(this.uploadDir) + path.sep)) {
      throw new BadRequestException('Invalid path');
    }
    const buffer = await fs.readFile(abs);
    return { buffer, contentType: 'image/jpeg' as const };
  }

  async remove(id: string) {
    const photo = await this.prisma.vehiclePhoto.findUnique({ where: { id } });
    if (!photo) throw new NotFoundException('Photo not found');
    // Best-effort delete files
    for (const url of [photo.fileUrl, photo.previewUrl]) {
      if (!url) continue;
      const rel = url.replace(/^\/uploads\//, '');
      const abs = path.resolve(this.uploadDir, rel);
      if (abs.startsWith(path.resolve(this.uploadDir) + path.sep)) {
        await fs.unlink(abs).catch(() => {});
      }
    }
    return this.prisma.vehiclePhoto.delete({ where: { id } });
  }
}
