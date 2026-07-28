/* eslint-disable no-console */
import { PrismaClient, RoleName, DocType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DEFAULT_DEPARTMENTS = ['Denting', 'Painting', 'Mechanical', 'Electrical', 'AC', 'Polishing'];
const DEFAULT_PRIORITIES = ['Normal', 'Urgent', 'Insurance', 'Warranty', 'Rework'];
const DEFAULT_JOB_STATUSES = [
  ['Vehicle received', '#9ca3af', false],
  ['Inspection pending', '#fbbf24', false],
  ['Quotation prepared', '#fb923c', false],
  ['Waiting for approval', '#f59e0b', false],
  ['Approved', '#84cc16', false],
  ['Work in progress', '#3b82f6', false],
  ['Parts pending', '#ef4444', false],
  ['Denting', '#6366f1', false],
  ['Painting', '#a855f7', false],
  ['Mechanical work', '#0ea5e9', false],
  ['Electrical work', '#14b8a6', false],
  ['Quality check', '#22d3ee', false],
  ['Ready for delivery', '#22c55e', false],
  ['Delivered', '#10b981', true],
  ['Cancelled', '#71717a', true],
] as const;
const DEFAULT_DAMAGE_CATEGORIES = [
  'Dent', 'Scratch', 'Broken', 'Paint damage', 'Rust',
  'Missing part', 'Replace required', 'Repair required',
];
const DEFAULT_ITEM_CATEGORIES = ['Spare parts', 'Labour', 'Paint materials', 'Consumables', 'Services'];

async function main() {
  console.log('▶ Seeding settings...');
  await prisma.setting.upsert({
    where: { key: 'company' }, create: { key: 'company', value: {
      name: 'Garage ERP', vatin: '', address: 'Muscat, Oman', phone: '', email: '',
    } }, update: {},
  });
  await prisma.setting.upsert({ where: { key: 'vatPercent' }, create: { key: 'vatPercent', value: 5 }, update: {} });
  await prisma.setting.upsert({ where: { key: 'currency' }, create: { key: 'currency', value: 'OMR' }, update: {} });
  await prisma.setting.upsert({ where: { key: 'roundOffEnabled' }, create: { key: 'roundOffEnabled', value: true }, update: {} });
  await prisma.setting.upsert({ where: { key: 'discountEnabled' }, create: { key: 'discountEnabled', value: true }, update: {} });
  await prisma.setting.upsert({
    where: { key: 'mandatoryPhotos' },
    create: { key: 'mandatoryPhotos', value: {
      onVehicleSave: ['FRONT', 'PLATE'],
      onQuotation: ['FRONT', 'REAR', 'PLATE'],
      onJobCard: ['FRONT', 'REAR', 'LEFT', 'RIGHT', 'PLATE', 'ODOMETER'],
      onClose: ['AFTER_REPAIR'],
      onDelivery: [],
    } },
    update: {},
  });
  await prisma.setting.upsert({
    where: { key: 'customerPrivacy' },
    create: { key: 'customerPrivacy', value: {
      showPhotos: true, showQuotation: false, showInvoice: false, showBalance: false,
    } },
    update: {},
  });

  console.log('▶ Seeding departments / priorities / statuses...');
  for (const [i, name] of DEFAULT_DEPARTMENTS.entries()) {
    await prisma.department.upsert({ where: { name }, create: { name, position: i }, update: {} });
  }
  for (const [i, name] of DEFAULT_PRIORITIES.entries()) {
    await prisma.jobPriority.upsert({ where: { name }, create: { name, position: i }, update: {} });
  }
  for (const [i, [name, color, isFinal]] of DEFAULT_JOB_STATUSES.entries()) {
    await prisma.jobStatus.upsert({
      where: { name }, create: { name, color, isFinal, position: i }, update: { color, isFinal },
    });
  }
  for (const [i, name] of DEFAULT_DAMAGE_CATEGORIES.entries()) {
    await prisma.damageCategory.upsert({ where: { name }, create: { name, position: i }, update: {} });
  }
  for (const name of DEFAULT_ITEM_CATEGORIES) {
    await prisma.itemCategory.upsert({ where: { name }, create: { name }, update: {} });
  }

  console.log('▶ Seeding default numbering series...');
  const fy = String(new Date().getFullYear());
  const seriesDefaults: Record<string, string> = {
    QUOTATION: 'SQ',
    JOB_CARD: 'JC',
    PROFORMA_INVOICE: 'PI',
    TAX_INVOICE: 'TI',
    SALES_INVOICE: 'SI',
    PURCHASE_BILL: 'PB',
    RECEIPT_VOUCHER: 'RV',
    PAYMENT_VOUCHER: 'PV',
    SALARY_VOUCHER: 'SAL',
    JOURNAL_VOUCHER: 'JV',
  };
  for (const [docType, prefix] of Object.entries(seriesDefaults)) {
    const existing = await prisma.documentNumberSeries.findFirst({
      where: { docType: docType as DocType, customerId: null, financialYear: fy, branchCode: null },
    });
    if (!existing) {
      await prisma.documentNumberSeries.create({
        data: { docType: docType as DocType, prefix, financialYear: fy, padding: 4, separator: '-' },
      });
    }
  }

  console.log('▶ Seeding chart of accounts...');
  const coa = [
    ['1000', 'Cash', 'ASSET'],
    ['1010', 'Bank', 'ASSET'],
    ['1100', 'Accounts Receivable', 'ASSET'],
    ['1200', 'Inventory', 'ASSET'],
    ['2100', 'Accounts Payable', 'LIABILITY'],
    ['2200', 'VAT Output', 'LIABILITY'],
    ['2210', 'VAT Input', 'ASSET'],
    ['3000', 'Owner Equity', 'EQUITY'],
    ['4000', 'Sales — Service', 'INCOME'],
    ['4010', 'Sales — Parts', 'INCOME'],
    ['5000', 'Cost of Goods Sold', 'EXPENSE'],
    ['5100', 'Salaries', 'EXPENSE'],
    ['5200', 'Rent', 'EXPENSE'],
    ['5300', 'Utilities', 'EXPENSE'],
  ] as const;
  for (const [code, name, type] of coa) {
    await prisma.account.upsert({
      where: { code }, create: { code, name, type: type as any }, update: {},
    });
  }

  console.log('▶ Seeding default sticker template...');
  await prisma.stickerTemplate.upsert({
    where: { name: 'Default 80x50' },
    create: {
      name: 'Default 80x50',
      width_mm: 80, height_mm: 50,
      layout: { rows: ['logo', 'jobNumber', 'plate', 'makeModel', 'customer', 'phone', 'qr', 'barcode'] },
    },
    update: {},
  });

  console.log('▶ Seeding admin user...');
  const adminEmail = 'admin@garage.local';
  const passwordHash = await bcrypt.hash('admin123', 10);
  await prisma.user.upsert({
    where: { email: adminEmail },
    create: {
      email: adminEmail,
      passwordHash,
      fullName: 'Garage Admin',
      role: RoleName.ADMIN,
    },
    update: {},
  });

  console.log('✓ Done.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
}).finally(() => prisma.$disconnect());
