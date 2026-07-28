import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import {
  IsBoolean, IsEnum, IsNumber, IsOptional, IsString, Min,
} from 'class-validator';
import { RoleName, LineItemType } from '@prisma/client';
import { Roles, STAFF_ROLES } from '../../common/decorators/roles.decorator';
import { InventoryService } from './inventory.service';

class ItemDto {
  @IsString() name!: string;
  @IsOptional() @IsString() code?: string;
  @IsOptional() @IsString() alias?: string;
  @IsOptional() @IsString() categoryId?: string;
  @IsOptional() @IsString() unit?: string;
  @IsOptional() @IsEnum(LineItemType) type?: LineItemType;
  @IsOptional() @IsNumber() @Min(0) purchaseRate?: number;
  @IsOptional() @IsNumber() @Min(0) sellingRate?: number;
  @IsOptional() @IsNumber() @Min(0) vatPercent?: number;
  @IsOptional() @IsNumber() @Min(0) openingStock?: number;
  @IsOptional() @IsNumber() @Min(0) minStock?: number;
  @IsOptional() @IsString() barcode?: string;
  @IsOptional() @IsString() supplierId?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}

class ItemUpdateDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() code?: string;
  @IsOptional() @IsString() alias?: string;
  @IsOptional() @IsString() categoryId?: string;
  @IsOptional() @IsString() unit?: string;
  @IsOptional() @IsEnum(LineItemType) type?: LineItemType;
  @IsOptional() @IsNumber() @Min(0) purchaseRate?: number;
  @IsOptional() @IsNumber() @Min(0) sellingRate?: number;
  @IsOptional() @IsNumber() @Min(0) vatPercent?: number;
  @IsOptional() @IsNumber() @Min(0) openingStock?: number;
  @IsOptional() @IsNumber() @Min(0) minStock?: number;
  @IsOptional() @IsString() barcode?: string;
  @IsOptional() @IsString() supplierId?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}

class AdjustDto {
  @IsNumber() delta!: number;
  @IsOptional() @IsString() notes?: string;
}

class CategoryDto {
  @IsString() name!: string;
}

@Controller('inventory')
export class InventoryController {
  constructor(private svc: InventoryService) {}

  @Roles(...STAFF_ROLES)
  @Get('items')
  list(
    @Query('q') q?: string,
    @Query('categoryId') categoryId?: string,
    @Query('lowStock') lowStock?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.svc.listItems({
      q, categoryId,
      lowStock: lowStock === 'true',
      page: page ? +page : undefined,
      pageSize: pageSize ? +pageSize : undefined,
    });
  }

  @Roles(...STAFF_ROLES)
  @Get('items/by-barcode/:code')
  byBarcode(@Param('code') code: string) { return this.svc.lookupByBarcode(code); }

  @Roles(...STAFF_ROLES)
  @Get('items/:id')
  one(@Param('id') id: string) { return this.svc.getOne(id); }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.STOREKEEPER)
  @Post('items')
  create(@Body() body: ItemDto) { return this.svc.create(body); }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.STOREKEEPER)
  @Put('items/:id')
  update(@Param('id') id: string, @Body() body: ItemUpdateDto) { return this.svc.update(id, body); }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.STOREKEEPER)
  @Post('items/:id/adjust')
  adjust(@Param('id') id: string, @Body() body: AdjustDto) {
    return this.svc.adjust(id, body.delta, body.notes);
  }

  @Roles(...STAFF_ROLES)
  @Get('categories')
  listCategories() { return this.svc.listCategories(); }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.STOREKEEPER)
  @Post('categories')
  addCategory(@Body() body: CategoryDto) { return this.svc.createCategory(body.name); }
}
