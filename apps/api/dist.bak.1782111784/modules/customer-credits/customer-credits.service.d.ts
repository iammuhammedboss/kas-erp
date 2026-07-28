import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { NumberingService } from '../numbering/numbering.service';
type Tx = Prisma.TransactionClient;
export declare class CustomerCreditsService {
    private prisma;
    private numbering;
    constructor(prisma: PrismaService, numbering: NumberingService);
    static balanceOf(c: {
        amount: Prisma.Decimal | number | string;
        appliedTotal: Prisma.Decimal | number | string;
    }): number;
    list(customerId: string): Promise<{
        balance: number;
        applications: ({
            invoice: {
                number: string;
            };
        } & {
            id: string;
            createdAt: Date;
            invoiceId: string;
            amount: Prisma.Decimal;
            creditId: string;
            voucherNumber: string | null;
        })[];
        id: string;
        customerId: string;
        createdAt: Date;
        updatedAt: Date;
        notes: string | null;
        status: string;
        amount: Prisma.Decimal;
        appliedTotal: Prisma.Decimal;
        sourcePaymentId: string | null;
        reference: string | null;
    }[]>;
    apply(params: {
        creditId: string;
        invoiceId: string;
        amount: number;
    }): Promise<{
        applications: {
            id: string;
            createdAt: Date;
            invoiceId: string;
            amount: Prisma.Decimal;
            creditId: string;
            voucherNumber: string | null;
        }[];
    } & {
        id: string;
        customerId: string;
        createdAt: Date;
        updatedAt: Date;
        notes: string | null;
        status: string;
        amount: Prisma.Decimal;
        appliedTotal: Prisma.Decimal;
        sourcePaymentId: string | null;
        reference: string | null;
    }>;
    autoApplyToOldest(customerId: string, amountHint?: number, tx?: Tx, opts?: {
        excludeInvoiceIds?: string[];
        sourceCreditId?: string;
    }): Promise<void>;
    refund(params: {
        creditId: string;
        method?: string;
    }): Promise<{
        id: string;
        customerId: string;
        createdAt: Date;
        updatedAt: Date;
        notes: string | null;
        status: string;
        amount: Prisma.Decimal;
        appliedTotal: Prisma.Decimal;
        sourcePaymentId: string | null;
        reference: string | null;
    }>;
    private applyChecked;
    private applyOnce;
    private autoApplyWithin;
}
export declare function ensureAccount(tx: Tx | PrismaService, code: string, name: string, type: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'INCOME' | 'EXPENSE'): Promise<{
    id: string;
    active: boolean;
    name: string;
    type: import(".prisma/client").$Enums.AccountType;
    code: string;
    parentId: string | null;
}>;
export interface LedgerEntryInput {
    accountId: string;
    customerId?: string;
    invoiceId?: string;
    debit?: number;
    credit?: number;
    narration?: string;
}
export declare function assertBalanced(entries: LedgerEntryInput[]): void;
export {};
