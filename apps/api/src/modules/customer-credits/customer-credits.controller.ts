import {
  Body,
  Controller,
  Get,
  Param,
  Post,
} from '@nestjs/common';
import { IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { RoleName } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { CustomerCreditsService } from './customer-credits.service';

class ApplyCreditDto {
  @IsString() invoiceId!: string;
  @IsNumber() @Min(0.001) amount!: number;
}

class RefundCreditDto {
  @IsOptional() @IsString() method?: string; // CASH | BANK | CARD | TRANSFER
}

@Controller('customers/:customerId/credits')
export class CustomerCreditsController {
  constructor(private svc: CustomerCreditsService) {}

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.ACCOUNTANT)
  @Get()
  list(@Param('customerId') customerId: string) {
    return this.svc.list(customerId);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.ACCOUNTANT)
  @Post(':creditId/apply')
  apply(
    @Param('customerId') _customerId: string,
    @Param('creditId') creditId: string,
    @Body() body: ApplyCreditDto,
  ) {
    return this.svc.apply({
      creditId,
      invoiceId: body.invoiceId,
      amount: body.amount,
    });
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.ACCOUNTANT)
  @Post(':creditId/refund')
  refund(
    @Param('customerId') _customerId: string,
    @Param('creditId') creditId: string,
    @Body() body: RefundCreditDto,
  ) {
    return this.svc.refund({ creditId, method: body.method });
  }
}
