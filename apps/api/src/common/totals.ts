/** Pure utility — compute line + document totals to 3 decimal places (OMR baisa). */

export interface RawLine {
  quantity: number | string;
  rate: number | string;
  discount?: number | string;
  vatPercent?: number | string;
}

export function lineAmount(l: RawLine): number {
  const qty = Number(l.quantity);
  const rate = Number(l.rate);
  const disc = Number(l.discount ?? 0);
  const gross = qty * rate - disc;
  return round3(gross);
}

export function lineVat(l: RawLine): number {
  return round3(lineAmount(l) * (Number(l.vatPercent ?? 0) / 100));
}

export function totals(lines: RawLine[], docDiscount = 0, roundOff = 0) {
  const subTotal = round3(lines.reduce((a, l) => a + lineAmount(l), 0) - Number(docDiscount));
  const vatTotal = round3(lines.reduce((a, l) => a + lineVat(l), 0));
  const grand = round3(subTotal + vatTotal + Number(roundOff));
  return { subTotal, vatTotal, grandTotal: grand };
}

export function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}
