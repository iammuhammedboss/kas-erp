import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { IsInt, IsOptional, IsString } from 'class-validator';
import { RoleName } from '@prisma/client';
import { Roles, STAFF_ROLES } from '../../common/decorators/roles.decorator';
import { VehiclesService } from './vehicles.service';

class VehicleDto {
  @IsString() customerId!: string;
  @IsString() plateNumber!: string;
  @IsString() make!: string;
  @IsString() model!: string;
  @IsOptional() @IsInt() year?: number;
  @IsOptional() @IsString() color?: string;
  @IsOptional() @IsString() chassisNumber?: string;
  @IsOptional() @IsString() engineNumber?: string;
  @IsOptional() @IsInt() odometer?: number;
  @IsOptional() @IsString() fuelLevel?: string;
  @IsOptional() @IsString() notes?: string;
  // Real owner of the vehicle when customer is an insurance company.
  @IsOptional() @IsString() ownerName?: string;
  @IsOptional() @IsString() ownerMobile?: string;
}

@Controller('vehicles')
export class VehiclesController {
  constructor(private svc: VehiclesService) {}

  @Roles(...STAFF_ROLES)
  @Get()
  list(
    @Query('q') q?: string,
    @Query('customerId') customerId?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.svc.list({ q, customerId, page: page ? +page : undefined, pageSize: pageSize ? +pageSize : undefined });
  }

  @Roles(...STAFF_ROLES)
  @Get('by-code/:code')
  byCode(@Param('code') code: string) { return this.svc.findByCode(code); }

  @Roles(...STAFF_ROLES)
  @Get(':id')
  one(@Param('id') id: string) { return this.svc.findOne(id); }

  @Roles(...STAFF_ROLES)
  @Get(':id/history')
  history(@Param('id') id: string) { return this.svc.history(id); }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR)
  @Post()
  create(@Body() dto: VehicleDto) { return this.svc.create(dto); }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR)
  @Put(':id')
  update(@Param('id') id: string, @Body() dto: Partial<VehicleDto>) {
    return this.svc.update(id, dto);
  }
}
