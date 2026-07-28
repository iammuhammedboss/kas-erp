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
exports.renderInvoicePdf = renderInvoicePdf;
const pdfkit_1 = __importDefault(require("pdfkit"));
const QRCode = __importStar(require("qrcode"));
async function renderInvoicePdf(out, inv, company) {
    const doc = new pdfkit_1.default({ size: 'A4', margin: 36 });
    doc.pipe(out);
    doc.fontSize(18).text(company.name ?? 'Garage', { align: 'left' });
    doc.fontSize(9);
    if (company.address)
        doc.text(company.address);
    if (company.phone)
        doc.text(`Phone: ${company.phone}`);
    if (company.vatin)
        doc.text(`VATIN: ${company.vatin}`);
    doc.moveDown();
    doc.fontSize(14).text(invoiceTitle(inv.type), { align: 'right' });
    doc.fontSize(9).text(`No: ${inv.number}`, { align: 'right' });
    doc.text(`Date: ${new Date(inv.date).toLocaleDateString('en-OM')}`, { align: 'right' });
    if (inv.qrPayload || inv.number) {
        const qrSvg = await QRCode.toDataURL(`INV:${inv.number}`);
        const data = qrSvg.split(',')[1];
        if (data)
            doc.image(Buffer.from(data, 'base64'), doc.page.width - 110, 130, { width: 70 });
    }
    doc.moveDown(2);
    doc.fontSize(10).text('Bill to:', { underline: true });
    doc.fontSize(10).text(inv.customer?.name ?? '');
    if (inv.customer?.address)
        doc.text(inv.customer.address);
    if (inv.customer?.vatin)
        doc.text(`VATIN: ${inv.customer.vatin}`);
    if (inv.vehicle) {
        doc.moveDown(0.5);
        doc.text(`Vehicle: ${inv.vehicle.plateNumber} — ${inv.vehicle.make} ${inv.vehicle.model}`);
    }
    if (inv.insuranceClaim?.claimNumber) {
        doc.text(`Claim: ${inv.insuranceClaim.claimNumber}`);
    }
    doc.moveDown();
    const cols = { name: 36, qty: 320, rate: 380, vat: 440, amt: 500 };
    doc.fontSize(10).text('Item', cols.name, doc.y, { continued: true })
        .text('Qty', cols.qty - cols.name, undefined, { continued: true })
        .text('Rate', cols.rate - cols.qty, undefined, { continued: true })
        .text('VAT%', cols.vat - cols.rate, undefined, { continued: true })
        .text('Amount', cols.amt - cols.vat);
    doc.moveTo(36, doc.y).lineTo(560, doc.y).stroke();
    for (const it of inv.items) {
        doc.fontSize(9);
        doc.text(it.name, cols.name, doc.y + 4, { width: 280 });
        const yLine = doc.y - 12;
        doc.text(String(it.quantity), cols.qty, yLine);
        doc.text(String(it.rate), cols.rate, yLine);
        doc.text(String(it.vatPercent), cols.vat, yLine);
        doc.text(Number(it.amount).toFixed(3), cols.amt, yLine);
        doc.moveDown(0.5);
    }
    doc.moveDown(2);
    doc.fontSize(10);
    doc.text(`Sub-total: ${Number(inv.subTotal).toFixed(3)} OMR`, { align: 'right' });
    doc.text(`VAT: ${Number(inv.vatTotal).toFixed(3)} OMR`, { align: 'right' });
    if (Number(inv.discount) > 0)
        doc.text(`Discount: ${Number(inv.discount).toFixed(3)} OMR`, { align: 'right' });
    if (Number(inv.roundOff) !== 0)
        doc.text(`Round-off: ${Number(inv.roundOff).toFixed(3)} OMR`, { align: 'right' });
    doc.fontSize(12).text(`Grand total: ${Number(inv.grandTotal).toFixed(3)} OMR`, { align: 'right' });
    doc.end();
}
function invoiceTitle(t) {
    switch (t) {
        case 'TAX_INVOICE': return 'Tax Invoice';
        case 'PROFORMA_INVOICE': return 'Proforma Invoice';
        case 'INSURANCE_INVOICE': return 'Insurance Invoice';
        case 'WALK_IN_INVOICE': return 'Cash Invoice';
        case 'SALVAGE_INVOICE': return 'Salvage Invoice';
        default: return 'Invoice';
    }
}
//# sourceMappingURL=invoice.pdf.js.map