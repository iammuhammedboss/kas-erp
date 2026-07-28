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
import { QuotationStatus, RoleName } from '@prisma/client';
import { Roles, FINANCE_ROLES } from '../../common/decorators/roles.decorator';
import { LineItemDto } from '../../common/dtos/line-item.dto';
import { InsuranceInputDto } from '../../common/dtos/insurance-input.dto';
import { QuotationsService } from './quotations.service';
import { renderQuotationPdf } from './quotation.pdf';
import { SettingsService } from '../settings/settings.service';

class CreateQuotationDto {
  @IsString() customerId!: string;
  @IsOptional() @IsString() vehicleId?: string;
  @IsOptional() @IsString() insuranceClaimId?: string;
  @IsOptional() @ValidateNested() @Type(() => InsuranceInputDto) insurance?: InsuranceInputDto;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsString() termsConditions?: string;
  @IsOptional() @IsNumber() @Min(0) discount?: number;
  @IsOptional() @IsNumber() roundOff?: number;
  // Vehicle received date is mandatory — the vehicle is received and inspected
  // before a quotation is raised.
  @IsDateString() vehicleReceivedAt!: string;
  @IsOptional() @IsEnum(QuotationStatus) status?: QuotationStatus;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => LineItemDto)
  items!: LineItemDto[];
}

class UpdateQuotationDto {
  @IsOptional() @IsString() customerId?: string;
  @IsOptional() @IsString() vehicleId?: string;
  @IsOptional() @IsString() insuranceClaimId?: string;
  @IsOptional() @ValidateNested() @Type(() => InsuranceInputDto) insurance?: InsuranceInputDto;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsString() termsConditions?: string;
  @IsOptional() @IsNumber() @Min(0) discount?: number;
  @IsOptional() @IsNumber() roundOff?: number;
  @IsOptional() @IsDateString() vehicleReceivedAt?: string;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => LineItemDto)
  items?: LineItemDto[];
}

class StatusDto {
  @IsEnum(QuotationStatus) status!: QuotationStatus;
}

@Controller('quotations')
export class QuotationsController {
  constructor(
    private svc: QuotationsService,
    private settings: SettingsService,
  ) {}

  @Roles(...FINANCE_ROLES)
  @Get()
  list(
    @Query('q') q?: string,
    @Query('customerId') customerId?: string,
    @Query('status') status?: QuotationStatus,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.svc.list({
      q,
      customerId,
      status,
      page: page ? +page : undefined,
      pageSize: pageSize ? +pageSize : undefined,
      from,
      to,
    });
  }

  @Roles(...FINANCE_ROLES)
  @Get(':id')
  one(@Param('id') id: string) {
    return this.svc.findOne(id);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR)
  @Post()
  create(@Body() body: CreateQuotationDto) {
    return this.svc.create(body as any);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR)
  @Put(':id')
  update(@Param('id') id: string, @Body() body: UpdateQuotationDto) {
    return this.svc.update(id, body);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR)
  @Post(':id/status')
  status(@Param('id') id: string, @Body() body: StatusDto) {
    return this.svc.setStatus(id, body.status);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR)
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

  @Roles(
    RoleName.ADMIN,
    RoleName.MANAGER,
    RoleName.ACCOUNTANT,
    RoleName.SERVICE_ADVISOR,
    RoleName.MECHANIC,
  )
  @Get(':id/pdf')
  async pdf(@Param('id') id: string, @Res() res: Response) {
    const q = await this.svc.findOne(id);
    const company = await this.settings.get<any>('company', {});
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${q.number}.pdf"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    await renderQuotationPdf(res, q as any, company ?? {});
  }
}
