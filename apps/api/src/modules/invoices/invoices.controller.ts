import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { InvoiceType, RoleName } from '@prisma/client';
import { Roles, FINANCE_ROLES } from '../../common/decorators/roles.decorator';
import { LineItemDto } from '../../common/dtos/line-item.dto';
import { InsuranceInputDto } from '../../common/dtos/insurance-input.dto';
import { InvoicesService } from './invoices.service';
import { renderInvoicePdf } from './invoice.pdf';
import { PrismaService } from '../../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';

class CreateInvoiceDto {
  @IsEnum(InvoiceType) type!: InvoiceType;
  @IsString() customerId!: string;
  @IsOptional() @IsString() vehicleId?: string;
  @IsOptional() @IsString() jobCardId?: string;
  @IsOptional() @IsString() insuranceClaimId?: string;
  @IsOptional() @ValidateNested() @Type(() => InsuranceInputDto) insurance?: InsuranceInputDto;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsString() terms?: string;
  @IsOptional() @IsNumber() @Min(0) discount?: number;
  @IsOptional() @IsNumber() roundOff?: number;
  // Vehicle received date is mandatory — the vehicle is received and inspected
  // before being invoiced.
  @IsDateString() vehicleReceivedAt!: string;
  @IsOptional() @IsDateString() vehicleDeliveredAt?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => LineItemDto)
  items!: LineItemDto[];
}

class UpdateInvoiceDto {
  @IsOptional() @IsString() customerId?: string;
  @IsOptional() @IsString() vehicleId?: string;
  @IsOptional() @IsString() insuranceClaimId?: string;
  @IsOptional() @ValidateNested() @Type(() => InsuranceInputDto) insurance?: InsuranceInputDto;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsString() terms?: string;
  @IsOptional() @IsNumber() @Min(0) discount?: number;
  @IsOptional() @IsNumber() roundOff?: number;
  @IsOptional() @IsDateString() vehicleReceivedAt?: string;
  @IsOptional() @IsDateString() vehicleDeliveredAt?: string;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => LineItemDto)
  items?: LineItemDto[];
}

class FromJobCardDto {
  @IsOptional() @IsEnum(InvoiceType) type?: InvoiceType;
}

@Controller('invoices')
export class InvoicesController {
  constructor(
    private svc: InvoicesService,
    private prisma: PrismaService,
    private settings: SettingsService,
  ) {}

  @Roles(...FINANCE_ROLES)
  @Get()
  list(
    @Query('q') q?: string,
    @Query('type') type?: InvoiceType,
    @Query('customerId') customerId?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.svc.list({
      q,
      type,
      customerId,
      status,
      page: page ? +page : undefined,
      pageSize: pageSize ? +pageSize : undefined,
    });
  }

  @Roles(...FINANCE_ROLES)
  @Get(':id')
  one(@Param('id') id: string) {
    return this.svc.findOne(id);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.ACCOUNTANT, RoleName.SERVICE_ADVISOR)
  @Post()
  create(@Body() body: CreateInvoiceDto) {
    return this.svc.create(body as any);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.ACCOUNTANT, RoleName.SERVICE_ADVISOR)
  @Put(':id')
  update(@Param('id') id: string, @Body() body: UpdateInvoiceDto) {
    return this.svc.update(id, body);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.ACCOUNTANT, RoleName.SERVICE_ADVISOR)
  @Post(':id/duplicate')
  dup(@Param('id') id: string) {
    return this.svc.duplicate(id);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER)
  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id') id: string) {
    await this.svc.delete(id);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.ACCOUNTANT, RoleName.SERVICE_ADVISOR)
  @Post('from-job-card/:jobCardId')
  fromJob(@Param('jobCardId') id: string, @Body() body: FromJobCardDto) {
    return this.svc.fromJobCard(id, body?.type);
  }

  @Roles(
    RoleName.ADMIN,
    RoleName.MANAGER,
    RoleName.ACCOUNTANT,
    RoleName.SERVICE_ADVISOR,
    RoleName.MECHANIC,
  )
  @Get(':id/pdf')
  async pdf(@Param('id') id: string, @Res() res: Response) {
    const inv = await this.svc.findOne(id);
    const company = await this.settings.get<any>('company', {});
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${inv.number}.pdf"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    await renderInvoicePdf(res, inv as any, company ?? {});
  }
}
