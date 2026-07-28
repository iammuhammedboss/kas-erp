"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FRAME = exports.PAGE = void 0;
exports.forceUppercasePdf = forceUppercasePdf;
exports.renderBorderedDoc = renderBorderedDoc;
exports.truncateToWidth = truncateToWidth;
exports.drawFittedText = drawFittedText;
exports.fmt3 = fmt3;
exports.formatDate = formatDate;
exports.formatDateSlash = formatDateSlash;
const pdfkit_1 = __importDefault(require("pdfkit"));
const amount_words_1 = require("./amount-words");
const MM = 2.83465;
exports.PAGE = {
    width: 595.276,
    height: 841.890,
    margin: 14 * MM,
};
exports.FRAME = {
    left: exports.PAGE.margin,
    right: exports.PAGE.width - exports.PAGE.margin,
    top: exports.PAGE.margin,
    bottom: exports.PAGE.height - exports.PAGE.margin,
    width: exports.PAGE.width - exports.PAGE.margin * 2,
    height: exports.PAGE.height - exports.PAGE.margin * 2,
};
function applyLetterhead(topMm = 0, bottomMm = 0) {
    exports.FRAME.top = topMm > 0 ? topMm * MM : exports.PAGE.margin;
    exports.FRAME.bottom = bottomMm > 0 ? exports.PAGE.height - bottomMm * MM : exports.PAGE.height - exports.PAGE.margin;
    exports.FRAME.height = exports.FRAME.bottom - exports.FRAME.top;
}
const DEFAULT_LETTERHEAD_TOP_MM = 60;
const DEFAULT_LETTERHEAD_BOTTOM_MM = 50;
const EXTRA_BOTTOM_GAP_MM = 5;
function forceUppercasePdf(doc) {
    const up = (s) => (typeof s === 'string' ? s.toUpperCase() : s);
    const origText = doc.text.bind(doc);
    doc.text = (t, ...rest) => origText(up(t), ...rest);
    const origWidth = doc.widthOfString.bind(doc);
    doc.widthOfString = (t, ...rest) => origWidth(up(t), ...rest);
}
async function renderBorderedDoc(out, opts) {
    applyLetterhead(opts.company.letterheadTopMm ?? DEFAULT_LETTERHEAD_TOP_MM, opts.company.letterheadBottomMm ?? DEFAULT_LETTERHEAD_BOTTOM_MM);
    exports.FRAME.bottom -= EXTRA_BOTTOM_GAP_MM * MM;
    exports.FRAME.height = exports.FRAME.bottom - exports.FRAME.top;
    const doc = new pdfkit_1.default({
        size: 'A4',
        margins: { top: exports.FRAME.top, bottom: exports.PAGE.height - exports.FRAME.bottom, left: exports.PAGE.margin, right: exports.PAGE.margin },
    });
    forceUppercasePdf(doc);
    doc.pipe(out);
    let y = exports.FRAME.top;
    y = drawHeader(doc, y, opts);
    y = drawNumberRow(doc, y, opts);
    if (opts.claimNumber)
        y = drawClaimRow(doc, y, opts.claimNumber);
    y = drawToVehicle(doc, y, opts);
    const totalsHeight = estimateTotalsHeight(opts);
    const wordsHeight = 22;
    const footerHeight = 40 * MM;
    const itemsBottom = exports.FRAME.bottom - totalsHeight - wordsHeight - footerHeight;
    y = drawItemsTable(doc, y, itemsBottom, opts.items);
    y = drawTotalsBlock(doc, y, opts);
    y = drawAmountInWords(doc, y, opts.grandTotal);
    drawSignFooter(doc, y, opts.footerSignLabel ?? 'Sign & Stamp');
    doc.lineWidth(0.8).strokeColor('#000');
    doc.rect(exports.FRAME.left, exports.FRAME.top, exports.FRAME.width, exports.FRAME.bottom - exports.FRAME.top).stroke();
    doc.end();
}
function drawHeader(doc, y, opts) {
    const h = 30;
    doc.fontSize(10).font('Helvetica');
    if (opts.company.vatin) {
        doc.font('Helvetica-Bold').text('VATIN : ', exports.FRAME.left + 6, y + 8, {
            continued: true,
            lineBreak: false,
        });
        doc.font('Helvetica').text(String(opts.company.vatin), { lineBreak: false });
    }
    doc.fontSize(16).font('Helvetica-Bold');
    doc.text(opts.title, exports.FRAME.left, y + 6, { width: exports.FRAME.width, align: 'center', lineBreak: false });
    hr(doc, y + h);
    return y + h;
}
function drawNumberRow(doc, y, opts) {
    const h = 18;
    doc.fontSize(10);
    doc.font('Helvetica-Bold').text(`${opts.numberLabel}  : `, exports.FRAME.left + 6, y + 5, {
        continued: true,
        lineBreak: false,
    });
    doc.font('Helvetica').text(String(opts.number), { lineBreak: false });
    const dateLabel = 'Date : ';
    const dateValue = formatDate(opts.date);
    doc.font('Helvetica-Bold');
    const dateLabelW = doc.widthOfString(dateLabel);
    doc.font('Helvetica');
    const dateValueW = doc.widthOfString(dateValue);
    const dateX = exports.FRAME.right - 6 - (dateLabelW + dateValueW);
    doc.font('Helvetica-Bold').text(dateLabel, dateX, y + 5, { lineBreak: false });
    doc.font('Helvetica').text(dateValue, dateX + dateLabelW, y + 5, { lineBreak: false });
    hr(doc, y + h);
    return y + h;
}
function drawClaimRow(doc, y, claim) {
    const h = 18;
    doc.fontSize(10);
    doc.font('Helvetica-Bold').text(`Claim No.  : `, exports.FRAME.left + 6, y + 5, {
        continued: true,
        lineBreak: false,
    });
    doc.font('Helvetica').text(String(claim), { lineBreak: false });
    hr(doc, y + h);
    return y + h;
}
function drawToVehicle(doc, y, opts) {
    const leftW = exports.FRAME.width * 0.55;
    const rightX = exports.FRAME.left + leftW;
    const rightW = exports.FRAME.width - leftW;
    const labelW = 70;
    const rightLabelW = 96;
    doc.fontSize(9).font('Helvetica');
    const leftLines = [];
    opts.to.lines.forEach((ln, i) => {
        leftLines.push({ label: i === 0 ? 'To' : '', value: ln });
    });
    if (opts.to.vatin)
        leftLines.push({ label: 'VATIN No.', value: opts.to.vatin });
    if (opts.to.user)
        leftLines.push({ label: 'User', value: opts.to.user });
    const v = opts.vehicle;
    const rightLines = [];
    if (v.make)
        rightLines.push({ label: 'Make', value: String(v.make) });
    if (v.model)
        rightLines.push({ label: 'Model', value: String(v.model) });
    if (v.year)
        rightLines.push({ label: 'Year', value: String(v.year) });
    if (v.plateNumber)
        rightLines.push({ label: 'Vehicle No.', value: v.plateNumber });
    if (v.receivedAt)
        rightLines.push({ label: 'Vehicle Recd.', value: formatDateSlash(v.receivedAt) });
    if (opts.showDelivered && v.deliveredAt) {
        rightLines.push({ label: 'Vehicle Delivered', value: formatDateSlash(v.deliveredAt) });
    }
    const rowH = 13;
    const rows = Math.max(leftLines.length, rightLines.length);
    const h = Math.max(60, rows * rowH + 10);
    const leftValueW = leftW - labelW - 20;
    const rightValueW = rightW - rightLabelW - 20;
    leftLines.forEach((row, i) => {
        const yi = y + 6 + i * rowH;
        if (row.label) {
            doc.font('Helvetica-Bold').text(row.label, exports.FRAME.left + 6, yi, { width: labelW, lineBreak: false });
            doc.text(':', exports.FRAME.left + 6 + labelW, yi, { width: 6, lineBreak: false });
        }
        doc.font('Helvetica');
        drawFittedText(doc, row.value, exports.FRAME.left + 6 + labelW + 8, yi, leftValueW - 2);
    });
    rightLines.forEach((row, i) => {
        const yi = y + 6 + i * rowH;
        doc.font('Helvetica-Bold').text(row.label, rightX + 6, yi, { width: rightLabelW, lineBreak: false });
        doc.text(':', rightX + 6 + rightLabelW, yi, { width: 6, lineBreak: false });
        doc.font('Helvetica');
        const text = truncateToWidth(doc, row.value, rightValueW - 2);
        doc.text(text, rightX + 6 + rightLabelW + 8, yi, { width: rightValueW, lineBreak: false });
    });
    doc.lineWidth(0.5).strokeColor('#000');
    doc.moveTo(rightX, y).lineTo(rightX, y + h).stroke();
    hr(doc, y + h);
    return y + h;
}
function truncateToWidth(doc, text, maxWidth) {
    if (!text)
        return '';
    if (doc.widthOfString(text) <= maxWidth)
        return text;
    let lo = 0;
    let hi = text.length;
    while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        const candidate = text.slice(0, mid).trimEnd() + '…';
        if (doc.widthOfString(candidate) <= maxWidth)
            lo = mid;
        else
            hi = mid - 1;
    }
    return text.slice(0, lo).trimEnd() + '…';
}
function drawFittedText(doc, text, x, y, maxWidth, base = 9, min = 6) {
    if (!text)
        return;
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
function drawItemsTable(doc, y, yMax, items) {
    doc.fontSize(10).font('Helvetica-Bold');
    doc.text('S.N.', exports.FRAME.left + 4, y + 4, { width: SN_W - 8, lineBreak: false });
    doc.text('Description', exports.FRAME.left + SN_W + 4, y + 4, {
        width: exports.FRAME.width - SN_W - AMOUNT_COL_W - 8,
        lineBreak: false,
    });
    doc.text('Amount (OMR)', exports.FRAME.right - AMOUNT_COL_W, y + 4, {
        width: AMOUNT_COL_W - 4,
        align: 'right',
        lineBreak: false,
    });
    doc.lineWidth(0.5).strokeColor('#000');
    doc.moveTo(exports.FRAME.left + SN_W, y).lineTo(exports.FRAME.left + SN_W, yMax).stroke();
    doc.moveTo(exports.FRAME.right - AMOUNT_COL_W, y).lineTo(exports.FRAME.right - AMOUNT_COL_W, yMax).stroke();
    hr(doc, y + ITEMS_HEAD_H);
    doc.fontSize(10).font('Helvetica');
    let cy = y + ITEMS_HEAD_H + 4;
    const descX = exports.FRAME.left + SN_W + 4;
    const descW = exports.FRAME.width - SN_W - AMOUNT_COL_W - 8;
    items.forEach((it, i) => {
        if (cy > yMax - ITEM_ROW_H)
            return;
        doc.text(`${i + 1}.`, exports.FRAME.left + 4, cy, { width: SN_W - 8, align: 'right', lineBreak: false });
        doc.text(it.name, descX, cy, { width: descW, lineBreak: false, ellipsis: true });
        doc.text(fmt3(it.amount), exports.FRAME.right - AMOUNT_COL_W + 4, cy, {
            width: AMOUNT_COL_W - 8,
            align: 'right',
            lineBreak: false,
        });
        cy += ITEM_ROW_H;
        if (it.details?.length) {
            for (const d of it.details) {
                if (cy > yMax - ITEM_ROW_H)
                    break;
                doc.text(d, descX, cy, { width: descW, lineBreak: false, ellipsis: true });
                cy += ITEM_ROW_H;
            }
        }
    });
    hr(doc, yMax);
    return yMax;
}
function estimateTotalsHeight(opts) {
    return Math.max(46, opts.totals.length * 14 + 8);
}
function drawTotalsBlock(doc, y, opts) {
    const valueColW = AMOUNT_COL_W;
    const labelColW = 110;
    const labelX = exports.FRAME.right - valueColW - labelColW;
    const valueX = exports.FRAME.right - valueColW;
    let cy = y + 4;
    doc.lineWidth(0.5).strokeColor('#000');
    doc.moveTo(labelX, y).lineTo(labelX, y + estimateTotalsHeight(opts)).stroke();
    doc.moveTo(valueX, y).lineTo(valueX, y + estimateTotalsHeight(opts)).stroke();
    for (const r of opts.totals) {
        if (r.bold)
            doc.font('Helvetica-Bold').fontSize(11);
        else
            doc.font('Helvetica').fontSize(10);
        doc.text(r.label, labelX + 4, cy, { width: labelColW - 8, align: 'right', lineBreak: false });
        doc.text(fmt3(r.value), valueX + 4, cy, { width: valueColW - 8, align: 'right', lineBreak: false });
        cy += r.bold ? 16 : 14;
    }
    const yEnd = y + estimateTotalsHeight(opts);
    hr(doc, yEnd);
    return yEnd;
}
function drawAmountInWords(doc, y, grandTotal) {
    const h = 26;
    doc.fontSize(10).font('Helvetica');
    doc.text(`Total Amount:  OMR ${fmt3(grandTotal)}`, exports.FRAME.left + 6, y + 4, {
        width: exports.FRAME.width - 12,
        lineBreak: false,
    });
    doc.text(`Omani Rial  : ${(0, amount_words_1.omrInWords)(grandTotal)}`, exports.FRAME.left + 6, y + 14, {
        width: exports.FRAME.width - 12,
        lineBreak: false,
        ellipsis: true,
    });
    hr(doc, y + h);
    return y + h;
}
function drawSignFooter(doc, y, label) {
    const footerH = exports.FRAME.bottom - y;
    if (footerH <= 0)
        return;
    doc.fontSize(10).font('Helvetica');
    const lineY = exports.FRAME.bottom - 18;
    const lineW = 160;
    const lineX = exports.FRAME.right - lineW - 8;
    doc.lineWidth(0.6).strokeColor('#000');
    doc.moveTo(lineX, lineY).lineTo(lineX + lineW, lineY).stroke();
    doc.text(label, lineX, lineY + 2, { width: lineW, align: 'center', lineBreak: false });
}
function hr(doc, y) {
    doc.lineWidth(0.5).strokeColor('#000');
    doc.moveTo(exports.FRAME.left, y).lineTo(exports.FRAME.right, y).stroke();
}
function formatDate(d) {
    if (!d)
        return '';
    const date = typeof d === 'string' ? new Date(d) : d;
    if (Number.isNaN(date.getTime()))
        return '';
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yyyy = date.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
}
function formatDateSlash(d) {
    if (!d)
        return '';
    const date = typeof d === 'string' ? new Date(d) : d;
    if (Number.isNaN(date.getTime()))
        return '';
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yyyy = date.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
}
function fmt3(v) {
    const n = Number(v ?? 0);
    if (!Number.isFinite(n))
        return '0.000';
    return n.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
}
//# sourceMappingURL=doc-layout.js.map