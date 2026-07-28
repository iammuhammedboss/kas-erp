import type { Writable } from 'stream';
import { Company } from '../../common/pdf/doc-layout';
export declare function arabicVisual(text: string): string;
export declare function resolveLogoPath(logo: string | undefined): string | null;
export declare const PAGE: {
    width: number;
    height: number;
    margin: number;
};
export declare function registerArabicFonts(doc: PDFKit.PDFDocument): void;
export declare function arDigits(input: string | number | null | undefined): string;
export declare function arText(doc: PDFKit.PDFDocument, text: string, x: number, y: number, opts: {
    width: number;
    size?: number;
    bold?: boolean;
}): void;
export declare const FRAME: {
    left: number;
    right: number;
    top: number;
    bottom: number;
    width: number;
};
export declare function applyLetterhead(topMm: number, bottomMm: number): void;
export declare function renderJobCardPdf(out: Writable, jc: any, company: Company): Promise<void>;
export declare function drawLetterhead(doc: PDFKit.PDFDocument, y: number, company: Company): number;
export declare function drawCompanyFooter(doc: PDFKit.PDFDocument, company: Company, footerH: number): void;
