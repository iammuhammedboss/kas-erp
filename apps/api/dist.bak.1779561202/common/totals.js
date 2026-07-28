"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.lineAmount = lineAmount;
exports.lineVat = lineVat;
exports.totals = totals;
exports.round3 = round3;
function lineAmount(l) {
    const qty = Number(l.quantity);
    const rate = Number(l.rate);
    const disc = Number(l.discount ?? 0);
    const gross = qty * rate - disc;
    return round3(gross);
}
function lineVat(l) {
    return round3(lineAmount(l) * (Number(l.vatPercent ?? 0) / 100));
}
function totals(lines, docDiscount = 0, roundOff = 0) {
    const subTotal = round3(lines.reduce((a, l) => a + lineAmount(l), 0) - Number(docDiscount));
    const vatTotal = round3(lines.reduce((a, l) => a + lineVat(l), 0));
    const grand = round3(subTotal + vatTotal + Number(roundOff));
    return { subTotal, vatTotal, grandTotal: grand };
}
function round3(n) {
    return Math.round(n * 1000) / 1000;
}
//# sourceMappingURL=totals.js.map