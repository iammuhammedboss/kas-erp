import type { Writable } from 'stream';
import { Company } from '../../common/pdf/doc-layout';
export declare function renderInvoicePdf(out: Writable, inv: any, company: Company): Promise<void>;
