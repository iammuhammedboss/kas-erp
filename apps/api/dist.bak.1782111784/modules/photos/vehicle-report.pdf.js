"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderVehicleReportPdf = renderVehicleReportPdf;
const pdfkit_1 = __importDefault(require("pdfkit"));
const doc_layout_1 = require("../../common/pdf/doc-layout");
const job_card_pdf_1 = require("../job-cards/job-card.pdf");
function prettyCategory(c) {
    if (!c)
        return 'PHOTO';
    return c
        .split('_')
        .map((w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w))
        .join(' ');
}
async function renderVehicleReportPdf(out, vehicle, photos, company, opts = {}) {
    (0, job_card_pdf_1.applyLetterhead)(0, 0);
    const doc = new pdfkit_1.default({
        size: 'A4',
        margins: { top: job_card_pdf_1.FRAME.top, bottom: job_card_pdf_1.PAGE.height - job_card_pdf_1.FRAME.bottom, left: job_card_pdf_1.PAGE.margin, right: job_card_pdf_1.PAGE.margin },
    });
    (0, job_card_pdf_1.registerArabicFonts)(doc);
    (0, doc_layout_1.forceUppercasePdf)(doc);
    doc.pipe(out);
    const title = (opts.title?.trim() || 'VEHICLE INSPECTION REPORT').toUpperCase();
    const footerH = 46;
    const cols = 2;
    const gap = 12;
    const cellW = (job_card_pdf_1.FRAME.width - gap) / cols;
    const imgH = 196;
    const capH = 16;
    const rowH = imgH + capH + gap;
    const gridBottom = job_card_pdf_1.FRAME.bottom - footerH - 4;
    let pageStarted = false;
    const startPage = () => {
        if (pageStarted)
            doc.addPage();
        pageStarted = true;
        let y = job_card_pdf_1.FRAME.top;
        if (!company.hideDigitalHeader)
            y = (0, job_card_pdf_1.drawLetterhead)(doc, y, company);
        y = drawReportHeader(doc, y, title, vehicle, opts.date);
        return y + 6;
    };
    const endPage = () => {
        (0, job_card_pdf_1.drawCompanyFooter)(doc, company, footerH);
        doc.lineWidth(0.8).strokeColor('#000');
        doc.rect(job_card_pdf_1.FRAME.left, job_card_pdf_1.FRAME.top, job_card_pdf_1.FRAME.width, job_card_pdf_1.FRAME.bottom - job_card_pdf_1.FRAME.top).stroke();
    };
    let rowTop = startPage();
    if (!photos.length) {
        doc.font('Helvetica').fontSize(12).fillColor('#000');
        doc.text('No images uploaded for this vehicle.', job_card_pdf_1.FRAME.left, rowTop + 24, {
            width: job_card_pdf_1.FRAME.width,
            align: 'center',
            lineBreak: false,
        });
        endPage();
        doc.end();
        return;
    }
    let col = 0;
    for (const p of photos) {
        if (rowTop + imgH + capH > gridBottom) {
            endPage();
            rowTop = startPage();
            col = 0;
        }
        const x = job_card_pdf_1.FRAME.left + col * (cellW + gap);
        doc.lineWidth(0.5).strokeColor('#bbbbbb');
        doc.rect(x, rowTop, cellW, imgH).stroke();
        const abs = (0, job_card_pdf_1.resolveLogoPath)(p.fileUrl ?? p.previewUrl ?? undefined);
        if (abs) {
            try {
                doc.image(abs, x + 3, rowTop + 3, { fit: [cellW - 6, imgH - 6], align: 'center', valign: 'center' });
            }
            catch {
            }
        }
        doc.font('Helvetica-Bold').fontSize(9).fillColor('#000');
        const caption = `${prettyCategory(p.category)}${p.notes ? ' — ' + p.notes : ''}`;
        doc.text((0, doc_layout_1.truncateToWidth)(doc, caption, cellW - 6), x + 3, rowTop + imgH + 3, {
            width: cellW - 6,
            align: 'center',
            lineBreak: false,
        });
        col += 1;
        if (col === cols) {
            col = 0;
            rowTop += rowH;
        }
    }
    endPage();
    doc.end();
}
function drawReportHeader(doc, y, title, v, date) {
    const barH = 26;
    const sideW = 150;
    doc.fontSize(10);
    doc.font('Helvetica-Bold').text(v.code ?? '', job_card_pdf_1.FRAME.left + 6, y + 8, { width: sideW, lineBreak: false });
    doc.font('Helvetica-Bold').fontSize(14);
    doc.text(title, job_card_pdf_1.FRAME.left + sideW, y + 6, {
        width: job_card_pdf_1.FRAME.width - sideW * 2,
        align: 'center',
        lineBreak: false,
    });
    doc.font('Helvetica').fontSize(10);
    const dateStr = `Date : ${(0, doc_layout_1.formatDateSlash)(date ?? new Date())}`;
    doc.text(dateStr, job_card_pdf_1.FRAME.right - sideW - 6, y + 8, { width: sideW, align: 'right', lineBreak: false });
    doc.lineWidth(0.5).strokeColor('#000');
    doc.moveTo(job_card_pdf_1.FRAME.left, y + barH).lineTo(job_card_pdf_1.FRAME.right, y + barH).stroke();
    y += barH;
    const rowH = 14;
    const labelW = 92;
    const colW = job_card_pdf_1.FRAME.width / 2;
    const rightX = job_card_pdf_1.FRAME.left + colW;
    const ownerLabel = v.customer?.name ? 'Customer' : 'Owner';
    const leftRows = [
        [ownerLabel, v.customer?.name ?? v.ownerName ?? ''],
        ['Make / Model', [v.make, v.model].filter(Boolean).join(' ')],
        ['Chassis No.', v.chassisNumber ?? ''],
    ];
    const rightRows = [
        ['Reg. No.', v.plateNumber ?? ''],
        ['Year', v.year != null ? String(v.year) : ''],
        ['Colour', v.color ?? ''],
    ];
    const draw = (rows, baseX) => {
        const valueW = colW - labelW - 22;
        rows.forEach(([label, value], i) => {
            const yi = y + 5 + i * rowH;
            doc.fontSize(9).font('Helvetica-Bold').text(label, baseX + 6, yi, { width: labelW, lineBreak: false });
            doc.text(':', baseX + 6 + labelW, yi, { width: 6, lineBreak: false });
            doc.font('Helvetica');
            doc.text((0, doc_layout_1.truncateToWidth)(doc, value, valueW - 2), baseX + 6 + labelW + 8, yi, {
                width: valueW,
                lineBreak: false,
            });
        });
    };
    draw(leftRows, job_card_pdf_1.FRAME.left);
    draw(rightRows, rightX);
    const h = Math.max(leftRows.length, rightRows.length) * rowH + 10;
    doc.lineWidth(0.5).strokeColor('#000');
    doc.moveTo(rightX, y).lineTo(rightX, y + h).stroke();
    doc.moveTo(job_card_pdf_1.FRAME.left, y + h).lineTo(job_card_pdf_1.FRAME.right, y + h).stroke();
    return y + h;
}
//# sourceMappingURL=vehicle-report.pdf.js.map