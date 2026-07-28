/**
 * Bordered-table layout helpers used by Quotation + Invoice PDFs.
 * Visually mirrors the simple-bordered "New folder (2)" reference layout:
 *   ┌──────────────────────────────────────────────┐
 *   │ VATIN: …               TITLE                 │
 *   │ Number    Date                               │
 *   │ Claim No: …                                  │
 *   │ To: …               | Make/Model/Year/...    │
 *   │ S.N | Description   | Amount                 │
 *   │ … filler rows …                              │
 *   │ Totals block                                 │
 *   │ Amount-in-words                              │
 *   │ Sign & Stamp                                 │
 *   └──────────────────────────────────────────────┘
 */
import PDFDocument from 'pdfkit';
import type { Writable } from 'stream';
import { omrInWords } from './amount-words';

const MM = 2.83465;
export const PAGE = {
  width: 595.276,
  height: 841.890,
  margin: 14 * MM,
};

// Letterhead reserves — top/bottom blank space in millimetres so the printed
// document fits between a pre-printed letterhead header and footer. Configured
// per-call via opts.company; defaults to 0 = print everything edge-to-edge.
export const FRAME = {
  left: PAGE.margin,
  right: PAGE.width - PAGE.margin,
  top: PAGE.margin,
  bottom: PAGE.height - PAGE.margin,
  width: PAGE.width - PAGE.margin * 2,
  height: PAGE.height - PAGE.margin * 2,
};

function applyLetterhead(topMm = 0, bottomMm = 0) {
  // The reserve IS the total blank space from the page edge to the frame — not
  // added on top of PAGE.margin — so a 40mm top reserve prints exactly 4cm of
  // clear space (room for the pre-printed letterhead). Fall back to the plain
  // page margin when a reserve is 0 (edge-to-edge printing).
  FRAME.top = topMm > 0 ? topMm * MM : PAGE.margin;
  FRAME.bottom = bottomMm > 0 ? PAGE.height - bottomMm * MM : PAGE.height - PAGE.margin;
  FRAME.height = FRAME.bottom - FRAME.top;
}

export interface Company {
  name?: string;
  vatin?: string;
  address?: string;
  phone?: string;
  email?: string;
  crNumber?: string;
  postalCode?: string;
  country?: string;
  gsm1?: string;
  gsm2?: string;
  nameArabic?: string;
  /** Optional Arabic subtitle (e.g. "إصلاح وسمكرة ودهان المركبات"). */
  subtitleArabic?: string;
  /** Optional Arabic address shown in the footer (one or more lines). */
  addressArabic?: string;
  /** P.O. Box number — printed in both header/footer when present. */
  poBox?: string;
  /** Logo URL (e.g. "/uploads/branding/logo-123.png"). Rendered in the Job
   *  Card letterhead, left of the company name, when set and the file exists. */
  logo?: string;
  /** Blank space in mm reserved at the top of every printed page for a
   *  pre-printed letterhead header. Set 0 (default) to disable. */
  letterheadTopMm?: number;
  /** Blank space in mm reserved at the bottom for a pre-printed footer. */
  letterheadBottomMm?: number;
  /** When true, the Job Card PDF skips its built-in digital letterhead so the
   *  paper's printed letterhead shows through. */
  hideDigitalHeader?: boolean;
}

export interface DocPartyAddress {
  /** Multi-line address — each entry becomes its own line. */
  lines: string[];
  vatin?: string;
  user?: string;
}

export interface DocVehicleInfo {
  make?: string;
  model?: string;
  year?: string | number;
  plateNumber?: string;
  receivedAt?: Date | string | null;
  deliveredAt?: Date | string | null;
}

export interface DocLineItem {
  /** Heading like "LABOUR CHARGES" or "SPARE PARTS". */
  name: string;
  /** Optional sub-bullets shown under the heading. */
  details?: string[];
  amount: number | string;
}

export interface GroupedLineItems {
  label: string;
  qty: number;
  amount: number;
  details: string[];
}

