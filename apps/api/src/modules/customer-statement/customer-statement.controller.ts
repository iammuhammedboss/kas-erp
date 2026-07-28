import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Roles, FINANCE_ROLES } from '../../common/decorators/roles.decorator';
import { CustomerStatementService } from './customer-statement.service';
import { SettingsService } from '../settings/settings.service';
import { renderStatementPdf } from './statement.pdf';

@Controller('customers/:customerId')
export class CustomerStatementController {
  constructor(
    private svc: CustomerStatementService,
    private settings: SettingsService,
  ) {}

  @Roles(...FINANCE_ROLES)
  @Get('statement')
  async statement(
    @Param('customerId') customerId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.svc.getStatement({ customerId, from, to });
  }

  @Roles(...FINANCE_ROLES)
  @Get('statement.pdf')
  async statementPdf(
    @Param('customerId') customerId: string,
    @Query('from') from: string | undefined,
    @Query('to') to: string | undefined,
    @Res() res: Response,
  ) {
    const statement = await this.svc.getStatement({ customerId, from, to });
    const company = await this.settings.get<any>('company', {});
    const filename = `statement-${statement.customer.code}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    await renderStatementPdf(res, statement, company ?? {});
  }
}
