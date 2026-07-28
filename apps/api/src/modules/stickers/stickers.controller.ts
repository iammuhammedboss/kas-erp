import { Controller, Get, NotFoundException, Param, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import * as QRCode from 'qrcode';
import bwipjs from 'bwip-js';
import PDFDocument from 'pdfkit';
import { RoleName } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';

@Controller('stickers')
export class StickersController {
  constructor(private prisma: PrismaService, private settings: SettingsService) {}

  /** QR PNG only — internal staff endpoint, requires auth. */
  @Roles(
    RoleName.ADMIN,
    RoleName.MANAGER,
    RoleName.SERVICE_ADVISOR,
    RoleName.MECHANIC,
    RoleName.STOREKEEPER,
  )
  @Get('job-card/:id/png')
  async png(@Param('id') id: string, @Res() res: Response) {
    const jc = await this.prisma.jobCard.findUnique({
      where: { id },
      include: { customer: true, vehicle: true },
    });
    if (!jc) throw new NotFoundException();
    const trackUrl = `${process.env.PUBLIC_TRACKING_URL ?? 'http://localhost:3000/track'}?qr=${encodeURIComponent(jc.qrPayload ?? jc.number)}`;
    const qr = await QRCode.toBuffer(trackUrl, { width: 240, margin: 1 });
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(qr);
  }

  @Roles(
    RoleName.ADMIN,
    RoleName.MANAGER,
    RoleName.SERVICE_ADVISOR,
    RoleName.MECHANIC,
    RoleName.STOREKEEPER,
  )
  @Get('job-card/:id/pdf')
  async pdf(@Param('id') id: string, @Res() res: Response, @Query('size') size?: string) {
    const jc = await this.prisma.jobCard.findUnique({
      where: { id },
      include: { customer: true, vehicle: true, assignments: { include: { user: true }, take: 1 } },
    });
    if (!jc) throw new NotFoundException();
    const company = (await this.settings.get<any>('company', {})) ?? {};

    const [w, h] = size === 'small' ? [50 * 2.835, 30 * 2.835] : [80 * 2.835, 50 * 2.835]; // mm → pt
    const trackUrl = `${process.env.PUBLIC_TRACKING_URL ?? 'http://localhost:3000/track'}?qr=${encodeURIComponent(jc.qrPayload ?? jc.number)}`;
    const qrPng = await QRCode.toBuffer(trackUrl, { width: 200, margin: 1 });
    const barcodePng = await bwipjs.toBuffer({
      bcid: 'code128', text: jc.number, scale: 2, height: 10, includetext: false,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${jc.number}-sticker.pdf"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const doc = new PDFDocument({ size: [w, h], margin: 6 });
    doc.pipe(res);

    doc.fontSize(8).font('Helvetica-Bold').text(company.name ?? 'Garage', { align: 'left' });
    doc.fontSize(7).font('Helvetica').text(jc.number, { align: 'left' });
    doc.text(`Plate: ${jc.vehicle.plateNumber}`);
    doc.text(`${jc.vehicle.make} ${jc.vehicle.model}`);
    doc.text(`Cust: ${jc.customer.name}`);
    if (jc.customer.mobile) doc.text(`Mob: ${jc.customer.mobile}`);
    doc.text(`Recv: ${new Date(jc.date).toLocaleDateString('en-OM')}`);
    doc.image(qrPng, w - 70, 6, { width: 60, height: 60 });
    doc.image(barcodePng, 6, h - 28, { width: w - 12, height: 22 });

    doc.end();

    // Mark sticker printed (best effort)
    this.prisma.jobCard.update({ where: { id }, data: { stickerPrintedAt: new Date() } }).catch(() => {});
  }
}