const LINE_ITEM_CATEGORY_GROUPS: Array<{ key: string; label: string; types: string[] }> = [
  { key: 'labour', label: 'LABOUR CHARGES', types: ['LABOUR'] },
  { key: 'parts', label: 'SPARE PARTS', types: ['SPARE_PART'] },
  { key: 'paint', label: 'PAINT MATERIALS', types: ['PAINT_MATERIAL'] },
  { key: 'cons', label: 'CONSUMABLES', types: ['CONSUMABLE'] },
  { key: 'service', label: 'SERVICES', types: ['SERVICE'] },
];

/**
 * Buckets raw line items into the standard PDF category groups (labour,
 * parts, paint, consumables, services), summing qty/amount per group and
 * collecting each line's name as a detail bullet. Unknown types fall back to
 * their own row instead of being dropped. Shared by quotation/invoice/job-card
 * PDF renderers so the category logic only lives in one place.
 */
export function groupLineItemsByCategory(items: any[] | undefined | null): GroupedLineItems[] {
  if (!items?.length) return [];
  const buckets = new Map<string, GroupedLineItems>();
  for (const g of LINE_ITEM_CATEGORY_GROUPS) {
    buckets.set(g.key, { label: g.label, qty: 0, amount: 0, details: [] });
  }

  for (const it of items) {
    const group = LINE_ITEM_CATEGORY_GROUPS.find((g) => g.types.includes(it.type));
    const bucket = group
      ? buckets.get(group.key)!
      : (() => {
          // Unknown line-item type — fall back to its own row.
          const k = `other-${it.id ?? it.name}`;
          if (!buckets.has(k)) buckets.set(k, { label: it.name || 'OTHER', qty: 0, amount: 0, details: [] });
          return buckets.get(k)!;
        })();
    bucket.qty += Number(it.quantity ?? 0);
    bucket.amount += Number(it.amount ?? 0);
    if (group && it.name) bucket.details.push(String(it.name));
  }

  return [...buckets.values()].filter((b) => b.qty > 0 || b.amount > 0 || b.details.length > 0);
}

export interface DocTotalRow {
  label: string;
  value: number | string;
  /** Render the row in bold; use for Grand Total. */
  bold?: boolean;
}

export interface RenderDocOpts {
  title: string;
  numberLabel: string;
  number: string;
  date: Date | string;
  claimNumber?: string | null;
  company: Company;
  to: DocPartyAddress;
  vehicle: DocVehicleInfo;
  /** Include the "Vehicle Delivered" row (invoice yes, quotation no). */
  showDelivered?: boolean;
  items: DocLineItem[];
  totals: DocTotalRow[];
  grandTotal: number;
  footerSignLabel?: string;
}

// Default letterhead reserves used when company settings haven't specified them.
// 6cm clear at the top and 5cm at the bottom so the printed document fits
// between a pre-printed A4 letterhead header and footer. Set explicit 0 in
// settings to print edge-to-edge instead.
const DEFAULT_LETTERHEAD_TOP_MM = 60;
const DEFAULT_LETTERHEAD_BOTTOM_MM = 50;

// Extra blank space (mm) added below the bottom border, on top of the letterhead
// reserve. Reclaimed from the previously-too-tall totals block (see
// estimateTotalsHeight), so the items area and the sign/stamp footer keep their
// size — only the slack below the Grand Total moves into the bottom margin.
const EXTRA_BOTTOM_GAP_MM = 5;

/**
 * Force every string drawn on this document to UPPERCASE. Patches both
 * `doc.text` and `doc.widthOfString` so the manual right-alignment maths (which
 * measures a label's width before drawing it) stays consistent with the
 * uppercased glyphs that actually get painted. Arabic letters / presentation
 * forms and digits have no upper-case mapping, so pre-shaped Arabic and numbers
 * pass through unchanged. Call once, immediately after constructing the
 * PDFDocument and before drawing anything.
 */
