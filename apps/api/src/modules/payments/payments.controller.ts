import { Body, Controller, Get, Param, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { RoleName } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaymentsService } from './payments.service';

class AllocationDto {
  @IsString() invoiceId!: string;
  @IsNumber() @Min(0.001) amount!: number;
}

class CreatePaymentDto {
  @IsNumber() @Min(0.001) amount!: number;
  @IsString() method!: string;
  @IsOptional() @IsString() reference?: string;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsString() date?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => AllocationDto)
  allocations!: AllocationDto[];
}

class InvoicePaymentDto {
  @IsNumber() @Min(0.001) amount!: number;
  @IsString() method!: string;
  @IsOptional() @IsString() reference?: string;
  @IsOptional() @IsString() notes?: string;
}

@Controller()
export class PaymentsController {
  constructor(private svc: PaymentsService) {}

  /** All payments (Receipts area). */
  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.ACCOUNTANT)
  @Get('payments')
  list(
    @Query('customerId') customerId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.svc.list({ customerId, from, to, page: page ? +page : undefined, pageSize: pageSize ? +pageSize : undefined });
  }

  /** Printable payment receipt PDF. */
  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.ACCOUNTANT)
  @Get('payments/:id/receipt')
  receipt(@Param('id') id: string, @Res() res: Response) {
    return this.svc.renderReceiptPdf(id, res);
  }

  /** Customer-scoped: pay one or more invoices with optional remainder→credit. */
  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.ACCOUNTANT)
  @Post('customers/:customerId/payments')
  createForCustomer(
    @Param('customerId') customerId: string,
    @Body() body: CreatePaymentDto,
  ) {
    return this.svc.create({
      customerId,
      amount: body.amount,
      method: body.method,
      reference: body.reference,
      notes: body.notes,
      date: body.date,
      allocations: body.allocations,
    });
  }

  /** Legacy single-invoice quick-pay endpoint. Delegates to create(). */
  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.ACCOUNTANT)
  @Post('invoices/:invoiceId/payments')
  createForInvoice(
    @Param('invoiceId') invoiceId: string,
    @Body() body: InvoicePaymentDto,
  ) {
    return this.svc.createForInvoice(invoiceId, body);
  }
}
