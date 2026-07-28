"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FRAME = void 0;
exports.renderStatementPdf = renderStatementPdf;
const pdfkit_1 = __importDefault(require("pdfkit"));
const doc_layout_1 = require("../../common/pdf/doc-layout");
Object.defineProperty(exports, "FRAME", { enumerable: true, get: function () { return doc_layout_1.FRAME; } });
async function renderStatementPdf(out, statement, company) {
    const doc = new pdfkit_1.default({
        size: 'A4',
        margins: {
            top: doc_layout_1.PAGE.margin,
            bottom: doc_layout_1.PAGE.margin,
            left: doc_layout_1.PAGE.margin,
            right: doc_layout_1.PAGE.margin,
        },
    });
    (0, doc_layout_1.forceUppercasePdf)(doc);
    doc.pipe(out);
    const frame = {
        left: doc_layout_1.PAGE.margin,
        right: doc_layout_1.PAGE.width - doc_layout_1.PAGE.margin,
        top: doc_layout_1.PAGE.margin,
        bottom: doc_layout_1.PAGE.height - doc_layout_1.PAGE.margin,
        width: doc_layout_1.PAGE.width - doc_layout_1.PAGE.margin * 2,
    };
    let y = frame.top;
    y = drawHeader(doc, frame, y, company);
    y = drawCustomerBlock(doc, frame, y, statement);
    y = drawPeriodAndOpening(doc, frame, y, statement);
    y = drawEntriesTable(doc, frame, y, statement);
    drawClosing(doc, frame, y, statement);
    doc.lineWidth(0.8).strokeColor('#000');
    doc.rect(frame.left, frame.top, frame.width, frame.bottom - frame.top).stroke();
    doc.end();
}
function drawHeader(doc, frame, y, company) {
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
function drawCustomerBlock(doc, frame, y, statement) {
    const h = 28;
    doc.fontSize(10).font('Helvetica');
    doc.text(`Customer  : ${statement.customer.name} (${statement.customer.code})`, frame.left + 6, y + 5, {
        width: frame.width / 2,
        lineBreak: false,
    });
    doc.text(`Date : ${(0, doc_layout_1.formatDate)(new Date())}`, frame.left + frame.width / 2, y + 5, {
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
function drawPeriodAndOpening(doc, frame, y, statement) {
    const h = 32;
    doc.fontSize(10).font('Helvetica');
    const fromTxt = statement.from ? (0, doc_layout_1.formatDate)(statement.from) : '—';
    const toTxt = statement.to ? (0, doc_layout_1.formatDate)(statement.to) : '—';
    doc.text(`Period    : ${fromTxt}  to  ${toTxt}`, frame.left + 6, y + 5, {
        width: frame.width - 12,
        lineBreak: false,
    });
    doc.font('Helvetica-Bold');
    doc.text('Opening Balance', frame.left + 6, y + 18, {
        width: frame.width / 2,
        lineBreak: false,
    });
    doc.text((0, doc_layout_1.fmt3)(statement.openingBalance), frame.left + frame.width / 2, y + 18, {
        width: frame.width / 2 - 8,
        align: 'right',
        lineBreak: false,
    });
    hr(doc, frame, y + h);
    return y + h;
}
const COLS = {
    date: 60,
    voucher: 70,
    ref: 70,
    narration: 0,
    debit: 65,
    credit: 65,
    balance: 70,
};
function columnGeometry(frame) {
    const fixed = COLS.date + COLS.voucher + COLS.ref + COLS.debit + COLS.credit + COLS.balance;
    const narration = frame.width - fixed;
    const x = {};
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
function drawEntriesTable(doc, frame, yStart, statement) {
    const { x, widths } = columnGeometry(frame);
    let y = yStart;
    let pageBottom = doc_layout_1.PAGE.height - doc_layout_1.PAGE.margin;
    const drawHead = (yh) => {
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
    const drawVerticals = (yTop, yBot) => {
        doc.lineWidth(0.4).strokeColor('#000');
        for (const col of ['voucher', 'ref', 'narration', 'debit', 'credit', 'balance']) {
            doc.moveTo(x[col], yTop).lineTo(x[col], yBot).stroke();
        }
    };
    y = drawHead(y);
    hr(doc, frame, y);
    let rowsTop = y;
    doc.fontSize(9).font('Helvetica');
    for (const entry of statement.entries) {
        if (y + ROW_H > pageBottom - FOOTER_RESERVE) {
            drawVerticals(rowsTop, y);
            hr(doc, frame, y);
            doc.addPage({ size: 'A4', margins: { top: doc_layout_1.PAGE.margin, bottom: doc_layout_1.PAGE.margin, left: doc_layout_1.PAGE.margin, right: doc_layout_1.PAGE.margin } });
            y = frame.top;
            y = drawHead(y);
            hr(doc, frame, y);
            rowsTop = y;
            pageBottom = doc_layout_1.PAGE.height - doc_layout_1.PAGE.margin;
        }
        const dateTxt = (0, doc_layout_1.formatDate)(entry.date);
        const voucherTxt = entry.voucherNumber ?? '';
        const refTxt = entry.invoiceNumber ?? entry.refType ?? '';
        const narrationTxt = entry.narration ?? '';
        doc.text(dateTxt, x.date + 3, y + 3, { width: widths.date - 6, lineBreak: false });
        doc.text(voucherTxt, x.voucher + 3, y + 3, { width: widths.voucher - 6, lineBreak: false, ellipsis: true });
        doc.text(refTxt, x.ref + 3, y + 3, { width: widths.ref - 6, lineBreak: false, ellipsis: true });
        doc.text(narrationTxt, x.narration + 3, y + 3, { width: widths.narration - 6, lineBreak: false, ellipsis: true });
        doc.text(entry.debit ? (0, doc_layout_1.fmt3)(entry.debit) : '', x.debit + 3, y + 3, { width: widths.debit - 6, align: 'right', lineBreak: false });
        doc.text(entry.credit ? (0, doc_layout_1.fmt3)(entry.credit) : '', x.credit + 3, y + 3, { width: widths.credit - 6, align: 'right', lineBreak: false });
        doc.text((0, doc_layout_1.fmt3)(entry.balance), x.balance + 3, y + 3, { width: widths.balance - 6, align: 'right', lineBreak: false });
        y += ROW_H;
    }
    drawVerticals(rowsTop, y);
    hr(doc, frame, y);
    return y;
}
function drawClosing(doc, frame, y, statement) {
    const h = 22;
    doc.fontSize(11).font('Helvetica-Bold');
    doc.text('Closing Balance', frame.left + 6, y + 5, {
        width: frame.width / 2,
        lineBreak: false,
    });
    doc.text((0, doc_layout_1.fmt3)(statement.closingBalance), frame.left + frame.width / 2, y + 5, {
        width: frame.width / 2 - 8,
        align: 'right',
        lineBreak: false,
    });
    hr(doc, frame, y + h);
}
function hr(doc, frame, y) {
    doc.lineWidth(0.5).strokeColor('#000');
    doc.moveTo(frame.left, y).lineTo(frame.right, y).stroke();
}
//# sourceMappingURL=statement.pdf.js.map