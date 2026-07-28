import { Module } from '@nestjs/common';
import { CustomerStatementService } from './customer-statement.service';
import { CustomerStatementController } from './customer-statement.controller';

@Module({
  providers: [CustomerStatementService],
  controllers: [CustomerStatementController],
  exports: [CustomerStatementService],
})
export class CustomerStatementModule {}
