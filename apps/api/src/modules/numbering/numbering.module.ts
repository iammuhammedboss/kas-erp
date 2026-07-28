import { Global, Module } from '@nestjs/common';
import { NumberingService } from './numbering.service';
import { NumberingController } from './numbering.controller';

@Global()
@Module({
  providers: [NumberingService],
  controllers: [NumberingController],
  exports: [NumberingService],
})
export class NumberingModule {}
