import type { Writable } from 'stream';
import { renderBorderedDoc, Company } from '../../common/pdf/doc-layout';
import { mapDocItems, resolveCustomerForDoc, pickVatPercent } from '../quotations/quotation.pdf';

/**
 * Invoice PDF — bordered-table layout matching the reference SI-2026-0001:
 *   Title:        TAX INVOICE / PROFORMA INVOICE / …
 *   Header No:    Invoice No.
 *   Totals shown: Total, Discount, VAT @ X%, Grand Total (Rounded Off when non-zero)
 *   Includes the Vehicle Delivered row when available.
 */
export async function renderInvoicePdf(
  out: Writable,
  inv: any,
  company: Company,
): Promise<void> {
  const { customer, claim } = resolveCustomerForDoc(inv);
  const items = mapDocItems(inv.items);

  const subTotal = Number(inv.subTotal ?? 0);
  const discount = Number(inv.discount ?? 0);
  const vatTotal = Number(inv.vatTotal ?? 0);
  const roundOff = Number(inv.roundOff ?? 0);
  const grandTotal = Number(inv.grandTotal ?? 0);

  // Effective VAT% — display the prevailing rate when uniform, fall back to back-computed.
  const vatPercent = pickVatPercent(inv.items, subTotal - discount, vatTotal);

  const totals: Array<{ label: string; value: number | string; bold?: boolean }> = [
    { label: 'Total', value: subTotal },
    { label: 'Discount', value: discount },
    { label: `VAT @ ${vatPercent.toFixed(2)}%`, value: vatTotal },
  ];
  if (roundOff !== 0) totals.push({ label: 'Rounded Off (-)', value: roundOff });
  totals.push({ label: 'Grand Total', value: grandTotal, bold: true });

  await renderBorderedDoc(out, {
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

function invoiceTitle(t: string): string {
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
