import type { Writable } from 'stream';
import { Company, FRAME } from '../../common/pdf/doc-layout';
import type { StatementResult } from './customer-statement.service';
export declare function renderStatementPdf(out: Writable, statement: StatementResult, company: Company): Promise<void>;
export { FRAME };