export function forceUppercasePdf(doc: PDFKit.PDFDocument): void {
  const up = (s: unknown) => (typeof s === 'string' ? s.toUpperCase() : s);
  const origText = doc.text.bind(doc);
  (doc as any).text = (t: unknown, ...rest: any[]) => origText(up(t) as any, ...rest);
  const origWidth = doc.widthOfString.bind(doc);
  (doc as any).widthOfString = (t: unknown, ...rest: any[]) => origWidth(up(t) as any, ...rest);
}

export async function renderBorderedDoc(out: Writable, opts: RenderDocOpts): Promise<void> {
  applyLetterhead(
    opts.company.letterheadTopMm ?? DEFAULT_LETTERHEAD_TOP_MM,
    opts.company.letterheadBottomMm ?? DEFAULT_LETTERHEAD_BOTTOM_MM,
  );
  // Lift the bottom border up by 0.5cm for extra clearance above a pre-printed
  // footer. The matching reduction in estimateTotalsHeight keeps itemsBottom (and
  // therefore the items table and the stamp footer) in the same place.
  FRAME.bottom -= EXTRA_BOTTOM_GAP_MM * MM;
  FRAME.height = FRAME.bottom - FRAME.top;
  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: FRAME.top, bottom: PAGE.height - FRAME.bottom, left: PAGE.margin, right: PAGE.margin },
  });
  forceUppercasePdf(doc);
  doc.pipe(out);

  // Flatten group headings + their sub-lines into a single ordered row list so
  // overflow can spill onto extra pages instead of being dropped.
  const rows = flattenDocRows(opts.items);

  const totalsHeight = estimateTotalsHeight(opts);
  const wordsHeight = 22;
  // ~4cm of blank space reserved above the bottom border so there is room to
  // physically stamp and sign the printed document.
  const footerHeight = 40 * MM;
  const footerBlock = totalsHeight + wordsHeight + footerHeight;

  // Two bottom limits for the items area:
  //   - a non-final page may run items almost to the bottom border;
  //   - the final page must reserve footerBlock for totals + words + sign.
  const fullBottom = FRAME.bottom - 2;
  const lastBottom = FRAME.bottom - footerBlock;

  let idx = 0;
  let first = true;
  // Guard against a pathological layout looping forever.
  let guard = 0;
  while (guard++ < 200) {
    if (!first) doc.addPage();

    // Page chrome: page 1 carries the full To/Vehicle header; continuation
    // pages carry a slim "(continued)" banner so they fit more rows.
    let y = FRAME.top;
    if (first) {
      y = drawHeader(doc, y, opts);
      y = drawNumberRow(doc, y, opts);
      if (opts.claimNumber) y = drawClaimRow(doc, y, opts.claimNumber);
      y = drawToVehicle(doc, y, opts);
    } else {
      y = drawContinuationHeader(doc, y, opts);
    }

    const itemsTop = y;
    const rowsTop = itemsTop + ITEMS_HEAD_H;
    const capFull = Math.max(0, Math.floor((fullBottom - rowsTop) / ITEM_ROW_H));
    const capLast = Math.max(0, Math.floor((lastBottom - rowsTop) / ITEM_ROW_H));
    const remaining = rows.length - idx;

    let isLast: boolean;
    let take: number;
    let itemsBottom: number;
    if (remaining <= capLast) {
      // Everything left fits together with the totals/footer — final page.
      isLast = true;
      take = remaining;
      itemsBottom = lastBottom;
    } else {
      isLast = false;
      // Leave the bottom row band free for the "Continued…" cue so it never
      // overprints the last item row.
      const usable = Math.max(1, capFull - 1);
      take = Math.min(usable, remaining);
      // Never consume every remaining row on a non-final page, or the final
      // page would show only the totals block over an empty items table.
      if (idx + take >= rows.length) take = Math.max(1, remaining - 1);
      itemsBottom = fullBottom;
    }

    drawItemsTablePage(doc, itemsTop, itemsBottom, rows.slice(idx, idx + take), !isLast);
    idx += take;

    if (isLast) {
      let yy = itemsBottom;
      yy = drawTotalsBlock(doc, yy, opts);
      yy = drawAmountInWords(doc, yy, opts.grandTotal);
      drawSignFooter(doc, yy, opts.footerSignLabel ?? 'Sign & Stamp');
    }

    // Outer frame for this page — drawn last so it sits on top of inner borders.
    doc.lineWidth(0.8).strokeColor('#000');
    doc.rect(FRAME.left, FRAME.top, FRAME.width, FRAME.bottom - FRAME.top).stroke();

    first = false;
    if (isLast || take <= 0) break;
  }

  doc.end();
}

