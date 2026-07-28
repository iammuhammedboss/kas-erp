import { Module } from '@nestjs/common';
import { InvoicesService } from './invoices.service';
import { InvoicesController } from './invoices.controller';
import { InsuranceModule } from '../insurance/insurance.module';
import { CustomerCreditsModule } from '../customer-credits/customer-credits.module';
import { PaymentsModule } from '../payments/payments.module';

@Module({
  imports: [InsuranceModule, CustomerCreditsModule, PaymentsModule],
  providers: [InvoicesService],
  controllers: [InvoicesController],
  exports: [InvoicesService],
})
export class InvoicesModule {}
