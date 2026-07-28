import { Module } from '@nestjs/common';
import { CustomerCreditsService } from './customer-credits.service';
import { CustomerCreditsController } from './customer-credits.controller';

@Module({
  providers: [CustomerCreditsService],
  controllers: [CustomerCreditsController],
  exports: [CustomerCreditsService],
})
export class CustomerCreditsModule {}
