export interface RawLine {
    quantity: number | string;
    rate: number | string;
    discount?: number | string;
    vatPercent?: number | string;
}
export declare function lineAmount(l: RawLine): number;
export declare function lineVat(l: RawLine): number;
export declare function totals(lines: RawLine[], docDiscount?: number, roundOff?: number): {
    subTotal: number;
    vatTotal: number;
    grandTotal: number;
};
export declare function round3(n: number): number;
