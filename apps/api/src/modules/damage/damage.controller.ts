import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { RoleName } from '@prisma/client';
import { Roles, STAFF_ROLES } from '../../common/decorators/roles.decorator';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Damage report endpoints. AI detection is intentionally pluggable: when AI
 * suggests marks, save them with `aiConfidence` and `acceptedByStaff=false`.
 * Staff edits are saved as new marks or via PUT /marks/:id.
 */
@Controller('damage')
export class DamageController {
  constructor(private prisma: PrismaService) {}

  @Roles(...STAFF_ROLES)
  @Get('categories')
  categories() {
    return this.prisma.damageCategory.findMany({ where: { active: true }, orderBy: { position: 'asc' } });
  }

  @Roles(RoleName.ADMIN)
  @Post('categories')
  createCategory(@Body() body: { name: string; position?: number }) {
    return this.prisma.damageCategory.create({ data: body });
  }

  @Roles(...STAFF_ROLES)
  @Get('reports')
  list() {
    return this.prisma.damageReport.findMany({
      include: { vehicle: { select: { plateNumber: true, make: true } }, marks: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  @Roles(...STAFF_ROLES)
  @Get('reports/:id')
  one(@Param('id') id: string) {
    return this.prisma.damageReport.findUnique({
      where: { id }, include: { vehicle: true, marks: { include: { category: true } } },
    });
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR)
  @Post('reports')
  createReport(@Body() body: any) {
    const { marks = [], ...rest } = body;
    return this.prisma.damageReport.create({
      data: {
        ...rest,
        marks: { create: marks.map((m: any) => ({ ...m, acceptedByStaff: m.acceptedByStaff ?? true })) },
      },
      include: { marks: true },
    });
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR)
  @Post('reports/:id/marks')
  addMark(@Param('id') id: string, @Body() body: any) {
    return this.prisma.damageMark.create({
      data: { damageReportId: id, ...body, acceptedByStaff: body.acceptedByStaff ?? true },
    });
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR)
  @Put('marks/:markId')
  updateMark(@Param('markId') id: string, @Body() body: any) {
    return this.prisma.damageMark.update({ where: { id }, data: body });
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR)
  @Delete('marks/:markId')
  deleteMark(@Param('markId') id: string) {
    return this.prisma.damageMark.delete({ where: { id } });
  }
}
