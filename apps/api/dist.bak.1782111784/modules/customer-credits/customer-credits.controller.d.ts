import { CustomerCreditsService } from './customer-credits.service';
declare class ApplyCreditDto {
    invoiceId: string;
    amount: number;
}
declare class RefundCreditDto {
    method?: string;
}
export declare class CustomerCreditsController {
    private svc;
    constructor(svc: CustomerCreditsService);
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
            amount: import("@prisma/client/runtime/library").Decimal;
            creditId: string;
            voucherNumber: string | null;
        })[];
        id: string;
        customerId: string;
        createdAt: Date;
        updatedAt: Date;
        notes: string | null;
        status: string;
        amount: import("@prisma/client/runtime/library").Decimal;
        appliedTotal: import("@prisma/client/runtime/library").Decimal;
        sourcePaymentId: string | null;
        reference: string | null;
    }[]>;
    apply(_customerId: string, creditId: string, body: ApplyCreditDto): Promise<{
        applications: {
            id: string;
            createdAt: Date;
            invoiceId: string;
            amount: import("@prisma/client/runtime/library").Decimal;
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
        amount: import("@prisma/client/runtime/library").Decimal;
        appliedTotal: import("@prisma/client/runtime/library").Decimal;
        sourcePaymentId: string | null;
        reference: string | null;
    }>;
    refund(_customerId: string, creditId: string, body: RefundCreditDto): Promise<{
        id: string;
        customerId: string;
        createdAt: Date;
        updatedAt: Date;
        notes: string | null;
        status: string;
        amount: import("@prisma/client/runtime/library").Decimal;
        appliedTotal: import("@prisma/client/runtime/library").Decimal;
        sourcePaymentId: string | null;
        reference: string | null;
    }>;
}
export {};
