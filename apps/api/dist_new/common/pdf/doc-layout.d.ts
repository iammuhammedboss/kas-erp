import type { Writable } from 'stream';
export declare const PAGE: {
    width: number;
    height: number;
    margin: number;
};
export declare const FRAME: {
    left: number;
    right: number;
    top: number;
    bottom: number;
    width: number;
    height: number;
};
export interface Company {
    name?: string;
    vatin?: string;
    address?: string;
    phone?: string;
    email?: string;
    crNumber?: string;
    postalCode?: string;
    country?: string;
    gsm1?: string;
    gsm2?: string;
    nameArabic?: string;
    subtitleArabic?: string;
    addressArabic?: string;
    poBox?: string;
    logo?: string;
    letterheadTopMm?: number;
    letterheadBottomMm?: number;
    hideDigitalHeader?: boolean;
}
export interface DocPartyAddress {
    lines: string[];
    vatin?: string;
    user?: string;
}
export interface DocVehicleInfo {
    make?: string;
    model?: string;
    year?: string | number;
    plateNumber?: string;
    receivedAt?: Date | string | null;
    deliveredAt?: Date | string | null;
}
export interface DocLineItem {
    name: string;
    details?: string[];
    amount: number | string;
}
export interface DocTotalRow {
    label: string;
    value: number | string;
    bold?: boolean;
}
export interface RenderDocOpts {
    title: string;
    numberLabel: string;
    number: string;
    date: Date | string;
    claimNumber?: string | null;
    company: Company;
    to: DocPartyAddress;
    vehicle: DocVehicleInfo;
    showDelivered?: boolean;
    items: DocLineItem[];
    totals: DocTotalRow[];
    grandTotal: number;
    footerSignLabel?: string;
}
export declare function forceUppercasePdf(doc: PDFKit.PDFDocument): void;
export declare function renderBorderedDoc(out: Writable, opts: RenderDocOpts): Promise<void>;
export declare function truncateToWidth(doc: PDFKit.PDFDocument, text: string, maxWidth: number): string;
export declare function drawFittedText(doc: PDFKit.PDFDocument, text: string, x: number, y: number, maxWidth: number, base?: number, min?: number): void;
declare function formatDate(d: Date | string | undefined): string;
declare function formatDateSlash(d: Date | string | undefined | null): string;
export declare function fmt3(v: number | string | null | undefined): string;
export { formatDate, formatDateSlash };
