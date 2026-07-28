import { Company } from '../../common/pdf/doc-layout';
export declare function buildJobCardHtml(jc: any, company: Company): string;
export declare function renderJobCardPdfHtml(jc: any, company: Company): Promise<Buffer>;
