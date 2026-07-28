import { BadRequestException, Body, Controller, Delete, Get, Param, Post, Query, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { RoleName } from '@prisma/client';
import { Roles, STAFF_ROLES } from '../../common/decorators/roles.decorator';
import { CurrentUser, RequestUser } from '../../common/decorators/current-user.decorator';
import { PhotosService } from './photos.service';

@Controller('photos')
export class PhotosController {
  constructor(private svc: PhotosService) {}

  @Roles(...STAFF_ROLES)
  @Get()
  list(@Query('vehicleId') vehicleId: string, @Query('jobCardId') jobCardId?: string) {
    if (!vehicleId) throw new BadRequestException('vehicleId required');
    return this.svc.list(vehicleId, jobCardId);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR, RoleName.MECHANIC)
  @Post('upload')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 15 * 1024 * 1024 } }))
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: { vehicleId: string; jobCardId?: string; category: string; notes?: string },
    @CurrentUser() user: RequestUser,
  ) {
    if (!file) throw new BadRequestException('file required');
    if (!body.vehicleId || !body.category) throw new BadRequestException('vehicleId and category required');
    return this.svc.save(file, { ...body, uploadedById: user.id });
  }

  @Roles(...STAFF_ROLES)
  @Get(':id/file')
  async file(
    @Param('id') id: string,
    @Res() res: Response,
    @Query('variant') variant?: string,
  ) {
    const { buffer, contentType } = await this.svc.readFileForStaff(
      id,
      variant === 'preview' ? 'preview' : 'file',
    );
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.end(buffer);
  }

  @Roles(...STAFF_ROLES)
  @Get('vehicle/:vehicleId/pdf')
  vehiclePhotosPdf(
    @Param('vehicleId') vehicleId: string,
    @Res() res: Response,
    @Query('title') title?: string,
    @Query('section') section?: string,
    @Query('imageSize') imageSize?: string,
  ) {
    return this.svc.renderVehiclePhotosPdf(vehicleId, res, title, section, imageSize);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR)
  @Delete(':id')
  remove(@Param('id') id: string) { return this.svc.remove(id); }
}
