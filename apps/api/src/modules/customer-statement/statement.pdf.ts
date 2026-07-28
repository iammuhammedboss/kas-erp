import PDFDocument from 'pdfkit';
import type { Writable } from 'stream';
import {
  Company,
  FRAME,
  PAGE,
  fmt3,
  formatDate,
  forceUppercasePdf,
} from '../../common/pdf/doc-layout';
import type { StatementResult } from './customer-statement.service';

/**
 * Customer statement PDF — mirrors the bordered-table style used by invoice.pdf
 * and quotation.pdf. Same fonts, same outer frame, same column-rule strategy.
 *
 * Layout:
 *   ┌──────────────────────────────────────────────────────────────┐
 *   │ VATIN: …               CUSTOMER STATEMENT                    │
 *   │ Customer:  Name (VATIN: …)         Date: today               │
 *   │ Period:    DD-MM-YYYY  to  DD-MM-YYYY                        │
 *   │ Opening Balance                                       value  │
 *   │  Date | Voucher | Ref | Narration | Debit | Credit | Balance │
 *   │ … rows …                                                     │
 *   │ Closing Balance                                       value  │
 *   └──────────────────────────────────────────────────────────────┘
 */
export async function renderStatementPdf(
  out: Writable,
  statement: StatementResult,
  company: Company,
): Promise<void> {
  const doc = new PDFDocument({
    size: 'A4',
    margins: {
      top: PAGE.margin,
      bottom: PAGE.margin,
      left: PAGE.margin,
      right: PAGE.margin,
    },
  });
  forceUppercasePdf(doc);
  doc.pipe(out);

  // Use raw page frame (no letterhead reserve) so long statements have room.
  const frame = {
    left: PAGE.margin,
    right: PAGE.width - PAGE.margin,
    top: PAGE.margin,
    bottom: PAGE.height - PAGE.margin,
    width: PAGE.width - PAGE.margin * 2,
  };

  let y = frame.top;
  y = drawHeader(doc, frame, y, company);
  y = drawCustomerBlock(doc, frame, y, statement);
  y = drawPeriodAndOpening(doc, frame, y, statement);
  y = drawEntriesTable(doc, frame, y, statement);
  drawClosing(doc, frame, y, statement);

  // Outer frame
  doc.lineWidth(0.8).strokeColor('#000');
  doc.rect(frame.left, frame.top, frame.width, frame.bottom - frame.top).stroke();
  doc.end();
}

function drawHeader(
  doc: PDFKit.PDFDocument,
  frame: { left: number; right: number; top: number; width: number },
  y: number,
  company: Company,
): number {
  const h = 32;
  doc.fontSize(10).font('Helvetica');
  if (company.vatin) {
    doc.text(`VATIN : ${company.vatin}`, frame.left + 6, y + 10, {
      width: frame.width / 3,
      lineBreak: false,
    });
  }
  doc.fontSize(16).font('Helvetica-Bold');
  doc.text('CUSTOMER STATEMENT', frame.left, y + 8, {
    width: frame.width,
    align: 'center',
    lineBreak: false,
  });
  hr(doc, frame, y + h);
  return y + h;
}

function drawCustomerBlock(
  doc: PDFKit.PDFDocument,
  frame: { left: number; right: number; top: number; width: number },
  y: number,
  statement: StatementResult,
): number {
  const h = 28;
  doc.fontSize(10).font('Helvetica');
  doc.text(`Customer  : ${statement.customer.name} (${statement.customer.code})`, frame.left + 6, y + 5, {
    width: frame.width / 2,
    lineBreak: false,
  });
  doc.text(`Date : ${formatDate(new Date())}`, frame.left + frame.width / 2, y + 5, {
    width: frame.width / 2 - 6,
    align: 'right',
    lineBreak: false,
  });
  doc.text(`VATIN     : ${statement.customer.vatin ?? '—'}`, frame.left + 6, y + 17, {
    width: frame.width - 12,
    lineBreak: false,
  });
  hr(doc, frame, y + h);
  return y + h;
}

function drawPeriodAndOpening(
  doc: PDFKit.PDFDocument,
  frame: { left: number; right: number; top: number; width: number },
  y: number,
  statement: StatementResult,
): number {
  const h = 32;
  doc.fontSize(10).font('Helvetica');
  const fromTxt = statement.from ? formatDate(statement.from) : '—';
  const toTxt = statement.to ? formatDate(statement.to) : '—';
  doc.text(`Period    : ${fromTxt}  to  ${toTxt}`, frame.left + 6, y + 5, {
    width: frame.width - 12,
    lineBreak: false,
  });
  doc.font('Helvetica-Bold');
  doc.text('Opening Balance', frame.left + 6, y + 18, {
    width: frame.width / 2,
    lineBreak: false,
  });
  doc.text(fmt3(statement.openingBalance), frame.left + frame.width / 2, y + 18, {
    width: frame.width / 2 - 8,
    align: 'right',
    lineBreak: false,
  });
  hr(doc, frame, y + h);
  return y + h;
}

// Column widths: must sum to frame.width
const COLS = {
  date: 60,
  voucher: 70,
  ref: 70,
  narration: 0, // remainder
  debit: 65,
  credit: 65,
  balance: 70,
};

