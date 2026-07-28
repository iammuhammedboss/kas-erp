import { BadRequestException, Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { CustomerType, RoleName } from '@prisma/client';
import { IsEmail, IsEnum, IsOptional, IsString } from 'class-validator';
import { Roles, FINANCE_ROLES } from '../../common/decorators/roles.decorator';
import { CustomersService } from './customers.service';

class CustomerDto {
  @IsString() name!: string;
  @IsEnum(CustomerType) type!: CustomerType;
  @IsOptional() @IsString() mobile?: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsString() vatin?: string;
  @IsOptional() @IsString() alias?: string;
  @IsOptional() @IsString() contactPerson?: string;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsString() insuranceCompanyId?: string;
}

@Controller('customers')
export class CustomersController {
  constructor(private svc: CustomersService) {}

  @Roles(...FINANCE_ROLES)
  @Get()
  list(
    @Query('q') q?: string,
    @Query('type') type?: CustomerType,
    @Query('insuranceCompanyId') insuranceCompanyId?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.svc.list({
      q,
      type,
      insuranceCompanyId,
      page: page ? +page : undefined,
      pageSize: pageSize ? +pageSize : undefined,
    });
  }

  @Roles(...FINANCE_ROLES)
  @Get('duplicates')
  dup(@Query('mobile') mobile?: string, @Query('vatin') vatin?: string, @Query('name') name?: string) {
    return this.svc.findDuplicates({ mobile, vatin, name });
  }

  @Roles(...FINANCE_ROLES)
  @Get(':id')
  one(@Param('id') id: string) { return this.svc.findOne(id); }

  @Roles(...FINANCE_ROLES)
  @Get(':id/ledger')
  ledger(
    @Param('id') id: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.svc.ledger(id, page ? Number(page) : undefined, pageSize ? Number(pageSize) : undefined);
  }

  @Roles(...FINANCE_ROLES)
  @Get(':id/outstanding')
  outstanding(@Param('id') id: string) {
    return this.svc.outstanding(id).then((balance) => ({ balance }));
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR, RoleName.ACCOUNTANT)
  @Post()
  async create(@Body() dto: CustomerDto) {
    await this.validateInsurerLink(dto.type, dto.insuranceCompanyId);
    return this.svc.create(dto);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR, RoleName.ACCOUNTANT)
  @Put(':id')
  async update(@Param('id') id: string, @Body() dto: Partial<CustomerDto>) {
    if (dto.insuranceCompanyId !== undefined || dto.type !== undefined) {
      const existing = dto.type ? undefined : await this.svc.findOne(id);
      await this.validateInsurerLink(dto.type ?? existing!.type, dto.insuranceCompanyId);
    }
    return this.svc.update(id, dto);
  }

  private async validateInsurerLink(type: CustomerType, insurerId?: string | null) {
    if (!insurerId) return;
    if (type !== CustomerType.INSURED) {
      throw new BadRequestException('insuranceCompanyId is only valid for INSURED customers');
    }
    const insurer = await this.svc.findOneRaw(insurerId).catch(() => null);
    if (!insurer || insurer.type !== CustomerType.INSURANCE) {
      throw new BadRequestException('insuranceCompanyId must reference a Customer with type=INSURANCE');
    }
  }

  @Roles(RoleName.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string) { return this.svc.remove(id); }
}
