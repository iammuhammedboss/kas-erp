import type { Writable } from 'stream';
import { renderBorderedDoc, Company, DocLineItem, groupLineItemsByCategory } from '../../common/pdf/doc-layout';

/**
 * Quotation PDF — bordered-table layout matching the reference SQ-2026-0001:
 *   Title:        QUOTATION
 *   Header No:    Quotation No.
 *   Totals shown: Total, Discount, [VAT @ X% when applicable], Rounded Off (-), Grand Total
 *   No Vehicle Delivered. The VAT line is shown only when the quotation carries
 *   VAT, so VAT-free quotes still match the reference exactly while VAT-bearing
 *   quotes stay internally consistent (Total + VAT = Grand Total).
 */
export async function renderQuotationPdf(
  out: Writable,
  q: any,
  company: Company,
): Promise<void> {
  const { customer, insurer, claim } = resolveCustomerForDoc(q);
  const items = mapDocItems(q.items);

  // Insurance customers don't have their own delivery date; quotation never shows it anyway.
  const total = Number(q.subTotal ?? 0);
  const discount = Number(q.discount ?? 0);
  const vatTotal = Number(q.vatTotal ?? 0);
  const roundOff = Number(q.roundOff ?? 0);
  const grandTotal = Number(q.grandTotal ?? 0);
  const vatPercent = pickVatPercent(q.items, total - discount, vatTotal);

  const totals: Array<{ label: string; value: number | string; bold?: boolean }> = [
    { label: 'Total', value: total },
    { label: 'Discount', value: discount },
  ];
  if (vatTotal !== 0) totals.push({ label: `VAT @ ${vatPercent.toFixed(2)}%`, value: vatTotal });
  totals.push({ label: 'Rounded Off (-)', value: roundOff });
  totals.push({ label: 'Grand Total', value: grandTotal, bold: true });

  await renderBorderedDoc(out, {
    title: 'QUOTATION',
    numberLabel: 'Quotation No.',
    number: q.number,
    date: q.date ?? q.createdAt,
    claimNumber: claim?.claimNumber ?? null,
    company,
    to: customer,
    vehicle: {
      make: q.vehicle?.make,
      model: q.vehicle?.model,
      year: q.vehicle?.year,
      plateNumber: q.vehicle?.plateNumber,
      receivedAt: q.vehicleReceivedAt ?? q.vehicle?.receivedAt,
    },
    showDelivered: false,
    items,
    totals,
    grandTotal,
    footerSignLabel: 'Sign & Stamp',
  });

  // Insurer is unused in the bordered layout but kept here so future renderers
  // (e.g. dual-language) can pick it up without re-wiring the controller.
  void insurer;
}

/**
 * Determine the VAT% to print. When every line shares one rate, show it
 * exactly; otherwise back-compute the effective rate from the VAT amount over
 * the taxable base. Shared by the invoice and quotation renderers.
 */
export function pickVatPercent(items: any[] | undefined, taxBase: number, vatTotal: number): number {
  if (Array.isArray(items) && items.length) {
    const pcts = new Set(items.map((it) => Number(it.vatPercent ?? 0)));
    if (pcts.size === 1) return Number([...pcts][0]);
  }
  if (taxBase > 0) return (vatTotal / taxBase) * 100;
  return 0;
}

/**
 * Map line items into the grouped-by-type display the reference uses:
 *   1. LABOUR CHARGES   (sub-lines = each labour line name)
 *   2. SPARE PARTS      (sub-lines = each spare line name)
 *   3. PAINT MATERIALS  ...
 * Amount column shows the sum per group.
 */
export function mapDocItems(items: any[] | undefined | null): DocLineItem[] {
  return groupLineItemsByCategory(items).map((b) => ({
    name: b.label,
    details: b.details,
    amount: b.amount,
  }));
}

interface CustomerForDoc {
  lines: string[];
  vatin?: string;
  user?: string;
}

export function resolveCustomerForDoc(doc: any): {
  customer: CustomerForDoc;
  insurer: any;
  claim: any;
} {
  const claim = doc.insuranceClaim ?? null;
  const insurer = claim?.insuranceCompany ?? null;
  // If the insurance claim names a company with at least a name, the "To"
  // block addresses the insurer and the "User" row carries the actual owner.
  // Fall back to the document's own customer when the insurer record is empty.
  if (insurer && insurer.name) {
    const splitAddress = (insurer.address ?? '').split(/\r?\n/).filter(Boolean);
    return {
      customer: {
        lines: [insurer.name, ...splitAddress],
        vatin: insurer.vatin ?? undefined,
        user: claim?.vehicleOwnerName ?? doc.vehicle?.ownerName ?? undefined,
      },
      insurer,
      claim,
    };
  }
  const c = doc.customer ?? {};
  const splitAddress = (c.address ?? '').split(/\r?\n/).filter(Boolean);
  return {
    customer: {
      lines: [c.name, ...splitAddress].filter(Boolean) as string[],
      vatin: c.vatin ?? undefined,
      user: doc.vehicle?.ownerName ?? undefined,
    },
    insurer,
    claim,
  };
}
