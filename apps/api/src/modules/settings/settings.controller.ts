import {
  Body, Controller, Delete, Get, Param, Post, Put, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Roles, STAFF_ROLES } from '../../common/decorators/roles.decorator';
import { RoleName } from '@prisma/client';
import { SettingsService } from './settings.service';

@Controller('settings')
export class SettingsController {
  constructor(private settings: SettingsService) {}

  @Roles(...STAFF_ROLES)
  @Get()
  list() { return this.settings.getAll(); }

  // Company logo upload/clear. Declared before ":key" so the static path wins.
  @Roles(RoleName.ADMIN)
  @Post('company/logo')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }))
  uploadLogo(@UploadedFile() file: Express.Multer.File) {
    return this.settings.uploadLogo(file);
  }

  @Roles(RoleName.ADMIN)
  @Delete('company/logo')
  clearLogo() { return this.settings.clearLogo(); }

  @Roles(...STAFF_ROLES)
  @Get(':key')
  one(@Param('key') key: string) { return this.settings.get(key); }

  @Roles(RoleName.ADMIN)
  @Put(':key')
  set(@Param('key') key: string, @Body() body: { value: any }) {
    return this.settings.set(key, body.value);
  }
}
