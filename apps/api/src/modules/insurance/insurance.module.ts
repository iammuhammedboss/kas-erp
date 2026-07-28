import { Module } from '@nestjs/common';
import { InsuranceController } from './insurance.controller';
import { InsuranceClaimService } from './insurance-claim.service';

@Module({
  controllers: [InsuranceController],
  providers: [InsuranceClaimService],
  exports: [InsuranceClaimService],
})
export class InsuranceModule {}
