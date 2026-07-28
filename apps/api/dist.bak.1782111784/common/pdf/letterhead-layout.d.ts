export declare const A4: {
    width: number;
    height: number;
    marginTop: number;
    marginBottom: number;
    marginLeft: number;
    marginRight: number;
};
export declare const PRINT_AREA: {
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
}
export interface LetterheadOptions {
    letterhead?: boolean;
}
export declare function createA4Doc(): PDFKit.PDFDocument;
export declare function drawCompanyBlock(doc: PDFKit.PDFDocument, company: Company, opts?: LetterheadOptions): void;
export declare function drawDocHeader(doc: PDFKit.PDFDocument, opts: {
    title: string;
    number: string;
    date: Date | string;
    vatin?: string;
    extra?: Array<{
        label: string;
        value: string;
    }>;
}): void;
export declare function drawQr(doc: PDFKit.PDFDocument, payload: string): Promise<void>;
export declare function drawTwoColInfo(doc: PDFKit.PDFDocument, left: string[], right: string[]): void;
export declare function drawHr(doc: PDFKit.PDFDocument): void;
export interface ItemsTableCols {
    name: {
        label: string;
        width: number;
    };
    qty?: {
        label: string;
        width: number;
    };
    rate?: {
        label: string;
        width: number;
    };
    vat?: {
        label: string;
        width: number;
    };
    amount?: {
        label: string;
        width: number;
    };
}
export declare function defaultItemCols(): ItemsTableCols;
interface DrawItemsArgs {
    items: Array<{
        name: string;
        quantity?: any;
        rate?: any;
        vatPercent?: any;
        amount?: any;
    }>;
    cols?: ItemsTableCols;
    numbered?: boolean;
    minRows?: number;
}
export declare function drawItemsTable(doc: PDFKit.PDFDocument, args: DrawItemsArgs): void;
export declare function drawTotals(doc: PDFKit.PDFDocument, rows: Array<{
    label: string;
    value: string;
    bold?: boolean;
}>): void;
export declare function drawSignatureBlock(doc: PDFKit.PDFDocument, labels?: string[]): void;
export declare function formatDate(d: Date | string | undefined): string;
export {};