interface FlatDocRow {
  kind: 'head' | 'detail';
  sn?: number;
  name: string;
  amount?: number | string;
}

/** Expand each grouped line item into a numbered heading row followed by one
 *  row per detail sub-line, so the renderer can paginate at row granularity. */
function flattenDocRows(items: DocLineItem[]): FlatDocRow[] {
  const rows: FlatDocRow[] = [];
  let sn = 0;
  for (const it of items) {
    sn++;
    rows.push({ kind: 'head', sn, name: it.name, amount: it.amount });
    for (const d of it.details ?? []) rows.push({ kind: 'detail', name: d });
  }
  return rows;
}

function drawContinuationHeader(doc: PDFKit.PDFDocument, y: number, opts: RenderDocOpts): number {
  const h1 = 22;
  doc.fontSize(15).font('Helvetica-Bold');
  doc.text(opts.title, FRAME.left, y + 4, { width: FRAME.width, align: 'center', lineBreak: false });
  hr(doc, y + h1);
  const h2 = 16;
  doc.fontSize(9).font('Helvetica-Bold').text(`${opts.numberLabel}  : `, FRAME.left + 6, y + h1 + 4, {
    continued: true,
    lineBreak: false,
  });
  doc.font('Helvetica').text(`${String(opts.number)}  (Continued)`, { lineBreak: false });
  hr(doc, y + h1 + h2);
  return y + h1 + h2;
}

function drawHeader(doc: PDFKit.PDFDocument, y: number, opts: RenderDocOpts): number {
  const h = 30;
  // Top bar with VATIN on the left and TITLE centered.
  doc.fontSize(10).font('Helvetica');
  if (opts.company.vatin) {
    // Bold field label, normal value.
    doc.font('Helvetica-Bold').text('VATIN : ', FRAME.left + 6, y + 8, {
      continued: true,
      lineBreak: false,
    });
    doc.font('Helvetica').text(String(opts.company.vatin), { lineBreak: false });
  }
  doc.fontSize(16).font('Helvetica-Bold');
  doc.text(opts.title, FRAME.left, y + 6, { width: FRAME.width, align: 'center', lineBreak: false });
  hr(doc, y + h);
  return y + h;
}

function drawNumberRow(doc: PDFKit.PDFDocument, y: number, opts: RenderDocOpts): number {
  const h = 18;
  doc.fontSize(10);
  // Bold field labels, normal values.
  doc.font('Helvetica-Bold').text(`${opts.numberLabel}  : `, FRAME.left + 6, y + 5, {
    continued: true,
    lineBreak: false,
  });
  doc.font('Helvetica').text(String(opts.number), { lineBreak: false });

  // Date — right aligned with a bold label and a normal value.
  const dateLabel = 'Date : ';
  const dateValue = formatDate(opts.date);
  doc.font('Helvetica-Bold');
  const dateLabelW = doc.widthOfString(dateLabel);
  doc.font('Helvetica');
  const dateValueW = doc.widthOfString(dateValue);
  const dateX = FRAME.right - 6 - (dateLabelW + dateValueW);
  doc.font('Helvetica-Bold').text(dateLabel, dateX, y + 5, { lineBreak: false });
  doc.font('Helvetica').text(dateValue, dateX + dateLabelW, y + 5, { lineBreak: false });
  hr(doc, y + h);
  return y + h;
}

function drawClaimRow(doc: PDFKit.PDFDocument, y: number, claim: string): number {
  const h = 18;
  doc.fontSize(10);
  // Bold field label, normal value.
  doc.font('Helvetica-Bold').text(`Claim No.  : `, FRAME.left + 6, y + 5, {
    continued: true,
    lineBreak: false,
  });
  doc.font('Helvetica').text(String(claim), { lineBreak: false });
  hr(doc, y + h);
  return y + h;
}

