import PDFDocument from 'pdfkit';
import * as QRCode from 'qrcode';

const MM = 2.83465;

export const A4 = {
  width: 595.276,
  height: 841.890,
  marginTop: 38 * MM,
  marginBottom: 32 * MM,
  marginLeft: 12 * MM,
  marginRight: 12 * MM,
};

export const PRINT_AREA = {
  left: A4.marginLeft,
  right: A4.width - A4.marginRight,
  top: A4.marginTop,
  bottom: A4.height - A4.marginBottom,
  width: A4.width - A4.marginLeft - A4.marginRight,
  height: A4.height - A4.marginTop - A4.marginBottom,
};

export interface Company {
  name?: string;
  vatin?: string;
  address?: string;
  phone?: string;
  email?: string;
  crNumber?: string;
}

export interface LetterheadOptions {
  letterhead?: boolean;
}

export function createA4Doc() {
  return new PDFDocument({
    size: 'A4',
    margins: {
      top: A4.marginTop,
      bottom: A4.marginBottom,
      left: A4.marginLeft,
      right: A4.marginRight,
    },
  });
}

export function drawCompanyBlock(doc: PDFKit.PDFDocument, company: Company, opts: LetterheadOptions = {}) {
  if (opts.letterhead !== false) return;
  doc.fontSize(14).font('Helvetica-Bold').text(company.name ?? 'Garage', { align: 'left' });
  doc.font('Helvetica').fontSize(8);
  if (company.address) doc.text(company.address);
  if (company.phone) doc.text(`Tel: ${company.phone}`);
  if (company.vatin) doc.text(`VATIN: ${company.vatin}`);
  doc.moveDown(0.4);
}

export function drawDocHeader(
  doc: PDFKit.PDFDocument,
  opts: {
    title: string;
    number: string;
    date: Date | string;
    vatin?: string;
    extra?: Array<{ label: string; value: string }>;
  },
) {
  doc.font('Helvetica-Bold').fontSize(16).text(opts.title, PRINT_AREA.left, doc.y, {
    width: PRINT_AREA.width,
    align: 'center',
  });
  doc.moveDown(0.4);

  const metaY = doc.y;
  const colW = PRINT_AREA.width / 2;
  doc.font('Helvetica').fontSize(9);
  if (opts.vatin) {
    doc.text(`VATIN: ${opts.vatin}`, PRINT_AREA.left, metaY, { width: colW });
  }
  doc.text(`No:   ${opts.number}`, PRINT_AREA.left + colW, metaY, {
    width: colW,
    align: 'right',
  });
  doc.text(`Date: ${formatDate(opts.date)}`, PRINT_AREA.left + colW, metaY + 12, {
    width: colW,
    align: 'right',
  });
  doc.y = metaY + 26;

  if (opts.extra?.length) {
    for (const e of opts.extra) {
      doc.text(`${e.label}: ${e.value}`, PRINT_AREA.left, doc.y, { width: PRINT_AREA.width });
    }
  }
  doc.moveDown(0.2);
  drawHr(doc);
}

export async function drawQr(doc: PDFKit.PDFDocument, payload: string) {
  const dataUrl = await QRCode.toDataURL(payload, { margin: 1, width: 140 });
  const b64 = dataUrl.split(',')[1];
  if (!b64) return;
  const size = 50;
  const savedY = doc.y;
  const savedX = doc.x;
  doc.image(Buffer.from(b64, 'base64'), PRINT_AREA.right - size, PRINT_AREA.bottom - size, { width: size });
  doc.y = savedY;
  doc.x = savedX;
}

export function drawTwoColInfo(
  doc: PDFKit.PDFDocument,
  left: string[],
  right: string[],
) {
  const startY = doc.y;
  const colW = PRINT_AREA.width / 2 - 6;
  const rightX = PRINT_AREA.left + colW + 12;

  doc.font('Helvetica').fontSize(9);

  doc.text(left.join('\n'), PRINT_AREA.left, startY, { width: colW });
  const leftEnd = doc.y;

  doc.text(right.join('\n'), rightX, startY, { width: colW });
  const rightEnd = doc.y;

  doc.x = PRINT_AREA.left;
  doc.y = Math.max(leftEnd, rightEnd) + 4;
  drawHr(doc);
}

export function drawHr(doc: PDFKit.PDFDocument) {
  const y = doc.y;
  doc
    .moveTo(PRINT_AREA.left, y)
    .lineTo(PRINT_AREA.right, y)
    .lineWidth(0.5)
    .strokeColor('#444')
    .stroke();
  doc.strokeColor('black');
  doc.y = y + 4;
}

export interface ItemsTableCols {
  name: { label: string; width: number };
  qty?: { label: string; width: number };
  rate?: { label: string; width: number };
  vat?: { label: string; width: number };
  amount?: { label: string; width: number };
}

export function defaultItemCols(): ItemsTableCols {
  return {
    name: { label: 'Description', width: 250 },
    qty: { label: 'Qty', width: 40 },
    rate: { label: 'Rate', width: 55 },
    vat: { label: 'VAT%', width: 45 },
    amount: { label: 'Amount (OMR)', width: 80 },
  };
}

interface DrawItemsArgs {
  items: Array<{ name: string; quantity?: any; rate?: any; vatPercent?: any; amount?: any }>;
  cols?: ItemsTableCols;
  numbered?: boolean;
  minRows?: number;
}

