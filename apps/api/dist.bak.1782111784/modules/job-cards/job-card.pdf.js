"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FRAME = exports.PAGE = void 0;
exports.arabicVisual = arabicVisual;
exports.resolveLogoPath = resolveLogoPath;
exports.registerArabicFonts = registerArabicFonts;
exports.arDigits = arDigits;
exports.arText = arText;
exports.applyLetterhead = applyLetterhead;
exports.renderJobCardPdf = renderJobCardPdf;
exports.drawLetterhead = drawLetterhead;
exports.drawCompanyFooter = drawCompanyFooter;
const pdfkit_1 = __importDefault(require("pdfkit"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const doc_layout_1 = require("../../common/pdf/doc-layout");
const NBSP = ' ';
function arabicVisual(text) {
    const digitsFixed = String(text).replace(/[٠-٩۰-۹]+/g, (m) => [...m].reverse().join(''));
    return digitsFixed.split(' ').reverse().join(NBSP);
}
function arFit(doc, text, x, y, maxW, base = 9, min = 6) {
    let size = base;
    doc.font('Amiri').fontSize(size);
    const fits = (s) => doc.widthOfString(arabicVisual(s)) <= maxW;
    while (size > min && !fits(text)) {
        size = Math.max(min, size - 0.5);
        doc.fontSize(size);
    }
    let out = text;
    if (!fits(out)) {
        while (out.length > 1 && !fits(out + '…'))
            out = out.slice(0, -1);
        out += '…';
    }
    doc.text(arabicVisual(out), x, y, { width: maxW, align: 'right', lineBreak: false });
    doc.fontSize(base);
}
function resolveLogoPath(logo) {
    if (!logo)
        return null;
    const uploadDir = path_1.default.resolve(process.cwd(), process.env.LOCAL_UPLOAD_DIR ?? 'uploads');
    const rel = logo.replace(/^\/?uploads\//, '');
    const abs = path_1.default.resolve(uploadDir, rel);
    if (!abs.startsWith(path_1.default.resolve(uploadDir) + path_1.default.sep))
        return null;
    return fs_1.default.existsSync(abs) ? abs : null;
}
const MM = 2.83465;
exports.PAGE = { width: 595.276, height: 841.890, margin: 12 * MM };
const DEFAULT_LETTERHEAD_TOP_MM = 0;
const DEFAULT_LETTERHEAD_BOTTOM_MM = 0;
const FONT_AR = 'Amiri';
const FONT_AR_BOLD = 'AmiriBold';
const FONT_DIR = path_1.default.join(__dirname, '..', '..', 'assets', 'fonts');
function registerArabicFonts(doc) {
    doc.registerFont(FONT_AR, path_1.default.join(FONT_DIR, 'Amiri-Regular.ttf'));
    doc.registerFont(FONT_AR_BOLD, path_1.default.join(FONT_DIR, 'Amiri-Bold.ttf'));
}
function arDigits(input) {
    if (input == null)
        return '';
    const s = String(input);
    return s.replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
}
function arText(doc, text, x, y, opts) {
    const font = opts.bold ? FONT_AR_BOLD : FONT_AR;
    doc.font(font).fontSize(opts.size ?? 9);
    doc.text(arabicVisual(text), x, y, {
        width: opts.width,
        align: 'right',
        lineBreak: false,
    });
}
function centeredFitText(doc, text, x, y, width, base, min = 6) {
    let size = base;
    doc.fontSize(size);
    while (size > min && doc.widthOfString(text) > width) {
        size = Math.max(min, size - 0.5);
        doc.fontSize(size);
    }
    doc.text(text, x, y, { width, align: 'center', lineBreak: false });
    doc.fontSize(base);
}
function arTextCentered(doc, text, x, y, opts) {
    const font = opts.bold ? FONT_AR_BOLD : FONT_AR;
    doc.font(font).fontSize(opts.size ?? 9);
    const shaped = arabicVisual(text);
    const w = doc.widthOfString(shaped);
    const startX = x + Math.max(0, (opts.width - w) / 2);
    doc.text(shaped, startX, y, {
        align: 'left',
        lineBreak: false,
    });
}
exports.FRAME = {
    left: exports.PAGE.margin,
    right: exports.PAGE.width - exports.PAGE.margin,
    top: exports.PAGE.margin,
    bottom: exports.PAGE.height - exports.PAGE.margin,
    width: exports.PAGE.width - exports.PAGE.margin * 2,
};
function applyLetterhead(topMm, bottomMm) {
    exports.FRAME.top = exports.PAGE.margin + topMm * MM;
    exports.FRAME.bottom = exports.PAGE.height - exports.PAGE.margin - bottomMm * MM;
}
async function renderJobCardPdf(out, jc, company) {
    applyLetterhead(DEFAULT_LETTERHEAD_TOP_MM, DEFAULT_LETTERHEAD_BOTTOM_MM);
    const doc = new pdfkit_1.default({
        size: 'A4',
        margins: { top: exports.FRAME.top, bottom: exports.PAGE.height - exports.FRAME.bottom, left: exports.PAGE.margin, right: exports.PAGE.margin },
    });
    registerArabicFonts(doc);
    (0, doc_layout_1.forceUppercasePdf)(doc);
    doc.pipe(out);
    let y = exports.FRAME.top;
    if (!company.hideDigitalHeader) {
        y = drawLetterhead(doc, y, company);
    }
    y = drawJobCardHeader(doc, y, jc);
    y = drawCustomerVehicle(doc, y, jc);
    y = drawChecklist(doc, y, jc);
    const footerH = 46;
    y = drawItemsTable(doc, y, jc, footerH);
    drawDamageReport(doc, y, jc, company, footerH);
    drawCompanyFooter(doc, company, footerH);
    doc.lineWidth(0.8).strokeColor('#000');
    doc.rect(exports.FRAME.left, exports.FRAME.top, exports.FRAME.width, exports.FRAME.bottom - exports.FRAME.top).stroke();
    doc.end();
}
function drawLetterhead(doc, y, company) {
    const h = 88;
    const colW = exports.FRAME.width / 3;
    const leftX = exports.FRAME.left;
    const centreX = exports.FRAME.left + colW;
    const rightX = exports.FRAME.left + colW * 2;
    const logoPath = resolveLogoPath(company.logo);
    const leftTextW = (logoPath ? colW - 92 : colW - 14);
    doc.fontSize(9).font('Helvetica').fillColor('#000');
    const leftLines = [];
    if (company.crNumber)
        leftLines.push(`C.R. No. ${company.crNumber}`);
    if (company.postalCode)
        leftLines.push(`Postal Code : ${company.postalCode}`);
    if (company.country)
        leftLines.push(company.country);
    if (company.gsm1)
        leftLines.push(`GSM : ${company.gsm1}`);
    if (company.gsm2)
        leftLines.push(`GSM : ${company.gsm2}`);
    leftLines.forEach((ln, i) => {
        doc.font('Helvetica');
        (0, doc_layout_1.drawFittedText)(doc, ln, leftX + 6, y + 8 + i * 11, leftTextW, 9, 6);
    });
    if (logoPath) {
        try {
            const logoSize = 76;
            doc.image(logoPath, centreX - logoSize - 8, y + 6, { fit: [logoSize, logoSize] });
        }
        catch {
        }
    }
    doc.font('Helvetica-Bold');
    centeredFitText(doc, company.name ?? 'KHATH ALSAHALA LLC', centreX, y + 10, colW, 15, 9);
    arTextCentered(doc, company.nameArabic ?? 'خط السهالة ش م م', centreX, y + 30, {
        width: colW,
        size: 14,
        bold: true,
    });
    doc.font('Helvetica');
    centeredFitText(doc, 'Repair, Polishing & Painting of Motor Vehicles', centreX, y + 50, colW, 8, 6);
    arTextCentered(doc, company.subtitleArabic ?? 'إصلاح وسمكرة ودهان المركبات', centreX, y + 60, {
        width: colW,
        size: 9,
    });
    const rightLines = [];
    if (company.crNumber)
        rightLines.push(`س.ت : ${arDigits(company.crNumber)}`);
    if (company.postalCode)
        rightLines.push(`الرمز البريدي : ${arDigits(company.postalCode)}`);
    if (company.country)
        rightLines.push('سلطنة عمان');
    if (company.gsm1)
        rightLines.push(`نقال : ${arDigits(company.gsm1)}`);
    if (company.gsm2)
        rightLines.push(`نقال : ${arDigits(company.gsm2)}`);
    rightLines.forEach((ln, i) => {
        arText(doc, ln, rightX + 6, y + 8 + i * 11, { width: colW - 12, size: 9 });
    });
    doc.fillColor('#000').lineWidth(0.5).strokeColor('#000');
    doc.moveTo(exports.FRAME.left, y + h).lineTo(exports.FRAME.right, y + h).stroke();
    return y + h;
}
function drawCompanyFooter(doc, company, footerH) {
    const top = exports.FRAME.bottom - footerH;
    doc.lineWidth(0.5).strokeColor('#000');
    doc.moveTo(exports.FRAME.left, top).lineTo(exports.FRAME.right, top).stroke();
    const halfW = exports.FRAME.width / 2;
    const leftX = exports.FRAME.left + 6;
    const rightX = exports.FRAME.left + halfW + 6;
    const engRegParts = [];
    if (company.crNumber)
        engRegParts.push(`C.R. NO : ${company.crNumber}`);
    if (company.poBox)
        engRegParts.push(`P.O.BOX : ${company.poBox}`);
    if (company.phone)
        engRegParts.push(`TEL : ${company.phone}`);
    else if (company.gsm1)
        engRegParts.push(`TEL : ${company.gsm1}`);
    doc.font('Helvetica').fontSize(8).fillColor('#000');
    (0, doc_layout_1.drawFittedText)(doc, engRegParts.join(' - '), leftX, top + 6, halfW - 12, 8, 6);
    const englishAddr = (company.address ?? '').replace(/\s*\n\s*/g, ', ').trim();
    if (englishAddr) {
        doc.font('Helvetica');
        (0, doc_layout_1.drawFittedText)(doc, `ADDRESS : ${englishAddr.toUpperCase()}`, leftX, top + 17, halfW - 12, 8, 6);
    }
    const arRegParts = [];
    if (company.crNumber)
        arRegParts.push(`س.ت : ${arDigits(company.crNumber)}`);
    if (company.poBox)
        arRegParts.push(`ص.ب : ${arDigits(company.poBox)}`);
    if (company.phone)
        arRegParts.push(`ت : ${arDigits(company.phone)}`);
    else if (company.gsm1)
        arRegParts.push(`ت : ${arDigits(company.gsm1)}`);
    arFit(doc, arRegParts.join('  -  '), rightX, top + 6, halfW - 12, 9, 6);
    const arabicAddr = (company.addressArabic ?? '').trim();
    if (arabicAddr) {
        arFit(doc, `العنوان : ${arabicAddr}`, rightX, top + 17, halfW - 12, 9, 6);
    }
}
function drawJobCardHeader(doc, y, jc) {
    const h = 32;
    const datesW = 170;
    const numberW = 220;
    doc.font('Helvetica-Bold').fontSize(11);
    doc.text(`Job Card No.  :  ${jc.number ?? ''}`, exports.FRAME.left + 6, y + 10, {
        width: numberW,
        lineBreak: false,
    });
    doc.font('Helvetica-Bold').fontSize(14);
    doc.text('JOB CARD', exports.FRAME.left + numberW, y + 8, {
        width: exports.FRAME.width - numberW - datesW,
        align: 'center',
        lineBreak: false,
    });
    doc.fontSize(10);
    const dateRow = (label, value, yy) => {
        doc.font('Helvetica-Bold');
        const lw = doc.widthOfString(label);
        doc.font('Helvetica');
        const vw = doc.widthOfString(value);
        const startX = exports.FRAME.right - 6 - (lw + vw);
        doc.font('Helvetica-Bold').text(label, startX, yy, { lineBreak: false });
        doc.font('Helvetica').text(value, startX + lw, yy, { lineBreak: false });
    };
    dateRow('Recd. Date :  ', (0, doc_layout_1.formatDateSlash)(jc.date ?? jc.createdAt), y + 5);
    dateRow('Del. Date :  ', (0, doc_layout_1.formatDateSlash)(jc.expectedDelivery ?? jc.closedAt), y + 17);
    doc.lineWidth(0.5).strokeColor('#000');
    doc.moveTo(exports.FRAME.left, y + h).lineTo(exports.FRAME.right, y + h).stroke();
    return y + h;
}
function drawCustomerVehicle(doc, y, jc) {
    const rowH = 14;
    const labelW = 110;
    const colW = exports.FRAME.width / 2;
    const rightX = exports.FRAME.left + colW;
    const claim = jc.insuranceClaim ?? null;
    const customer = jc.customer ?? {};
    const v = jc.vehicle ?? {};
    const ownerName = claim?.vehicleOwnerName ?? v.ownerName ?? '';
    const customerLabel = `${customer.name ?? ''}${customer.mobile ? ' / ' + customer.mobile : ''}`;
    const leftRows = [
        { label: 'Customer Name /Mob No.', value: customerLabel },
        { label: 'User', value: ownerName },
        { label: 'Chasis No.', value: v.chassisNumber ?? '' },
        { label: 'Engine No.', value: v.engineNumber ?? '' },
        { label: 'Make', value: v.make ?? '' },
    ];
    const rightRows = [
        { label: 'Reg. No.', value: v.plateNumber ?? '' },
        { label: 'Model', value: v.model ?? '' },
        { label: 'Year', value: String(v.year ?? '') },
        { label: 'K.M.', value: v.odometer != null ? String(v.odometer) : '' },
        { label: 'Claim No.', value: claim?.claimNumber ?? '' },
    ];
    const leftValueW = colW - labelW - 22;
    const rightValueW = colW - labelW - 22;
    doc.fontSize(9);
    leftRows.forEach((r, i) => {
        const yi = y + 5 + i * rowH;
        doc.font('Helvetica-Bold').text(r.label, exports.FRAME.left + 6, yi, { width: labelW, lineBreak: false });
        doc.font('Helvetica').text(':', exports.FRAME.left + 6 + labelW, yi, { width: 6, lineBreak: false });
        const txt = (0, doc_layout_1.truncateToWidth)(doc, r.value, leftValueW - 2);
        doc.text(txt, exports.FRAME.left + 6 + labelW + 8, yi, { width: leftValueW, lineBreak: false });
    });
    rightRows.forEach((r, i) => {
        const yi = y + 5 + i * rowH;
        doc.font('Helvetica-Bold').text(r.label, rightX + 6, yi, { width: labelW, lineBreak: false });
        doc.font('Helvetica').text(':', rightX + 6 + labelW, yi, { width: 6, lineBreak: false });
        const txt = (0, doc_layout_1.truncateToWidth)(doc, r.value, rightValueW - 2);
        doc.text(txt, rightX + 6 + labelW + 8, yi, { width: rightValueW, lineBreak: false });
    });
    const h = leftRows.length * rowH + 10;
    doc.lineWidth(0.5).strokeColor('#000');
    doc.moveTo(rightX, y).lineTo(rightX, y + h).stroke();
    doc.moveTo(exports.FRAME.left, y + h).lineTo(exports.FRAME.right, y + h).stroke();
    return y + h;
}
function drawChecklist(doc, y, jc) {
    const persisted = (jc.receptionChecklist ?? {});
    const items = [
        [
            { label: 'Jack', present: !!persisted.jack },
            { label: 'Tool Box', present: !!persisted.toolBox },
            { label: 'Sp. Wheel', present: !!persisted.spareWheel },
            { label: 'Wipers', present: !!persisted.wipers },
            { label: 'Cig. Lighter', present: !!persisted.lighter },
        ],
        [
            { label: 'Radio/Cass', present: !!persisted.radio },
            { label: 'Wheel Caps', present: !!persisted.wheelCaps },
            { label: 'Matting', present: !!persisted.matting },
            { label: 'Antenna', present: !!persisted.antenna },
        ],
    ];
    const rowH = 14;
    const titleW = 100;
    const jobTypeW = 130;
    const ynW = (exports.FRAME.width - titleW - jobTypeW) / 4;
    const h = rowH * 2 + 8;
    doc.fontSize(9).font('Helvetica-Bold');
    doc.text('Reception Checklist', exports.FRAME.left + 6, y + 4 + rowH / 2 - 4, {
        width: titleW - 12,
        lineBreak: false,
    });
    doc.font('Helvetica');
    items[0].forEach((it, cIdx) => {
        const cellX = cIdx < 4 ? exports.FRAME.left + titleW + cIdx * ynW : exports.FRAME.left + titleW + 4 * ynW;
        const cellW = cIdx < 4 ? ynW : jobTypeW;
        const cellY = y + 5;
        doc.text(it.label, cellX + 4, cellY, { width: cellW - 22, lineBreak: false });
        doc.text(it.present ? 'Y' : 'N', cellX + cellW - 18, cellY, {
            width: 14,
            align: 'center',
            lineBreak: false,
        });
    });
    items[1].forEach((it, cIdx) => {
        const cellX = exports.FRAME.left + titleW + cIdx * ynW;
        const cellY = y + 5 + rowH;
        doc.text(it.label, cellX + 4, cellY, { width: ynW - 22, lineBreak: false });
        doc.text(it.present ? 'Y' : 'N', cellX + ynW - 18, cellY, {
            width: 14,
            align: 'center',
            lineBreak: false,
        });
    });
    const jobTypeX = exports.FRAME.left + titleW + 4 * ynW;
    const jobTypeY = y + 5 + rowH;
    const jobTypeLabelW = 56;
    doc.font('Helvetica-Bold').text('Job Type', jobTypeX + 4, jobTypeY, {
        width: jobTypeLabelW - 4,
        lineBreak: false,
    });
    const jobTypeText = jc.jobType
        ?? jc.insuranceClaim?.insuranceCompany?.alias
        ?? (jc.insuranceClaim ? 'INSURANCE' : 'WORKSHOP');
    doc.font('Helvetica');
    const jobTypeTextW = jobTypeW - jobTypeLabelW - 8;
    const truncated = (0, doc_layout_1.truncateToWidth)(doc, jobTypeText, jobTypeTextW - 2);
    doc.text(truncated, jobTypeX + jobTypeLabelW, jobTypeY, {
        width: jobTypeTextW,
        lineBreak: false,
    });
    doc.lineWidth(0.5).strokeColor('#000');
    doc.moveTo(exports.FRAME.left, y + h).lineTo(exports.FRAME.right, y + h).stroke();
    doc.moveTo(exports.FRAME.left + titleW, y).lineTo(exports.FRAME.left + titleW, y + h).stroke();
    return y + h;
}
function drawItemsTable(doc, y, jc, footerH = 0) {
    const cols = {
        sn: { x: exports.FRAME.left, w: 30, label: 'S.N.', align: 'left' },
        name: { x: 0, w: 0, label: 'Service Requested', align: 'left' },
        qty: { x: 0, w: 60, label: 'Qty.', align: 'right' },
        unit: { x: 0, w: 50, label: 'Unit', align: 'center' },
        amount: { x: 0, w: 90, label: 'Estimate R.O.', align: 'right' },
    };
    cols.name.w = exports.FRAME.width - cols.sn.w - cols.qty.w - cols.unit.w - cols.amount.w;
    cols.name.x = cols.sn.x + cols.sn.w;
    cols.qty.x = cols.name.x + cols.name.w;
    cols.unit.x = cols.qty.x + cols.qty.w;
    cols.amount.x = cols.unit.x + cols.unit.w;
    const headerH = 18;
    const rowH = 12;
    doc.fontSize(10).font('Helvetica-Bold');
    for (const c of [cols.sn, cols.name, cols.qty, cols.unit, cols.amount]) {
        doc.text(c.label, c.x + 4, y + 4, {
            width: c.w - 8,
            align: c.align === 'center' ? 'center' : c.align,
            lineBreak: false,
        });
    }
    doc.lineWidth(0.5).strokeColor('#000');
    doc.moveTo(exports.FRAME.left, y + headerH).lineTo(exports.FRAME.right, y + headerH).stroke();
    const groups = groupItems(jc.items ?? []);
    const damageBlockH = 250;
    const grandTotalH = 22;
    const detailRowH = 10;
    const tableBottom = exports.FRAME.bottom - footerH - damageBlockH - grandTotalH;
    const nameTextW = cols.name.w - 8;
    doc.font('Helvetica').fontSize(10);
    let cy = y + headerH + 4;
    groups.forEach((g, i) => {
        if (cy > tableBottom - rowH)
            return;
        doc.font('Helvetica-Bold');
        doc.text(`${i + 1}.`, cols.sn.x + 4, cy, { width: cols.sn.w - 8, align: 'right', lineBreak: false });
        doc.text(g.label, cols.name.x + 4, cy, { width: nameTextW, lineBreak: false });
        doc.font('Helvetica');
        doc.text((0, doc_layout_1.fmt3)(g.qty), cols.qty.x + 4, cy, { width: cols.qty.w - 8, align: 'right', lineBreak: false });
        doc.text('---', cols.unit.x, cy, { width: cols.unit.w, align: 'center', lineBreak: false });
        doc.text((0, doc_layout_1.fmt3)(g.amount), cols.amount.x + 4, cy, { width: cols.amount.w - 8, align: 'right', lineBreak: false });
        cy += rowH;
        doc.fontSize(9);
        for (const d of g.details) {
            if (cy > tableBottom - detailRowH)
                break;
            const txt = (0, doc_layout_1.truncateToWidth)(doc, d, nameTextW - 2);
            doc.text(txt, cols.name.x + 4, cy, { width: nameTextW, lineBreak: false });
            cy += detailRowH;
        }
        doc.fontSize(10);
    });
    const verticalBottom = tableBottom + grandTotalH;
    doc.lineWidth(0.5).strokeColor('#000');
    for (const c of [cols.name, cols.qty, cols.unit, cols.amount]) {
        doc.moveTo(c.x, y).lineTo(c.x, verticalBottom).stroke();
    }
    const totalQty = groups.reduce((acc, g) => acc + g.qty, 0);
    const grand = Number(jc.grandTotal ?? groups.reduce((acc, g) => acc + g.amount, 0));
    doc.moveTo(exports.FRAME.left, tableBottom).lineTo(exports.FRAME.right, tableBottom).stroke();
    doc.font('Helvetica-Bold').fontSize(11);
    doc.text('Grand Total', cols.name.x + 4, tableBottom + 6, {
        width: cols.name.w - 8,
        align: 'right',
        lineBreak: false,
    });
    doc.text((0, doc_layout_1.fmt3)(totalQty), cols.qty.x + 4, tableBottom + 6, {
        width: cols.qty.w - 8,
        align: 'right',
        lineBreak: false,
    });
    doc.text('N.A.', cols.unit.x, tableBottom + 6, { width: cols.unit.w, align: 'center', lineBreak: false });
    doc.text((0, doc_layout_1.fmt3)(grand), cols.amount.x + 4, tableBottom + 6, {
        width: cols.amount.w - 8,
        align: 'right',
        lineBreak: false,
    });
    doc.moveTo(exports.FRAME.left, verticalBottom).lineTo(exports.FRAME.right, verticalBottom).stroke();
    return verticalBottom;
}
function drawDamageReport(doc, y, jc, company, footerH = 0) {
    const blockTop = y;
    const blockBottom = exports.FRAME.bottom - footerH;
    doc.font('Helvetica-Bold').fontSize(13);
    doc.text('BODY DAMAGE REPORT', exports.FRAME.left + 8, blockTop + 6, {
        width: exports.FRAME.width * 0.55,
        lineBreak: false,
    });
    doc.fontSize(10);
    doc.text("SERVICE ADVISOR'S NAME", exports.FRAME.right - 180, blockTop + 8, {
        width: 170,
        align: 'right',
        lineBreak: false,
    });
    doc.lineWidth(0.5).strokeColor('#000');
    doc.moveTo(exports.FRAME.left, blockTop + 24).lineTo(exports.FRAME.right, blockTop + 24).stroke();
    const diagramTop = blockTop + 28;
    const diagramH = blockBottom - diagramTop - 6;
    const diagramW = exports.FRAME.width * 0.45;
    const diagramX = exports.FRAME.left + 6;
    drawCarDiagram(doc, diagramX, diagramTop, diagramW, diagramH);
    const textX = exports.FRAME.left + exports.FRAME.width * 0.46;
    const textW = exports.FRAME.right - textX - 6;
    doc.font('Helvetica').fontSize(7.5).fillColor('#000');
    const companyName = company.name ?? 'the company';
    const authorisation = 'I hereby authorise the above repair work to be done with necessary materials and grant ' +
        'your employees permission to drive the above vehicle on the roads, and accept your terms ' +
        'and conditions for any work carried out in your workshop, details for which are provided ' +
        'on the invoice for this work, a copy of which is available on request. ' +
        `I also confirm that I have removed all items of value from the above vehicle and accept that ${companyName} ` +
        'will not be held responsible for any subsequent loss.';
    doc.text(authorisation, textX, diagramTop + 4, { width: textW });
    let cy = doc.y + 6;
    const arHeading = 'الشروط والأحكام';
    const arabicTerms = 'أقرّ بالموافقة على إجراء أعمال الإصلاح المذكورة أعلاه باستخدام المواد اللازمة، ' +
        'وأمنح موظفيكم الإذن بقيادة المركبة على الطرق، وأقبل الشروط والأحكام الخاصة بأي ' +
        'عمل يُنفَّذ في الورشة والمبيّنة في الفاتورة وتتوفّر نسخة منها عند الطلب. كما أؤكّد ' +
        `أنني أزلت جميع الأشياء الثمينة من المركبة، وأن ${company.nameArabic ?? 'الشركة'} ` +
        'غير مسؤولة عن أي فقدان لاحق.';
    arText(doc, arHeading, textX, cy, { width: textW, size: 9, bold: true });
    cy += 13;
    cy = drawArabicParagraph(doc, arabicTerms, textX, cy, textW, { size: 8, lineGap: 2.5 });
    doc.font('Helvetica').strokeColor('#000');
    const sigY = Math.max(cy + 8, blockBottom - 14);
    doc.moveTo(textX, sigY).lineTo(textX + textW, sigY).stroke();
    doc.fontSize(8).text(`Customer Sign. :  ${jc.customerSignedAt ? (0, doc_layout_1.formatDateSlash)(jc.customerSignedAt) : ''}`, textX, sigY + 2, { width: textW, lineBreak: false });
}
function drawArabicParagraph(doc, text, x, y, width, opts = {}) {
    const size = opts.size ?? 8;
    doc.font(opts.bold ? FONT_AR_BOLD : FONT_AR).fontSize(size);
    const lineH = size + (opts.lineGap ?? 3);
    const widthOf = (s) => doc.widthOfString(arabicVisual(s));
    const words = String(text).trim().split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = '';
    for (const w of words) {
        const cand = cur ? `${cur} ${w}` : w;
        if (cur && widthOf(cand) > width) {
            lines.push(cur);
            cur = w;
        }
        else
            cur = cand;
    }
    if (cur)
        lines.push(cur);
    lines.forEach((ln, i) => {
        doc.text(arabicVisual(ln), x, y + i * lineH, {
            width,
            align: 'right',
            lineBreak: false,
        });
    });
    return y + lines.length * lineH;
}
function drawCarDiagram(doc, x, y, w, h) {
    doc.lineWidth(0.7).strokeColor('#000').fillColor('#000');
    const padX = 38;
    const padY = 8;
    const availW = w - padX * 2;
    const availH = h - padY * 2;
    let carW = availW;
    let carH = carW / 1.6;
    if (carH > availH) {
        carH = availH;
        carW = carH * 1.6;
    }
    const carX = x + (w - carW) / 2;
    const carY = y + (h - carH) / 2;
    const px = (fx) => carX + carW * fx;
    const py = (fy) => carY + carH * fy;
    doc.moveTo(px(0.02), py(0.18));
    doc.bezierCurveTo(px(-0.02), py(0.35), px(-0.02), py(0.65), px(0.02), py(0.82));
    doc.lineTo(px(0.12), py(0.94));
    doc.bezierCurveTo(px(0.18), py(1.0), px(0.30), py(1.0), px(0.36), py(0.94));
    doc.lineTo(px(0.62), py(0.94));
    doc.bezierCurveTo(px(0.70), py(1.0), px(0.82), py(1.0), px(0.88), py(0.94));
    doc.lineTo(px(0.96), py(0.82));
    doc.bezierCurveTo(px(1.02), py(0.65), px(1.02), py(0.35), px(0.96), py(0.18));
    doc.lineTo(px(0.88), py(0.06));
    doc.bezierCurveTo(px(0.82), py(0.0), px(0.70), py(0.0), px(0.62), py(0.06));
    doc.lineTo(px(0.36), py(0.06));
    doc.bezierCurveTo(px(0.30), py(0.0), px(0.18), py(0.0), px(0.12), py(0.06));
    doc.lineTo(px(0.02), py(0.18));
    doc.stroke();
    doc.moveTo(px(0.60), py(0.22));
    doc.lineTo(px(0.60), py(0.78));
    doc.lineTo(px(0.70), py(0.72));
    doc.lineTo(px(0.70), py(0.28));
    doc.closePath().stroke();
    doc.moveTo(px(0.30), py(0.28));
    doc.lineTo(px(0.30), py(0.72));
    doc.lineTo(px(0.40), py(0.78));
    doc.lineTo(px(0.40), py(0.22));
    doc.closePath().stroke();
    doc.rect(px(0.40), py(0.22), carW * 0.20, carH * 0.56).stroke();
    doc.moveTo(px(0.50), py(0.22)).lineTo(px(0.50), py(0.78)).stroke();
    doc.moveTo(px(0.50), py(0.06)).lineTo(px(0.50), py(0.22)).stroke();
    doc.moveTo(px(0.50), py(0.78)).lineTo(px(0.50), py(0.94)).stroke();
    const wheel = (fx, fy) => {
        doc.roundedRect(px(fx), py(fy), carW * 0.10, carH * 0.06, 1.5).fill('#222');
    };
    wheel(0.18, 0.02);
    wheel(0.70, 0.02);
    wheel(0.18, 0.92);
    wheel(0.70, 0.92);
    doc.fillColor('#000');
    doc.lineWidth(0.6);
    doc.moveTo(px(0.68), py(0.04)).lineTo(px(0.70), py(0.0)).lineTo(px(0.72), py(0.04)).stroke();
    doc.moveTo(px(0.68), py(0.96)).lineTo(px(0.70), py(1.0)).lineTo(px(0.72), py(0.96)).stroke();
    doc.ellipse(px(0.92), py(0.30), carW * 0.018, carH * 0.05).stroke();
    doc.ellipse(px(0.92), py(0.70), carW * 0.018, carH * 0.05).stroke();
    doc.rect(px(0.04), py(0.22), carW * 0.025, carH * 0.16).stroke();
    doc.rect(px(0.04), py(0.62), carW * 0.025, carH * 0.16).stroke();
    doc.font('Helvetica').fontSize(6).fillColor('#000');
    const inside = (text, fx, fy, fw = 0.18) => {
        doc.text(text, px(fx - fw / 2), py(fy) - 3, {
            width: carW * fw,
            align: 'center',
            lineBreak: false,
        });
    };
    inside('BONNET', 0.80, 0.50, 0.20);
    inside('ROOF', 0.50, 0.50, 0.14);
    inside('BOOT', 0.18, 0.50, 0.22);
    inside('DOOR', 0.44, 0.14, 0.16);
    inside('DOOR', 0.56, 0.14, 0.16);
    inside('DOOR', 0.44, 0.86, 0.16);
    inside('DOOR', 0.56, 0.86, 0.16);
    doc.fontSize(7);
    doc.text('REAR\nBUMPER', x, py(0.5) - 8, {
        width: padX - 4, align: 'center',
    });
    doc.text('FRONT\nBUMPER', carX + carW + 4, py(0.5) - 8, {
        width: padX - 4, align: 'center',
    });
}
function groupItems(items) {
    const GROUPS = [
        { key: 'labour', label: 'LABOUR CHARGES', types: ['LABOUR'] },
        { key: 'parts', label: 'SPARE PARTS', types: ['SPARE_PART'] },
        { key: 'paint', label: 'PAINT MATERIALS', types: ['PAINT_MATERIAL'] },
        { key: 'cons', label: 'CONSUMABLES', types: ['CONSUMABLE'] },
        { key: 'service', label: 'SERVICES', types: ['SERVICE'] },
    ];
    const buckets = new Map();
    for (const g of GROUPS)
        buckets.set(g.key, { label: g.label, qty: 0, amount: 0, details: [] });
    for (const it of items) {
        const group = GROUPS.find((g) => g.types.includes(it.type));
        const bucket = group ? buckets.get(group.key) : (() => {
            const k = `other-${it.id ?? it.name}`;
            if (!buckets.has(k))
                buckets.set(k, { label: it.name || 'OTHER', qty: 0, amount: 0, details: [] });
            return buckets.get(k);
        })();
        bucket.qty += Number(it.quantity ?? 0);
        bucket.amount += Number(it.amount ?? 0);
        if (group && it.name)
            bucket.details.push(String(it.name));
    }
    return [...buckets.values()].filter((b) => b.qty > 0 || b.amount > 0 || b.details.length > 0);
}
//# sourceMappingURL=job-card.pdf.js.map