function drawToVehicle(doc: PDFKit.PDFDocument, y: number, opts: RenderDocOpts): number {
  const leftW = FRAME.width * 0.55;
  const rightX = FRAME.left + leftW;
  const rightW = FRAME.width - leftW;
  const labelW = 70;
  // The right column carries the widest label, "VEHICLE DELIVERED" (~84pt at
  // 9pt bold once uppercased), so it needs a wider label box than the left to
  // keep the label on a single line and clear of the ":" separator.
  const rightLabelW = 96;

  doc.fontSize(9).font('Helvetica');

  // Left side: To: <address lines>, VATIN, User
  const leftLines: Array<{ label: string; value: string }> = [];
  opts.to.lines.forEach((ln, i) => {
    leftLines.push({ label: i === 0 ? 'To' : '', value: ln });
  });
  if (opts.to.vatin) leftLines.push({ label: 'VATIN No.', value: opts.to.vatin });
  if (opts.to.user) leftLines.push({ label: 'User', value: opts.to.user });

  // Right side: Make / Model / Year / Vehicle No. / Vehicle Recd. / (Vehicle Delivered)
  const v = opts.vehicle;
  const rightLines: Array<{ label: string; value: string }> = [];
  if (v.make) rightLines.push({ label: 'Make', value: String(v.make) });
  if (v.model) rightLines.push({ label: 'Model', value: String(v.model) });
  if (v.year) rightLines.push({ label: 'Year', value: String(v.year) });
  if (v.plateNumber) rightLines.push({ label: 'Vehicle No.', value: v.plateNumber });
  if (v.receivedAt) rightLines.push({ label: 'Vehicle Recd.', value: formatDateSlash(v.receivedAt) });
  if (opts.showDelivered && v.deliveredAt) {
    rightLines.push({ label: 'Vehicle Delivered', value: formatDateSlash(v.deliveredAt) });
  }

  const rowH = 13;
  const rows = Math.max(leftLines.length, rightLines.length);
  const h = Math.max(60, rows * rowH + 10);

  const leftValueW = leftW - labelW - 20;
  const rightValueW = rightW - rightLabelW - 20;

  // Draw the two side-by-side blocks. PDFKit's `lineBreak: false` doesn't
  // suppress wrapping when `width` is set, so pre-truncate long values to
  // keep every row exactly one line tall.
  leftLines.forEach((row, i) => {
    const yi = y + 6 + i * rowH;
    if (row.label) {
      // Bold field label, normal value.
      doc.font('Helvetica-Bold').text(row.label, FRAME.left + 6, yi, { width: labelW, lineBreak: false });
      doc.text(':', FRAME.left + 6 + labelW, yi, { width: 6, lineBreak: false });
    }
    // Shrink-to-fit so full customer/owner names print without an ellipsis.
    doc.font('Helvetica');
    drawFittedText(doc, row.value, FRAME.left + 6 + labelW + 8, yi, leftValueW - 2);
  });

  rightLines.forEach((row, i) => {
    const yi = y + 6 + i * rowH;
    // Bold field label, normal value.
    doc.font('Helvetica-Bold').text(row.label, rightX + 6, yi, { width: rightLabelW, lineBreak: false });
    doc.text(':', rightX + 6 + rightLabelW, yi, { width: 6, lineBreak: false });
    doc.font('Helvetica');
    const text = truncateToWidth(doc, row.value, rightValueW - 2);
    doc.text(text, rightX + 6 + rightLabelW + 8, yi, { width: rightValueW, lineBreak: false });
  });

  // Vertical separator between the two columns
  doc.lineWidth(0.5).strokeColor('#000');
  doc.moveTo(rightX, y).lineTo(rightX, y + h).stroke();
  hr(doc, y + h);
  return y + h;
}

