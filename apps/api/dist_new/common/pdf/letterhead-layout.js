"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PRINT_AREA = exports.A4 = void 0;
exports.createA4Doc = createA4Doc;
exports.drawCompanyBlock = drawCompanyBlock;
exports.drawDocHeader = drawDocHeader;
exports.drawQr = drawQr;
exports.drawTwoColInfo = drawTwoColInfo;
exports.drawHr = drawHr;
exports.defaultItemCols = defaultItemCols;
exports.drawItemsTable = drawItemsTable;
exports.drawTotals = drawTotals;
exports.drawSignatureBlock = drawSignatureBlock;
exports.formatDate = formatDate;
const pdfkit_1 = __importDefault(require("pdfkit"));
const QRCode = __importStar(require("qrcode"));
const MM = 2.83465;
exports.A4 = {
    width: 595.276,
    height: 841.890,
    marginTop: 38 * MM,
    marginBottom: 32 * MM,
    marginLeft: 12 * MM,
    marginRight: 12 * MM,
};
exports.PRINT_AREA = {
    left: exports.A4.marginLeft,
    right: exports.A4.width - exports.A4.marginRight,
    top: exports.A4.marginTop,
    bottom: exports.A4.height - exports.A4.marginBottom,
    width: exports.A4.width - exports.A4.marginLeft - exports.A4.marginRight,
    height: exports.A4.height - exports.A4.marginTop - exports.A4.marginBottom,
};
function createA4Doc() {
    return new pdfkit_1.default({
        size: 'A4',
        margins: {
            top: exports.A4.marginTop,
            bottom: exports.A4.marginBottom,
            left: exports.A4.marginLeft,
            right: exports.A4.marginRight,
        },
    });
}
function drawCompanyBlock(doc, company, opts = {}) {
    if (opts.letterhead !== false)
        return;
    doc.fontSize(14).font('Helvetica-Bold').text(company.name ?? 'Garage', { align: 'left' });
    doc.font('Helvetica').fontSize(8);
    if (company.address)
        doc.text(company.address);
    if (company.phone)
        doc.text(`Tel: ${company.phone}`);
    if (company.vatin)
        doc.text(`VATIN: ${company.vatin}`);
    doc.moveDown(0.4);
}
function drawDocHeader(doc, opts) {
    doc.font('Helvetica-Bold').fontSize(16).text(opts.title, exports.PRINT_AREA.left, doc.y, {
        width: exports.PRINT_AREA.width,
        align: 'center',
    });
    doc.moveDown(0.4);
    const metaY = doc.y;
    const colW = exports.PRINT_AREA.width / 2;
    doc.font('Helvetica').fontSize(9);
    if (opts.vatin) {
        doc.text(`VATIN: ${opts.vatin}`, exports.PRINT_AREA.left, metaY, { width: colW });
    }
    doc.text(`No:   ${opts.number}`, exports.PRINT_AREA.left + colW, metaY, {
        width: colW,
        align: 'right',
    });
    doc.text(`Date: ${formatDate(opts.date)}`, exports.PRINT_AREA.left + colW, metaY + 12, {
        width: colW,
        align: 'right',
    });
    doc.y = metaY + 26;
    if (opts.extra?.length) {
        for (const e of opts.extra) {
            doc.text(`${e.label}: ${e.value}`, exports.PRINT_AREA.left, doc.y, { width: exports.PRINT_AREA.width });
        }
    }
    doc.moveDown(0.2);
    drawHr(doc);
}
async function drawQr(doc, payload) {
    const dataUrl = await QRCode.toDataURL(payload, { margin: 1, width: 140 });
    const b64 = dataUrl.split(',')[1];
    if (!b64)
        return;
    const size = 50;
    const savedY = doc.y;
    const savedX = doc.x;
    doc.image(Buffer.from(b64, 'base64'), exports.PRINT_AREA.right - size, exports.PRINT_AREA.bottom - size, { width: size });
    doc.y = savedY;
    doc.x = savedX;
}
function drawTwoColInfo(doc, left, right) {
    const startY = doc.y;
    const colW = exports.PRINT_AREA.width / 2 - 6;
    const rightX = exports.PRINT_AREA.left + colW + 12;
    doc.font('Helvetica').fontSize(9);
    doc.text(left.join('\n'), exports.PRINT_AREA.left, startY, { width: colW });
    const leftEnd = doc.y;
    doc.text(right.join('\n'), rightX, startY, { width: colW });
    const rightEnd = doc.y;
    doc.x = exports.PRINT_AREA.left;
    doc.y = Math.max(leftEnd, rightEnd) + 4;
    drawHr(doc);
}
function drawHr(doc) {
    const y = doc.y;
    doc
        .moveTo(exports.PRINT_AREA.left, y)
        .lineTo(exports.PRINT_AREA.right, y)
        .lineWidth(0.5)
        .strokeColor('#444')
        .stroke();
    doc.strokeColor('black');
    doc.y = y + 4;
}
function defaultItemCols() {
    return {
        name: { label: 'Description', width: 250 },
        qty: { label: 'Qty', width: 40 },
        rate: { label: 'Rate', width: 55 },
        vat: { label: 'VAT%', width: 45 },
        amount: { label: 'Amount (OMR)', width: 80 },
    };
}
function drawItemsTable(doc, args) {
    const cols = args.cols ?? defaultItemCols();
    const numbered = args.numbered ?? true;
    const snW = numbered ? 22 : 0;
    const remainingForName = exports.PRINT_AREA.width -
        snW -
        (cols.qty?.width ?? 0) -
        (cols.rate?.width ?? 0) -
        (cols.vat?.width ?? 0) -
        (cols.amount?.width ?? 0);
    cols.name.width = Math.max(120, remainingForName);
    const xSn = exports.PRINT_AREA.left;
    const xName = xSn + snW;
    const xQty = xName + cols.name.width;
    const xRate = xQty + (cols.qty?.width ?? 0);
    const xVat = xRate + (cols.rate?.width ?? 0);
    const xAmt = xVat + (cols.vat?.width ?? 0);
    const headerY = doc.y;
    const headerH = 16;
    doc.rect(exports.PRINT_AREA.left, headerY, exports.PRINT_AREA.width, headerH).fill('#eef2f7');
    doc.fillColor('black').font('Helvetica-Bold').fontSize(9);
    if (numbered)
        doc.text('S.N.', xSn + 2, headerY + 4, { width: snW - 4 });
    doc.text(cols.name.label, xName + 2, headerY + 4, { width: cols.name.width - 4 });
    if (cols.qty)
        doc.text(cols.qty.label, xQty, headerY + 4, { width: cols.qty.width, align: 'right' });
    if (cols.rate)
        doc.text(cols.rate.label, xRate, headerY + 4, { width: cols.rate.width, align: 'right' });
    if (cols.vat)
        doc.text(cols.vat.label, xVat, headerY + 4, { width: cols.vat.width, align: 'right' });
    if (cols.amount)
        doc.text(cols.amount.label, xAmt, headerY + 4, { width: cols.amount.width, align: 'right' });
    doc.moveTo(exports.PRINT_AREA.left, headerY + headerH).lineTo(exports.PRINT_AREA.right, headerY + headerH).lineWidth(0.5).stroke();
    doc.font('Helvetica').fontSize(9);
    let y = headerY + headerH + 3;
    args.items.forEach((it, idx) => {
        const nameW = cols.name.width - 4;
        const text = it.name ?? '';
        const nameH = Math.max(14, doc.heightOfString(text, { width: nameW }) + 4);
        if (y + nameH > exports.PRINT_AREA.bottom - 100) {
            doc.addPage();
            y = exports.PRINT_AREA.top;
        }
        if (numbered)
            doc.text(String(idx + 1), xSn + 2, y, { width: snW - 4 });
        doc.text(text, xName + 2, y, { width: nameW });
        if (cols.qty)
            doc.text(fmtNum(it.quantity), xQty, y, { width: cols.qty.width, align: 'right' });
        if (cols.rate)
            doc.text(fmtNum(it.rate, 3), xRate, y, { width: cols.rate.width, align: 'right' });
        if (cols.vat)
            doc.text(fmtNum(it.vatPercent), xVat, y, { width: cols.vat.width, align: 'right' });
        if (cols.amount)
            doc.text(fmtNum(it.amount, 3), xAmt, y, { width: cols.amount.width, align: 'right' });
        y += nameH;
        doc
            .moveTo(exports.PRINT_AREA.left, y)
            .lineTo(exports.PRINT_AREA.right, y)
            .lineWidth(0.25)
            .strokeColor('#ccc')
            .stroke()
            .strokeColor('black');
    });
    const filler = args.minRows ? args.minRows - args.items.length : 0;
    const rowH = 14;
    for (let i = 0; i < filler; i++) {
        if (y + rowH > exports.PRINT_AREA.bottom - 100)
            break;
        y += rowH;
        doc
            .moveTo(exports.PRINT_AREA.left, y)
            .lineTo(exports.PRINT_AREA.right, y)
            .lineWidth(0.25)
            .strokeColor('#ddd')
            .stroke()
            .strokeColor('black');
    }
    doc.x = exports.PRINT_AREA.left;
    doc.y = y + 4;
}
function drawTotals(doc, rows) {
    const labelW = 140;
    const valueW = 90;
    const right = exports.PRINT_AREA.right;
    const labelX = right - valueW - labelW;
    let y = doc.y + 4;
    for (const r of rows) {
        if (r.bold)
            doc.font('Helvetica-Bold').fontSize(11);
        else
            doc.font('Helvetica').fontSize(9);
        doc.text(r.label, labelX, y, { width: labelW, align: 'right' });
        doc.text(r.value, labelX + labelW, y, { width: valueW, align: 'right' });
        y += r.bold ? 18 : 13;
    }
    doc.font('Helvetica').fontSize(9);
    doc.x = exports.PRINT_AREA.left;
    doc.y = y + 4;
}
function drawSignatureBlock(doc, labels = ['Authorized Signature', 'Customer Signature']) {
    const y = Math.min(doc.y + 30, exports.PRINT_AREA.bottom - 40);
    const gap = 24;
    const slotW = (exports.PRINT_AREA.width - gap * (labels.length - 1)) / labels.length;
    labels.forEach((label, i) => {
        const x = exports.PRINT_AREA.left + i * (slotW + gap);
        doc
            .moveTo(x, y)
            .lineTo(x + slotW, y)
            .lineWidth(0.6)
            .stroke();
        doc.font('Helvetica').fontSize(9).text(label, x, y + 4, { width: slotW, align: 'center' });
    });
    doc.y = y + 24;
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
function fmtNum(v, decimals = 0) {
    if (v === null || v === undefined || v === '')
        return '';
    const n = Number(v);
    if (Number.isNaN(n))
        return String(v);
    return n.toFixed(decimals);
}
//# sourceMappingURL=letterhead-layout.js.map