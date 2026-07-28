import { Module } from '@nestjs/common';
import { JobCardsService } from './job-cards.service';
import { JobCardsController } from './job-cards.controller';
import { InsuranceModule } from '../insurance/insurance.module';

@Module({
  imports: [InsuranceModule],
  providers: [JobCardsService],
  controllers: [JobCardsController],
  exports: [JobCardsService],
})
export class JobCardsModule {}
