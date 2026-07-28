import type { Writable } from 'stream';
interface Company {
    name?: string;
    vatin?: string;
    address?: string;
    phone?: string;
    email?: string;
}
export declare function renderInvoicePdf(out: Writable, inv: any, company: Company): Promise<void>;
export {};
