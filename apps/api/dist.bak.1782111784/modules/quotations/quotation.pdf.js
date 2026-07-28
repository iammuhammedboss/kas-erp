"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderQuotationPdf = renderQuotationPdf;
exports.pickVatPercent = pickVatPercent;
exports.mapDocItems = mapDocItems;
exports.resolveCustomerForDoc = resolveCustomerForDoc;
const doc_layout_1 = require("../../common/pdf/doc-layout");
async function renderQuotationPdf(out, q, company) {
    const { customer, insurer, claim } = resolveCustomerForDoc(q);
    const items = mapDocItems(q.items);
    const total = Number(q.subTotal ?? 0);
    const discount = Number(q.discount ?? 0);
    const vatTotal = Number(q.vatTotal ?? 0);
    const roundOff = Number(q.roundOff ?? 0);
    const grandTotal = Number(q.grandTotal ?? 0);
    const vatPercent = pickVatPercent(q.items, total - discount, vatTotal);
    const totals = [
        { label: 'Total', value: total },
        { label: 'Discount', value: discount },
    ];
    if (vatTotal !== 0)
        totals.push({ label: `VAT @ ${vatPercent.toFixed(2)}%`, value: vatTotal });
    totals.push({ label: 'Rounded Off (-)', value: roundOff });
    totals.push({ label: 'Grand Total', value: grandTotal, bold: true });
    await (0, doc_layout_1.renderBorderedDoc)(out, {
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
    void insurer;
}
function pickVatPercent(items, taxBase, vatTotal) {
    if (Array.isArray(items) && items.length) {
        const pcts = new Set(items.map((it) => Number(it.vatPercent ?? 0)));
        if (pcts.size === 1)
            return Number([...pcts][0]);
    }
    if (taxBase > 0)
        return (vatTotal / taxBase) * 100;
    return 0;
}
function mapDocItems(items) {
    if (!items?.length)
        return [];
    const GROUPS = [
        { key: 'labour', label: 'LABOUR CHARGES', types: ['LABOUR'] },
        { key: 'parts', label: 'SPARE PARTS', types: ['SPARE_PART'] },
        { key: 'paint', label: 'PAINT MATERIALS', types: ['PAINT_MATERIAL'] },
        { key: 'cons', label: 'CONSUMABLES', types: ['CONSUMABLE'] },
        { key: 'service', label: 'SERVICES', types: ['SERVICE'] },
    ];
    const buckets = new Map();
    for (const g of GROUPS)
        buckets.set(g.key, { label: g.label, total: 0, details: [] });
    for (const it of items) {
        const group = GROUPS.find((g) => g.types.includes(it.type));
        const bucket = group ? buckets.get(group.key) : (() => {
            const k = `other-${it.id ?? it.name}`;
            if (!buckets.has(k))
                buckets.set(k, { label: it.name || 'OTHER', total: 0, details: [] });
            return buckets.get(k);
        })();
        bucket.total += Number(it.amount ?? 0);
        if (group && it.name)
            bucket.details.push(String(it.name));
    }
    const out = [];
    for (const [, b] of buckets) {
        if (b.total === 0 && b.details.length === 0)
            continue;
        out.push({ name: b.label, details: b.details, amount: b.total });
    }
    return out;
}
function resolveCustomerForDoc(doc) {
    const claim = doc.insuranceClaim ?? null;
    const insurer = claim?.insuranceCompany ?? null;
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
            lines: [c.name, ...splitAddress].filter(Boolean),
            vatin: c.vatin ?? undefined,
            user: doc.vehicle?.ownerName ?? undefined,
        },
        insurer,
        claim,
    };
}
//# sourceMappingURL=quotation.pdf.js.map