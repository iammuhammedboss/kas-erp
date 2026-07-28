import { PrismaService } from '../../prisma/prisma.service';
export interface StatementEntry {
    id: string;
    date: Date;
    voucherNumber: string | null;
    voucherType: string | null;
    invoiceNumber: string | null;
    refType: string | null;
    refId: string | null;
    narration: string | null;
    debit: number;
    credit: number;
    balance: number;
}
export interface StatementResult {
    customer: {
        id: string;
        name: string;
        vatin: string | null;
        code: string;
    };
    from: Date | null;
    to: Date | null;
    openingBalance: number;
    closingBalance: number;
    entries: StatementEntry[];
}
export declare class CustomerStatementService {
    private prisma;
    constructor(prisma: PrismaService);
    getStatement(opts: {
        customerId: string;
        from?: string | Date | null;
        to?: string | Date | null;
    }): Promise<StatementResult>;
}
