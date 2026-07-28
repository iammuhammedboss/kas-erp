import type { Response } from 'express';
import { PaymentsService } from './payments.service';
declare class AllocationDto {
    invoiceId: string;
    amount: number;
}
declare class CreatePaymentDto {
    amount: number;
    method: string;
    reference?: string;
    notes?: string;
    date?: string;
    allocations: AllocationDto[];
}
declare class InvoicePaymentDto {
    amount: number;
    method: string;
    reference?: string;
    notes?: string;
}
export declare class PaymentsController {
    private svc;
    constructor(svc: PaymentsService);
    list(customerId?: string, from?: string, to?: string, page?: string, pageSize?: string): Promise<{
        items: ({
            customer: {
                id: string;
                name: string;
                code: string;
            };
            allocations: ({
                invoice: {
                    number: string;
                };
            } & {
                id: string;
                createdAt: Date;
                invoiceId: string;
                amount: import("@prisma/client/runtime/library").Decimal;
                paymentId: string;
            })[];
        } & {
            id: string;
            customerId: string;
            createdAt: Date;
            notes: string | null;
            invoiceId: string | null;
            date: Date;
            amount: import("@prisma/client/runtime/library").Decimal;
            reference: string | null;
            voucherNumber: string | null;
            method: string;
            isSynthetic: boolean;
        })[];
        total: number;
        page: number;
        pageSize: number;
    }>;
    receipt(id: string, res: Response): Promise<void>;
    createForCustomer(customerId: string, body: CreatePaymentDto): Promise<{
        credit: {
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
        } | null;
        allocations: ({
            invoice: {
                number: string;
            };
        } & {
            id: string;
            createdAt: Date;
            invoiceId: string;
            amount: import("@prisma/client/runtime/library").Decimal;
            paymentId: string;
        })[];
    } & {
        id: string;
        customerId: string;
        createdAt: Date;
        notes: string | null;
        invoiceId: string | null;
        date: Date;
        amount: import("@prisma/client/runtime/library").Decimal;
        reference: string | null;
        voucherNumber: string | null;
        method: string;
        isSynthetic: boolean;
    }>;
    createForInvoice(invoiceId: string, body: InvoicePaymentDto): Promise<{
        credit: {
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
        } | null;
        allocations: ({
            invoice: {
                number: string;
            };
        } & {
            id: string;
            createdAt: Date;
            invoiceId: string;
            amount: import("@prisma/client/runtime/library").Decimal;
            paymentId: string;
        })[];
    } & {
        id: string;
        customerId: string;
        createdAt: Date;
        notes: string | null;
        invoiceId: string | null;
        date: Date;
        amount: import("@prisma/client/runtime/library").Decimal;
        reference: string | null;
        voucherNumber: string | null;
        method: string;
        isSynthetic: boolean;
    }>;
}
export {};
