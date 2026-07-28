import { Controller, ForbiddenException, Get, NotFoundException, Query, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { PhotosService } from '../photos/photos.service';

interface PrivacySettings {
  showPhotos?: boolean;
  showQuotation?: boolean;
  showInvoice?: boolean;
  showBalance?: boolean;
}

/**
 * Photo categories a customer is allowed to see on the public tracker / report.
 * Sensitive documents (CIVIL_ID, REGISTRATION_CARD, interiors, etc.) are never
 * exposed publicly even though they live on the same vehicle.
 */
const PUBLIC_PHOTO_CATEGORIES = ['BEFORE_REPAIR', 'AFTER_REPAIR', 'FRONT', 'REAR'];

interface LookupQuery {
  vehicle?: string;
  jobCard?: string;
  qr?: string;
}

@Controller('track')
export class TrackingController {
  constructor(
    private prisma: PrismaService,
    private settings: SettingsService,
    private photos: PhotosService,
  ) {}

  /** Public lookup by Vehicle code, Job Card number, or QR payload. No OTP in phase 1. */
  @Public()
  @Get()
  async track(
    @Query('vehicle') vehicleCode?: string,
    @Query('jobCard') jobCardNumber?: string,
    @Query('qr') qr?: string,
  ) {
    const privacy = (await this.settings.get<PrivacySettings>('customerPrivacy', {})) ?? {};
    const company = (await this.settings.get<any>('company', {})) ?? {};

    const job = await this.resolveJob({ vehicle: vehicleCode, jobCard: jobCardNumber, qr });
    if (!job) throw new NotFoundException('No active job found for that ID');

    // Photos are uploaded against the vehicle (jobCardId is not populated), so
    // fetch by vehicleId + the customer-visible categories rather than via the
    // (empty) JobCard→VehiclePhoto relation.
    const photos = privacy.showPhotos
      ? await this.prisma.vehiclePhoto.findMany({
          where: { vehicleId: job.vehicleId, category: { in: PUBLIC_PHOTO_CATEGORIES } },
          orderBy: { createdAt: 'desc' },
          select: { id: true, previewUrl: true, fileUrl: true, category: true },
        })
      : [];

    // Build the same query string back so the customer can download the report
    // through the public endpoint below using whatever identifier they entered.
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
      // Internal remarks NEVER exposed (PRD § 18.3)
      ...(privacy.showQuotation && job.sourceQuotationId
        ? { quotationNumber: (await this.prisma.quotation.findUnique({ where: { id: job.sourceQuotationId }, select: { number: true } }))?.number }
        : {}),
    };
  }

  /**
   * Public Vehicle Inspection Report download. Resolves the job exactly like the
   * tracker, honours the `showPhotos` privacy flag, and streams a PDF limited to
   * the customer-visible photo categories.
   */
  @Public()
  // This triggers a full headless-Chromium render — much heavier than a
  // typical request, so it gets a tighter limit than the global default.
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Get('report')
  async report(
    @Res() res: Response,
    @Query('vehicle') vehicleCode?: string,
    @Query('jobCard') jobCardNumber?: string,
    @Query('qr') qr?: string,
    @Query('section') section?: string,
    @Query('imageSize') imageSize?: string,
  ) {
    const privacy = (await this.settings.get<PrivacySettings>('customerPrivacy', {})) ?? {};
    if (!privacy.showPhotos) throw new ForbiddenException('Photos are not shared for this job');

    const job = await this.resolveJob({ vehicle: vehicleCode, jobCard: jobCardNumber, qr });
    if (!job) throw new NotFoundException('No active job found for that ID');

    return this.photos.renderVehiclePhotosPdf(
      job.vehicleId,
      res,
      'Vehicle Inspection Report',
      section,
      imageSize,
    );
  }

  private async resolveJob({ vehicle, jobCard, qr }: LookupQuery) {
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
}

function jobInclude() {
  return {
    vehicle: true,
    status: true,
    customer: { select: { name: true, mobile: true } },
    tasks: { orderBy: { position: 'asc' as const } },
  };
}

function buildTimeline(job: any) {
  const events: { at: Date; label: string }[] = [{ at: job.date, label: 'Vehicle received' }];
  for (const t of job.tasks ?? []) {
    if (t.done && t.completedAt) events.push({ at: t.completedAt, label: t.name });
  }
  if (job.closedAt) events.push({ at: job.closedAt, label: 'Closed' });
  return events.sort((a, b) => +new Date(a.at) - +new Date(b.at));
}
