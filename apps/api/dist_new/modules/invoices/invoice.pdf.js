"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderInvoicePdf = renderInvoicePdf;
const doc_layout_1 = require("../../common/pdf/doc-layout");
const quotation_pdf_1 = require("../quotations/quotation.pdf");
async function renderInvoicePdf(out, inv, company) {
    const { customer, claim } = (0, quotation_pdf_1.resolveCustomerForDoc)(inv);
    const items = (0, quotation_pdf_1.mapDocItems)(inv.items);
    const subTotal = Number(inv.subTotal ?? 0);
    const discount = Number(inv.discount ?? 0);
    const vatTotal = Number(inv.vatTotal ?? 0);
    const roundOff = Number(inv.roundOff ?? 0);
    const grandTotal = Number(inv.grandTotal ?? 0);
    const vatPercent = (0, quotation_pdf_1.pickVatPercent)(inv.items, subTotal - discount, vatTotal);
    const totals = [
        { label: 'Total', value: subTotal },
        { label: 'Discount', value: discount },
        { label: `VAT @ ${vatPercent.toFixed(2)}%`, value: vatTotal },
    ];
    if (roundOff !== 0)
        totals.push({ label: 'Rounded Off (-)', value: roundOff });
    totals.push({ label: 'Grand Total', value: grandTotal, bold: true });
    await (0, doc_layout_1.renderBorderedDoc)(out, {
        title: invoiceTitle(inv.type),
        numberLabel: 'Invoice No.',
        number: inv.number,
        date: inv.date ?? inv.createdAt,
        claimNumber: claim?.claimNumber ?? null,
        company,
        to: customer,
        vehicle: {
            make: inv.vehicle?.make,
            model: inv.vehicle?.model,
            year: inv.vehicle?.year,
            plateNumber: inv.vehicle?.plateNumber,
            receivedAt: inv.vehicleReceivedAt ?? inv.vehicle?.receivedAt,
            deliveredAt: inv.vehicleDeliveredAt ?? inv.vehicle?.deliveredAt,
        },
        showDelivered: true,
        items,
        totals,
        grandTotal,
        footerSignLabel: 'Sign & Stamp',
    });
}
function invoiceTitle(t) {
    switch (t) {
        case 'TAX_INVOICE':
        case 'INSURANCE_INVOICE':
            return 'TAX INVOICE';
        case 'PROFORMA_INVOICE':
            return 'PROFORMA INVOICE';
        case 'WALK_IN_INVOICE':
            return 'CASH INVOICE';
        case 'SALVAGE_INVOICE':
            return 'SALVAGE INVOICE';
        case 'SALES_INVOICE':
            return 'SALES INVOICE';
        default:
            return 'INVOICE';
    }
}
//# sourceMappingURL=invoice.pdf.js.map