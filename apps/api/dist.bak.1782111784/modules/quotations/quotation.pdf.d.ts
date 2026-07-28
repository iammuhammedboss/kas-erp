import type { Writable } from 'stream';
import { Company, DocLineItem } from '../../common/pdf/doc-layout';
export declare function renderQuotationPdf(out: Writable, q: any, company: Company): Promise<void>;
export declare function pickVatPercent(items: any[] | undefined, taxBase: number, vatTotal: number): number;
export declare function mapDocItems(items: any[] | undefined | null): DocLineItem[];
interface CustomerForDoc {
    lines: string[];
    vatin?: string;
    user?: string;
}
export declare function resolveCustomerForDoc(doc: any): {
    customer: CustomerForDoc;
    insurer: any;
    claim: any;
};
export {};