/** Trim `text` with an ellipsis until it fits inside `maxWidth` at the
 *  current font/size. PDFKit's built-in `ellipsis` only triggers on wrapped
 *  lines, not on `lineBreak: false` rendering. */
export function truncateToWidth(doc: PDFKit.PDFDocument, text: string, maxWidth: number): string {
  if (!text) return '';
  if (doc.widthOfString(text) <= maxWidth) return text;
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const candidate = text.slice(0, mid).trimEnd() + '…';
    if (doc.widthOfString(candidate) <= maxWidth) lo = mid;
    else hi = mid - 1;
  }
  return text.slice(0, lo).trimEnd() + '…';
}

/** Render `text` on a single line, shrinking the font from `base` down to
 *  `min` until it fits `maxWidth` (so full names print without an ellipsis).
 *  Only truncates as a last resort if it still doesn't fit at `min`. Restores
 *  the prior font size afterwards. Assumes the desired font is already set. */
export function drawFittedText(
  doc: PDFKit.PDFDocument,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  base = 9,
  min = 6,
): void {
  if (!text) return;
  let size = base;
  doc.fontSize(size);
  while (size > min && doc.widthOfString(text) > maxWidth) {
    size = Math.max(min, size - 0.5);
    doc.fontSize(size);
  }
  const out = doc.widthOfString(text) > maxWidth ? truncateToWidth(doc, text, maxWidth) : text;
  doc.text(out, x, y, { width: maxWidth, lineBreak: false });
  doc.fontSize(base);
}

const ITEMS_HEAD_H = 16;
const ITEM_ROW_H = 13;
const SN_W = 30;
const AMOUNT_COL_W = 88;

function drawItemsTablePage(
  doc: PDFKit.PDFDocument,
  yTop: number,
  yBottom: number,
  rows: FlatDocRow[],
  continues: boolean,
): void {
  // Header
  doc.fontSize(10).font('Helvetica-Bold');
  doc.text('S.N.', FRAME.left + 4, yTop + 4, { width: SN_W - 8, lineBreak: false });
  doc.text('Description', FRAME.left + SN_W + 4, yTop + 4, {
    width: FRAME.width - SN_W - AMOUNT_COL_W - 8,
    lineBreak: false,
  });
  doc.text('Amount (OMR)', FRAME.right - AMOUNT_COL_W, yTop + 4, {
    width: AMOUNT_COL_W - 4,
    align: 'right',
    lineBreak: false,
  });
  doc.lineWidth(0.5).strokeColor('#000');
  // vertical separators down the full item region of this page
  doc.moveTo(FRAME.left + SN_W, yTop).lineTo(FRAME.left + SN_W, yBottom).stroke();
  doc.moveTo(FRAME.right - AMOUNT_COL_W, yTop).lineTo(FRAME.right - AMOUNT_COL_W, yBottom).stroke();
  hr(doc, yTop + ITEMS_HEAD_H);

  // Body
  doc.fontSize(10).font('Helvetica');
  let cy = yTop + ITEMS_HEAD_H + 4;
  const descX = FRAME.left + SN_W + 4;
  const descW = FRAME.width - SN_W - AMOUNT_COL_W - 8;
  for (const r of rows) {
    if (cy > yBottom - ITEM_ROW_H) break;
    if (r.kind === 'head') {
      doc.font('Helvetica');
      doc.text(`${r.sn}.`, FRAME.left + 4, cy, { width: SN_W - 8, align: 'right', lineBreak: false });
      doc.text(r.name, descX, cy, { width: descW, lineBreak: false, ellipsis: true });
      doc.text(fmt3(r.amount ?? 0), FRAME.right - AMOUNT_COL_W + 4, cy, {
        width: AMOUNT_COL_W - 8,
        align: 'right',
        lineBreak: false,
      });
    } else {
      doc.text(r.name, descX, cy, { width: descW, lineBreak: false, ellipsis: true });
    }
    cy += ITEM_ROW_H;
  }

  // "Continued…" cue when more rows spill onto the next page.
  if (continues) {
    doc.fontSize(8).font('Helvetica-Oblique');
    doc.text('Continued on next page…', descX, yBottom - ITEM_ROW_H + 1, {
      width: descW,
      lineBreak: false,
    });
    doc.font('Helvetica');
  }

  hr(doc, yBottom);
}

