import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { DocType, RoleName } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { PrismaService } from '../../prisma/prisma.service';

@Controller('numbering-series')
export class NumberingController {
  constructor(private prisma: PrismaService) {}

  @Roles(RoleName.ADMIN)
  @Get()
  list(@Query('docType') docType?: DocType) {
    return this.prisma.documentNumberSeries.findMany({
      where: docType ? { docType } : undefined,
      include: { customer: { select: { id: true, name: true, alias: true } } },
      orderBy: [{ docType: 'asc' }, { financialYear: 'desc' }],
    });
  }

  @Roles(RoleName.ADMIN)
  @Post()
  create(@Body() body: any) {
    return this.prisma.documentNumberSeries.create({ data: body });
  }

  @Roles(RoleName.ADMIN)
  @Put(':id')
  update(@Param('id') id: string, @Body() body: any) {
    return this.prisma.documentNumberSeries.update({ where: { id }, data: body });
  }

  @Roles(RoleName.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.prisma.documentNumberSeries.update({
      where: { id }, data: { active: false },
    });
  }
}
