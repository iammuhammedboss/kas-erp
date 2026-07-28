import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CustomerType, DocType, RoleName } from '@prisma/client';
import { IsEmail, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { Roles, FINANCE_ROLES } from '../../common/decorators/roles.decorator';
import { PrismaService } from '../../prisma/prisma.service';

class InsuranceCompanyDto {
  @IsString() name!: string;
  @IsString() alias!: string;          // used in invoice numbering, e.g. "DHI"
  @IsOptional() @IsString() prefix?: string;       // org prefix, e.g. "KHT"
  @IsOptional() @IsInt() @Min(1) startNumber?: number;
  @IsOptional() @IsInt() @Min(1) padding?: number;
  @IsOptional() @IsString() mobile?: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsString() vatin?: string;
  @IsOptional() @IsString() contactPerson?: string;
  @IsOptional() @IsString() notes?: string;
}

class InsuranceCompanyUpdateDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() alias?: string;
  @IsOptional() @IsString() mobile?: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsString() vatin?: string;
  @IsOptional() @IsString() contactPerson?: string;
  @IsOptional() @IsString() notes?: string;
}

@Controller('insurance')
export class InsuranceController {
  constructor(private prisma: PrismaService) {}

  /** Insurance companies are stored in customers with type=INSURANCE */
  @Roles(...FINANCE_ROLES)
  @Get('companies')
  companies(@Query('q') q?: string) {
    return this.prisma.customer.findMany({
      where: {
        type: CustomerType.INSURANCE,
        ...(q ? { name: { contains: q, mode: 'insensitive' } } : {}),
      },
      orderBy: { name: 'asc' },
    });
  }

  @Roles(...FINANCE_ROLES)
  @Get('companies/:id')
  async company(@Param('id') id: string) {
    const company = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        numberSeries: {
          where: { active: true },
          orderBy: [{ docType: 'asc' }, { financialYear: 'desc' }],
        },
        vehicles: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });
    if (!company || company.type !== CustomerType.INSURANCE) {
      throw new NotFoundException('Insurance company not found');
    }
    return company;
  }

  /**
   * Create an insurance company (Customer with type=INSURANCE) and bootstrap
   * its dedicated invoice number series in the same transaction.
   */
  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.ACCOUNTANT)
  @Post('companies')
  async createCompany(@Body() dto: InsuranceCompanyDto) {
    const alias = sanitiseAlias(dto.alias);
    if (!alias) throw new BadRequestException('alias is required for insurance numbering');

    const prefix = (dto.prefix ?? 'INV').trim().toUpperCase();
    const startNumber = dto.startNumber ?? 10001;
    const padding = dto.padding ?? 5;

    // Reject duplicate alias to keep invoice numbers unambiguous
    const aliasInUse = await this.prisma.customer.findFirst({
      where: { type: CustomerType.INSURANCE, alias },
      select: { id: true },
    });
    if (aliasInUse) throw new BadRequestException(`alias "${alias}" already in use`);

    return this.prisma.$transaction(async (tx) => {
      const code = await nextInsurerCode(tx);
      const company = await tx.customer.create({
        data: {
          code,
          name: dto.name,
          alias,
          type: CustomerType.INSURANCE,
          mobile: dto.mobile,
          email: dto.email,
          address: dto.address,
          vatin: dto.vatin,
          contactPerson: dto.contactPerson,
          notes: dto.notes,
        },
      });
      await tx.documentNumberSeries.create({
        data: {
          docType: DocType.SALES_INVOICE,
          prefix,
          customerId: company.id,
          customerAlias: alias,
          startNumber,
          nextNumber: startNumber,
          padding,
          separator: '-',
          active: true,
        },
      });
      return company;
    });
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.ACCOUNTANT)
  @Put('companies/:id')
  async updateCompany(@Param('id') id: string, @Body() dto: InsuranceCompanyUpdateDto) {
    const existing = await this.prisma.customer.findUnique({ where: { id } });
    if (!existing || existing.type !== CustomerType.INSURANCE) {
      throw new NotFoundException('Insurance company not found');
    }

    const data: Record<string, unknown> = { ...dto };
    if (dto.alias !== undefined) {
      const alias = sanitiseAlias(dto.alias);
      if (!alias) throw new BadRequestException('alias must not be empty');
      if (alias !== existing.alias) {
        const dup = await this.prisma.customer.findFirst({
          where: { type: CustomerType.INSURANCE, alias, NOT: { id } },
          select: { id: true },
        });
        if (dup) throw new BadRequestException(`alias "${alias}" already in use`);
      }
      data.alias = alias;
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.customer.update({ where: { id }, data });
      // Keep all of this insurer's number series in sync with the alias
      if (data.alias && data.alias !== existing.alias) {
        await tx.documentNumberSeries.updateMany({
          where: { customerId: id },
          data: { customerAlias: data.alias as string },
        });
      }
      return updated;
    });
  }

  /** List INSURED customers covered by a given insurance company. */
  @Roles(...FINANCE_ROLES)
  @Get('companies/:id/insured')
  async insured(@Param('id') id: string) {
    const company = await this.prisma.customer.findUnique({ where: { id }, select: { type: true } });
    if (!company || company.type !== CustomerType.INSURANCE) {
      throw new NotFoundException('Insurance company not found');
    }
    return this.prisma.customer.findMany({
      where: { type: CustomerType.INSURED, insuranceCompanyId: id, active: true },
      orderBy: { name: 'asc' },
      select: { id: true, code: true, name: true, mobile: true, vatin: true },
    });
  }

  @Roles(...FINANCE_ROLES)
  @Get('claims')
  claims(@Query('insuranceCompanyId') insuranceCompanyId?: string, @Query('status') status?: string) {
    return this.prisma.insuranceClaim.findMany({
      where: {
        ...(insuranceCompanyId ? { insuranceCompanyId } : {}),
        ...(status ? { approvalStatus: status } : {}),
      },
      include: { insuranceCompany: { select: { id: true, name: true, alias: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Roles(...FINANCE_ROLES)
  @Get('claims/:id')
  claim(@Param('id') id: string) {
    return this.prisma.insuranceClaim.findUnique({
      where: { id },
      include: {
        insuranceCompany: true,
        quotations: true,
        jobCards: true,
        invoices: true,
      },
    });
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR, RoleName.ACCOUNTANT)
  @Post('claims')
  createClaim(@Body() body: any) {
    return this.prisma.insuranceClaim.create({ data: body });
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR, RoleName.ACCOUNTANT)
  @Put('claims/:id')
  updateClaim(@Param('id') id: string, @Body() body: any) {
    return this.prisma.insuranceClaim.update({ where: { id }, data: body });
  }
}

// Strip everything that would break a document number (spaces, separators, lowercase)
function sanitiseAlias(raw: string): string {
  return (raw ?? '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

async function nextInsurerCode(
  tx: { customer: { findFirst: (args: any) => Promise<{ code: string } | null> } },
): Promise<string> {
  const last = await tx.customer.findFirst({
    where: { code: { startsWith: 'INS-' } },
    orderBy: { code: 'desc' },
    select: { code: true },
  });
  const lastNum = last?.code?.match(/(\d+)$/)?.[1];
  const next = (lastNum ? parseInt(lastNum, 10) : 0) + 1;
  return `INS-${String(next).padStart(4, '0')}`;
}
