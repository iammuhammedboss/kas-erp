#!/usr/bin/env node
/**
 * Renders each PDF (quotation, invoice, job-card) to /tmp using the current
 * compiled output in apps/api/dist. Run after `npm --workspace apps/api run build`.
 */
import { createWriteStream } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = process.env.PDF_DIST_DIR ?? path.join(ROOT, 'apps/api/dist');

const { renderInvoicePdf } = await import(path.join(DIST, 'modules/invoices/invoice.pdf.js'));
const { renderQuotationPdf } = await import(path.join(DIST, 'modules/quotations/quotation.pdf.js'));
const { renderJobCardPdf } = await import(path.join(DIST, 'modules/job-cards/job-card.pdf.js'));

const OUT = path.resolve(process.argv[2] ?? '/tmp/pdf-samples');
await mkdir(OUT, { recursive: true });

const company = {
  name: 'KHATH ALSAHALA LLC',
  nameArabic: 'خط السهالة ش.م.م',
  subtitleArabic: 'إصلاح وسمكرة ودهان المركبات',
  vatin: 'OM1100287954',
  crNumber: '1745930',
  postalCode: '121',
  poBox: '6',
  country: 'Sultanate of Oman',
  gsm1: '97761666',
  gsm2: '92864909',
  phone: '97761666',
  address: 'South Mabela\nMuscat - Sultanate of Oman',
  addressArabic: 'المعبيلة الجنوبية - مسقط - سلطنة عمان',
  letterheadTopMm: 40,
  letterheadBottomMm: 35,
  hideDigitalHeader: false,
};

const customer = {
  name: 'DHOFAR INSURANCE COMPANY ( S.A.O.G)',
  vatin: 'OM1100005435',
  address: 'HEAD OFFICE : RUWI , CR NO: 1/31897/7\nPC : 112 , PO BOX : 1002, MBD AREA',
  mobile: '24567890',
};

const vehicle = {
  make: 'MINI COOPER',
  model: 'S',
  year: 2023,
  plateNumber: '28343 W',
  chassisNumber: 'WMW53DH09P2T23483',
  engineNumber: 'NIL',
  odometer: 43616,
  ownerName: 'AL SAYYID FAKHRUDDIN HILAL MOHAMED AL BU',
  receivedAt: '2025-12-25',
  deliveredAt: '2026-01-14',
};

const items = [
  { type: 'LABOUR', name: 'FRONT BUMPER', quantity: 1, amount: 40, vatPercent: 5 },
  { type: 'LABOUR', name: 'FRONT FENDER LH', quantity: 1, amount: 30, vatPercent: 5 },
  { type: 'LABOUR', name: 'REAR FENDER LH', quantity: 1, amount: 40, vatPercent: 5 },
  { type: 'LABOUR', name: 'BONNET', quantity: 1, amount: 50, vatPercent: 5 },
  { type: 'LABOUR', name: 'DOOR FRT LH + SIDE MIRROR', quantity: 1, amount: 40, vatPercent: 5 },
  { type: 'LABOUR', name: 'STICKER BODY FITTING', quantity: 1, amount: 30, vatPercent: 5 },
  { type: 'SPARE_PART', name: 'FRONT FENDER + LINER LH', quantity: 1, amount: 250, vatPercent: 5 },
  { type: 'SPARE_PART', name: 'BONNET + LOCK + HINJUS', quantity: 1, amount: 350, vatPercent: 5 },
  { type: 'SPARE_PART', name: 'DOOR MIRROR LH', quantity: 1, amount: 180, vatPercent: 5 },
  { type: 'SPARE_PART', name: 'WHEEL RIM FRT LH', quantity: 1, amount: 220, vatPercent: 5 },
  { type: 'SPARE_PART', name: 'LH HEAD LIGHT CHROME', quantity: 1, amount: 180, vatPercent: 5 },
  { type: 'SPARE_PART', name: 'STICKER LINE', quantity: 1, amount: 50, vatPercent: 5 },
];

const insuranceClaim = {
  claimNumber: '103/0501/2025/C/001535',
  vehicleOwnerName: vehicle.ownerName,
  insuranceCompany: { alias: 'DHOFAR INS' },
};

const baseDoc = {
  number: 'JC-2026-0001',
  date: '2025-12-25',
  customer,
  vehicle,
  insuranceClaim,
  vehicleReceivedAt: vehicle.receivedAt,
  vehicleDeliveredAt: vehicle.deliveredAt,
  items,
  subTotal: 1460,
  discount: 0,
  vatTotal: 73,
  roundOff: 0,
  grandTotal: 1533,
};

async function render(name, fn, doc, companyOverrides = {}) {
  const file = path.join(OUT, `${name}.pdf`);
  const co = { ...company, ...companyOverrides };
  await new Promise((resolve, reject) => {
    const ws = createWriteStream(file);
    ws.on('finish', resolve);
    ws.on('error', reject);
    fn(ws, doc, co).catch(reject);
  });
  console.log('wrote', file);
}

await render('quotation-current', renderQuotationPdf, {
  ...baseDoc,
  number: 'SQ-2026-0001',
  date: '2026-01-25',
});
await render('invoice-current', renderInvoicePdf, {
  ...baseDoc,
  number: 'SI-2026-0001',
  date: '2026-01-10',
  type: 'TAX_INVOICE',
});
// Job card prints on plain paper (no pre-printed letterhead) so override the
// reserves to 0 — matches the new default in renderJobCardPdf.
await render('jobcard-current', renderJobCardPdf, {
  ...baseDoc,
  number: 'JC-2026-0001',
  expectedDelivery: '2026-01-14',
}, { letterheadTopMm: 0, letterheadBottomMm: 0 });
