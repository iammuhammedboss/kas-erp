import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { RoleName } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { PurchaseService } from './purchase.service';

@Controller('purchase-bills')
export class PurchaseController {
  constructor(private svc: PurchaseService) {}

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.STOREKEEPER, RoleName.ACCOUNTANT)
  @Get()
  list(@Query('q') q?: string, @Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    return this.svc.list({ q, page: page ? Number(page) : undefined, pageSize: pageSize ? Number(pageSize) : undefined });
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.STOREKEEPER, RoleName.ACCOUNTANT)
  @Get(':id')
  one(@Param('id') id: string) { return this.svc.findOne(id); }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.STOREKEEPER, RoleName.ACCOUNTANT)
  @Post()
  create(@Body() body: any) { return this.svc.create(body); }
}
