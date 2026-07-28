"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.omrInWords = omrInWords;
const ONES = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen',
    'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
function under1000(n) {
    const parts = [];
    const h = Math.floor(n / 100);
    let r = n % 100;
    if (h > 0)
        parts.push(`${ONES[h]} Hundred`);
    if (r >= 20) {
        parts.push(TENS[Math.floor(r / 10)]);
        r = r % 10;
    }
    if (r > 0)
        parts.push(ONES[r]);
    return parts.join(' ');
}
function intToWords(n) {
    if (n === 0)
        return 'Zero';
    const parts = [];
    const billions = Math.floor(n / 1_000_000_000);
    n %= 1_000_000_000;
    const millions = Math.floor(n / 1_000_000);
    n %= 1_000_000;
    const thousands = Math.floor(n / 1000);
    n %= 1000;
    if (billions > 0)
        parts.push(`${under1000(billions)} Billion`);
    if (millions > 0)
        parts.push(`${under1000(millions)} Million`);
    if (thousands > 0)
        parts.push(`${under1000(thousands)} Thousand`);
    if (n > 0)
        parts.push(under1000(n));
    return parts.join(' ').replace(/\s+/g, ' ').trim();
}
function omrInWords(value) {
    const v = Number(value ?? 0);
    if (!Number.isFinite(v))
        return '';
    const negative = v < 0;
    const abs = Math.abs(v);
    const rial = Math.floor(abs);
    const baisa = Math.round((abs - rial) * 1000);
    let words = '';
    if (rial === 0 && baisa === 0) {
        words = 'Zero Only';
    }
    else if (baisa === 0) {
        words = `${intToWords(rial)} Only`;
    }
    else if (rial === 0) {
        words = `Baisa ${intToWords(baisa)} Only`;
    }
    else {
        words = `${intToWords(rial)} and Baisa ${intToWords(baisa)} Only`;
    }
    return (negative ? 'Minus ' : '') + words;
}
//# sourceMappingURL=amount-words.js.map