function estimateTotalsHeight(opts: RenderDocOpts): number {
  // Tightened by ~0.5cm vs. the old `+22 / floor 60` so there is no longer a
  // large empty gap below the Grand Total row; that reclaimed space is added to
  // the bottom margin via EXTRA_BOTTOM_GAP_MM. The remaining padding (+8) leaves
  // a couple of points of breathing room under the last row.
  return Math.max(46, opts.totals.length * 14 + 8);
}

function drawTotalsBlock(doc: PDFKit.PDFDocument, y: number, opts: RenderDocOpts): number {
  // Three columns inside the totals strip:
  //   left empty | label column (right-aligned) | value column (right-aligned)
  const valueColW = AMOUNT_COL_W;
  const labelColW = 110;
  const labelX = FRAME.right - valueColW - labelColW;
  const valueX = FRAME.right - valueColW;
  let cy = y + 4;

  // Vertical separator at the start of the label column
  doc.lineWidth(0.5).strokeColor('#000');
  doc.moveTo(labelX, y).lineTo(labelX, y + estimateTotalsHeight(opts)).stroke();
  doc.moveTo(valueX, y).lineTo(valueX, y + estimateTotalsHeight(opts)).stroke();

  for (const r of opts.totals) {
    if (r.bold) doc.font('Helvetica-Bold').fontSize(11);
    else doc.font('Helvetica').fontSize(10);
    doc.text(r.label, labelX + 4, cy, { width: labelColW - 8, align: 'right', lineBreak: false });
    doc.text(fmt3(r.value), valueX + 4, cy, { width: valueColW - 8, align: 'right', lineBreak: false });
    cy += r.bold ? 16 : 14;
  }
  const yEnd = y + estimateTotalsHeight(opts);
  hr(doc, yEnd);
  return yEnd;
}

function drawAmountInWords(doc: PDFKit.PDFDocument, y: number, grandTotal: number): number {
  const h = 26;
  doc.fontSize(10).font('Helvetica');
  doc.text(`Total Amount:  OMR ${fmt3(grandTotal)}`, FRAME.left + 6, y + 4, {
    width: FRAME.width - 12,
    lineBreak: false,
  });
  doc.text(`Omani Rial  : ${omrInWords(grandTotal)}`, FRAME.left + 6, y + 14, {
    width: FRAME.width - 12,
    lineBreak: false,
    ellipsis: true,
  });
  hr(doc, y + h);
  return y + h;
}

function drawSignFooter(doc: PDFKit.PDFDocument, y: number, label: string): void {
  const footerH = FRAME.bottom - y;
  if (footerH <= 0) return;
  doc.fontSize(10).font('Helvetica');
  // Signature line in the bottom-right corner
  const lineY = FRAME.bottom - 18;
  const lineW = 160;
  const lineX = FRAME.right - lineW - 8;
  doc.lineWidth(0.6).strokeColor('#000');
  doc.moveTo(lineX, lineY).lineTo(lineX + lineW, lineY).stroke();
  doc.text(label, lineX, lineY + 2, { width: lineW, align: 'center', lineBreak: false });
}

function hr(doc: PDFKit.PDFDocument, y: number) {
  doc.lineWidth(0.5).strokeColor('#000');
  doc.moveTo(FRAME.left, y).lineTo(FRAME.right, y).stroke();
}

function formatDate(d: Date | string | undefined): string {
  if (!d) return '';
  const date = typeof d === 'string' ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return '';
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function formatDateSlash(d: Date | string | undefined | null): string {
  if (!d) return '';
  const date = typeof d === 'string' ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return '';
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function fmt3(v: number | string | null | undefined): string {
  const n = Number(v ?? 0);
  if (!Number.isFinite(n)) return '0.000';
  return n.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
}

export { formatDate, formatDateSlash };
