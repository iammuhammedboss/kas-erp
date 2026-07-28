import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { RoleName, VoucherType } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { NumberingService } from '../numbering/numbering.service';
import { DocType } from '@prisma/client';

/**
 * Accounting endpoints — sales auto-posting is wired in InvoicesService.
 * This controller exposes chart of accounts, manual vouchers, ledgers, and basic reports.
 */
@Controller('accounting')
export class AccountingController {
  constructor(private prisma: PrismaService, private numbering: NumberingService) {}

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.ACCOUNTANT)
  @Get('accounts')
  accounts() {
    return this.prisma.account.findMany({ where: { active: true }, orderBy: { code: 'asc' } });
  }

  @Roles(RoleName.ADMIN, RoleName.ACCOUNTANT)
  @Post('accounts')
  createAccount(@Body() body: any) { return this.prisma.account.create({ data: body }); }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.ACCOUNTANT)
  @Get('vouchers')
  vouchers(@Query('type') type?: VoucherType) {
    return this.prisma.voucher.findMany({
      where: type ? { type } : undefined,
      include: { entries: { include: { account: true } } },
      orderBy: { date: 'desc' }, take: 100,
    });
  }

  @Roles(RoleName.ADMIN, RoleName.ACCOUNTANT)
  @Post('vouchers')
  async createVoucher(@Body() body: {
    type: VoucherType;
    narration?: string;
    date?: string;
    entries: { accountId: string; debit?: number; credit?: number; customerId?: string; narration?: string }[];
  }) {
    const docType = voucherDocType(body.type);
    const number = await this.numbering.allocate({ docType });
    return this.prisma.voucher.create({
      data: {
        number,
        type: body.type,
        date: body.date ? new Date(body.date) : new Date(),
        narration: body.narration,
        postedAt: new Date(),
        entries: { create: body.entries },
      },
      include: { entries: true },
    });
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.ACCOUNTANT)
  @Get('ledger/:accountId')
  async ledger(
    @Param('accountId') id: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const fromDate = from ? new Date(from) : undefined;
    const toDate = to ? new Date(to) : undefined;
    const pageNum = page ? Number(page) : 1;
    const size = Math.min(pageSize ? Number(pageSize) : 100, 500);

    const [openingAgg, items, total] = await Promise.all([
      fromDate
        ? this.prisma.ledgerEntry.aggregate({
            where: { accountId: id, date: { lt: fromDate } },
            _sum: { debit: true, credit: true },
          })
        : Promise.resolve(null),
      this.prisma.ledgerEntry.findMany({
        where: { accountId: id, date: { gte: fromDate, lte: toDate } },
        include: { voucher: true, customer: true },
        orderBy: { date: 'asc' },
        skip: (pageNum - 1) * size,
        take: size,
      }),
      this.prisma.ledgerEntry.count({ where: { accountId: id, date: { gte: fromDate, lte: toDate } } }),
    ]);

    const openingBalance = openingAgg
      ? Number(openingAgg._sum.debit ?? 0) - Number(openingAgg._sum.credit ?? 0)
      : 0;

    return { openingBalance, items, total, page: pageNum, pageSize: size };
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.ACCOUNTANT)
  @Get('vat-report')
  async vatReport(@Query('from') from?: string, @Query('to') to?: string) {
    const fromDate = from ? new Date(from) : new Date(Date.UTC(new Date().getFullYear(), 0, 1));
    const toDate = to ? new Date(to) : new Date();
    const invoices = await this.prisma.invoice.findMany({
      where: {
        date: { gte: fromDate, lte: toDate },
        type: { in: ['TAX_INVOICE', 'INSURANCE_INVOICE', 'SALES_INVOICE', 'WALK_IN_INVOICE', 'SALVAGE_INVOICE'] },
      },
      select: { number: true, date: true, subTotal: true, vatTotal: true, grandTotal: true },
    });
    const totalSub = invoices.reduce((a, i) => a + Number(i.subTotal), 0);
    const totalVat = invoices.reduce((a, i) => a + Number(i.vatTotal), 0);
    return { from: fromDate, to: toDate, totalSub, totalVat, count: invoices.length, invoices };
  }
}

function voucherDocType(t: VoucherType): DocType {
  switch (t) {
    case 'RECEIPT': return DocType.RECEIPT_VOUCHER;
    case 'PAYMENT': return DocType.PAYMENT_VOUCHER;
    case 'SALARY': return DocType.SALARY_VOUCHER;
    case 'PURCHASE': return DocType.PURCHASE_BILL;
    default: return DocType.JOURNAL_VOUCHER;
  }
}