function columnGeometry(frame: { left: number; width: number }) {
  const fixed =
    COLS.date + COLS.voucher + COLS.ref + COLS.debit + COLS.credit + COLS.balance;
  const narration = frame.width - fixed;
  const x: Record<string, number> = {};
  x.date = frame.left;
  x.voucher = x.date + COLS.date;
  x.ref = x.voucher + COLS.voucher;
  x.narration = x.ref + COLS.ref;
  x.debit = x.narration + narration;
  x.credit = x.debit + COLS.debit;
  x.balance = x.credit + COLS.credit;
  return { x, widths: { ...COLS, narration } };
}

const ROW_H = 14;
const HEAD_H = 16;
const FOOTER_RESERVE = 36;

function drawEntriesTable(
  doc: PDFKit.PDFDocument,
  frame: { left: number; right: number; top: number; width: number; bottom?: number },
  yStart: number,
  statement: StatementResult,
): number {
  const { x, widths } = columnGeometry(frame);
  // First page header
  let y = yStart;
  let pageBottom = PAGE.height - PAGE.margin;

  const drawHead = (yh: number): number => {
    doc.fontSize(9).font('Helvetica-Bold');
    doc.text('Date', x.date + 3, yh + 3, { width: widths.date - 6, lineBreak: false });
    doc.text('Voucher', x.voucher + 3, yh + 3, { width: widths.voucher - 6, lineBreak: false });
    doc.text('Ref', x.ref + 3, yh + 3, { width: widths.ref - 6, lineBreak: false });
    doc.text('Narration', x.narration + 3, yh + 3, { width: widths.narration - 6, lineBreak: false });
    doc.text('Debit', x.debit + 3, yh + 3, { width: widths.debit - 6, align: 'right', lineBreak: false });
    doc.text('Credit', x.credit + 3, yh + 3, { width: widths.credit - 6, align: 'right', lineBreak: false });
    doc.text('Balance', x.balance + 3, yh + 3, { width: widths.balance - 6, align: 'right', lineBreak: false });
    return yh + HEAD_H;
  };

  const drawVerticals = (yTop: number, yBot: number) => {
    doc.lineWidth(0.4).strokeColor('#000');
    for (const col of ['voucher', 'ref', 'narration', 'debit', 'credit', 'balance'] as const) {
      doc.moveTo(x[col], yTop).lineTo(x[col], yBot).stroke();
    }
  };

  y = drawHead(y);
  hr(doc, frame, y);
  let rowsTop = y;

  doc.fontSize(9).font('Helvetica');
  for (const entry of statement.entries) {
    if (y + ROW_H > pageBottom - FOOTER_RESERVE) {
      // Close verticals on current page
      drawVerticals(rowsTop, y);
      hr(doc, frame, y);
      doc.addPage({ size: 'A4', margins: { top: PAGE.margin, bottom: PAGE.margin, left: PAGE.margin, right: PAGE.margin } });
      y = frame.top;
      y = drawHead(y);
      hr(doc, frame, y);
      rowsTop = y;
      pageBottom = PAGE.height - PAGE.margin;
    }
    const dateTxt = formatDate(entry.date);
    const voucherTxt = entry.voucherNumber ?? '';
    const refTxt = entry.invoiceNumber ?? entry.refType ?? '';
    const narrationTxt = entry.narration ?? '';
    doc.text(dateTxt, x.date + 3, y + 3, { width: widths.date - 6, lineBreak: false });
    doc.text(voucherTxt, x.voucher + 3, y + 3, { width: widths.voucher - 6, lineBreak: false, ellipsis: true });
    doc.text(refTxt, x.ref + 3, y + 3, { width: widths.ref - 6, lineBreak: false, ellipsis: true });
    doc.text(narrationTxt, x.narration + 3, y + 3, { width: widths.narration - 6, lineBreak: false, ellipsis: true });
    doc.text(entry.debit ? fmt3(entry.debit) : '', x.debit + 3, y + 3, { width: widths.debit - 6, align: 'right', lineBreak: false });
    doc.text(entry.credit ? fmt3(entry.credit) : '', x.credit + 3, y + 3, { width: widths.credit - 6, align: 'right', lineBreak: false });
    doc.text(fmt3(entry.balance), x.balance + 3, y + 3, { width: widths.balance - 6, align: 'right', lineBreak: false });
    y += ROW_H;
  }
  drawVerticals(rowsTop, y);
  hr(doc, frame, y);
  return y;
}

function drawClosing(
  doc: PDFKit.PDFDocument,
  frame: { left: number; right: number; top: number; width: number },
  y: number,
  statement: StatementResult,
): void {
  const h = 22;
  doc.fontSize(11).font('Helvetica-Bold');
  doc.text('Closing Balance', frame.left + 6, y + 5, {
    width: frame.width / 2,
    lineBreak: false,
  });
  doc.text(fmt3(statement.closingBalance), frame.left + frame.width / 2, y + 5, {
    width: frame.width / 2 - 8,
    align: 'right',
    lineBreak: false,
  });
  hr(doc, frame, y + h);
}

function hr(
  doc: PDFKit.PDFDocument,
  frame: { left: number; right: number; top: number; width: number },
  y: number,
) {
  doc.lineWidth(0.5).strokeColor('#000');
  doc.moveTo(frame.left, y).lineTo(frame.right, y).stroke();
}

// Re-export FRAME so consumers can also use the bordered helpers.
export { FRAME };