export function drawItemsTable(doc: PDFKit.PDFDocument, args: DrawItemsArgs) {
  const cols = args.cols ?? defaultItemCols();
  const numbered = args.numbered ?? true;

  const snW = numbered ? 22 : 0;
  const remainingForName =
    PRINT_AREA.width -
    snW -
    (cols.qty?.width ?? 0) -
    (cols.rate?.width ?? 0) -
    (cols.vat?.width ?? 0) -
    (cols.amount?.width ?? 0);
  cols.name.width = Math.max(120, remainingForName);

  const xSn = PRINT_AREA.left;
  const xName = xSn + snW;
  const xQty = xName + cols.name.width;
  const xRate = xQty + (cols.qty?.width ?? 0);
  const xVat = xRate + (cols.rate?.width ?? 0);
  const xAmt = xVat + (cols.vat?.width ?? 0);

  const headerY = doc.y;
  const headerH = 16;
  doc.rect(PRINT_AREA.left, headerY, PRINT_AREA.width, headerH).fill('#eef2f7');
  doc.fillColor('black').font('Helvetica-Bold').fontSize(9);
  if (numbered) doc.text('S.N.', xSn + 2, headerY + 4, { width: snW - 4 });
  doc.text(cols.name.label, xName + 2, headerY + 4, { width: cols.name.width - 4 });
  if (cols.qty) doc.text(cols.qty.label, xQty, headerY + 4, { width: cols.qty.width, align: 'right' });
  if (cols.rate) doc.text(cols.rate.label, xRate, headerY + 4, { width: cols.rate.width, align: 'right' });
  if (cols.vat) doc.text(cols.vat.label, xVat, headerY + 4, { width: cols.vat.width, align: 'right' });
  if (cols.amount) doc.text(cols.amount.label, xAmt, headerY + 4, { width: cols.amount.width, align: 'right' });

  doc.moveTo(PRINT_AREA.left, headerY + headerH).lineTo(PRINT_AREA.right, headerY + headerH).lineWidth(0.5).stroke();

  doc.font('Helvetica').fontSize(9);
  let y = headerY + headerH + 3;

  args.items.forEach((it, idx) => {
    const nameW = cols.name.width - 4;
    const text = it.name ?? '';
    const nameH = Math.max(14, (doc as any).heightOfString(text, { width: nameW }) + 4);

    if (y + nameH > PRINT_AREA.bottom - 100) {
      doc.addPage();
      y = PRINT_AREA.top;
    }
    if (numbered) doc.text(String(idx + 1), xSn + 2, y, { width: snW - 4 });
    doc.text(text, xName + 2, y, { width: nameW });
    if (cols.qty) doc.text(fmtNum(it.quantity), xQty, y, { width: cols.qty.width, align: 'right' });
    if (cols.rate) doc.text(fmtNum(it.rate, 3), xRate, y, { width: cols.rate.width, align: 'right' });
    if (cols.vat) doc.text(fmtNum(it.vatPercent), xVat, y, { width: cols.vat.width, align: 'right' });
    if (cols.amount) doc.text(fmtNum(it.amount, 3), xAmt, y, { width: cols.amount.width, align: 'right' });
    y += nameH;
    doc
      .moveTo(PRINT_AREA.left, y)
      .lineTo(PRINT_AREA.right, y)
      .lineWidth(0.25)
      .strokeColor('#ccc')
      .stroke()
      .strokeColor('black');
  });

  const filler = args.minRows ? args.minRows - args.items.length : 0;
  const rowH = 14;
  for (let i = 0; i < filler; i++) {
    if (y + rowH > PRINT_AREA.bottom - 100) break;
    y += rowH;
    doc
      .moveTo(PRINT_AREA.left, y)
      .lineTo(PRINT_AREA.right, y)
      .lineWidth(0.25)
      .strokeColor('#ddd')
      .stroke()
      .strokeColor('black');
  }

  doc.x = PRINT_AREA.left;
  doc.y = y + 4;
}

export function drawTotals(
  doc: PDFKit.PDFDocument,
  rows: Array<{ label: string; value: string; bold?: boolean }>,
) {
  const labelW = 140;
  const valueW = 90;
  const right = PRINT_AREA.right;
  const labelX = right - valueW - labelW;
  let y = doc.y + 4;

  for (const r of rows) {
    if (r.bold) doc.font('Helvetica-Bold').fontSize(11);
    else doc.font('Helvetica').fontSize(9);
    doc.text(r.label, labelX, y, { width: labelW, align: 'right' });
    doc.text(r.value, labelX + labelW, y, { width: valueW, align: 'right' });
    y += r.bold ? 18 : 13;
  }
  doc.font('Helvetica').fontSize(9);
  doc.x = PRINT_AREA.left;
  doc.y = y + 4;
}

export function drawSignatureBlock(
  doc: PDFKit.PDFDocument,
  labels: string[] = ['Authorized Signature', 'Customer Signature'],
) {
  const y = Math.min(doc.y + 30, PRINT_AREA.bottom - 40);
  const gap = 24;
  const slotW = (PRINT_AREA.width - gap * (labels.length - 1)) / labels.length;
  labels.forEach((label, i) => {
    const x = PRINT_AREA.left + i * (slotW + gap);
    doc
      .moveTo(x, y)
      .lineTo(x + slotW, y)
      .lineWidth(0.6)
      .stroke();
    doc.font('Helvetica').fontSize(9).text(label, x, y + 4, { width: slotW, align: 'center' });
  });
  doc.y = y + 24;
}

export function formatDate(d: Date | string | undefined): string {
  if (!d) return '';
  const date = typeof d === 'string' ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return '';
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function fmtNum(v: any, decimals = 0): string {
  if (v === null || v === undefined || v === '') return '';
  const n = Number(v);
  if (Number.isNaN(n)) return String(v);
  return n.toFixed(decimals);
}
