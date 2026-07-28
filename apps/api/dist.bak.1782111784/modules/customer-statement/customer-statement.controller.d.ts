import type { Response } from 'express';
import { CustomerStatementService } from './customer-statement.service';
import { SettingsService } from '../settings/settings.service';
export declare class CustomerStatementController {
    private svc;
    private settings;
    constructor(svc: CustomerStatementService, settings: SettingsService);
    statement(customerId: string, from?: string, to?: string): Promise<import("./customer-statement.service").StatementResult>;
    statementPdf(customerId: string, from: string | undefined, to: string | undefined, res: Response): Promise<void>;
}
