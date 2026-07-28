import { Prisma } from '@prisma/client';
import type { Response } from 'express';
import { PrismaService } from '../../prisma/prisma.service';
import { NumberingService } from '../numbering/numbering.service';
import { CustomerCreditsService } from '../customer-credits/customer-credits.service';
export interface PaymentAllocationInput {
    invoiceId: string;
    amount: number;
}
export interface CreatePaymentInput {
    customerId: string;
    amount: number;
    method: string;
    reference?: string;
    date?: string | Date;
    notes?: string;
    allocations: PaymentAllocationInput[];
}
export declare class PaymentsService {
    private prisma;
    private numbering;
    private credits;
    constructor(prisma: PrismaService, numbering: NumberingService, credits: CustomerCreditsService);
    create(input: CreatePaymentInput): Promise<{
        credit: {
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
        } | null;
        allocations: ({
            invoice: {
                number: string;
            };
        } & {
            id: string;
            createdAt: Date;
            invoiceId: string;
            amount: Prisma.Decimal;
            paymentId: string;
        })[];
    } & {
        id: string;
        customerId: string;
        createdAt: Date;
        notes: string | null;
        invoiceId: string | null;
        date: Date;
        amount: Prisma.Decimal;
        reference: string | null;
        voucherNumber: string | null;
        method: string;
        isSynthetic: boolean;
    }>;
    list(opts: {
        customerId?: string;
        invoiceId?: string;
        from?: string;
        to?: string;
        page?: number;
        pageSize?: number;
    }): Promise<{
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
                amount: Prisma.Decimal;
                paymentId: string;
            })[];
        } & {
            id: string;
            customerId: string;
            createdAt: Date;
            notes: string | null;
            invoiceId: string | null;
            date: Date;
            amount: Prisma.Decimal;
            reference: string | null;
            voucherNumber: string | null;
            method: string;
            isSynthetic: boolean;
        })[];
        total: number;
        page: number;
        pageSize: number;
    }>;
    findOne(id: string): Promise<{
        customer: {
            id: string;
            name: string;
            code: string;
            vatin: string | null;
        };
        credit: {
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
        } | null;
        allocations: ({
            invoice: {
                number: string;
                id: string;
            };
        } & {
            id: string;
            createdAt: Date;
            invoiceId: string;
            amount: Prisma.Decimal;
            paymentId: string;
        })[];
    } & {
        id: string;
        customerId: string;
        createdAt: Date;
        notes: string | null;
        invoiceId: string | null;
        date: Date;
        amount: Prisma.Decimal;
        reference: string | null;
        voucherNumber: string | null;
        method: string;
        isSynthetic: boolean;
    }>;
    renderReceiptPdf(id: string, res: Response): Promise<void>;
    createForInvoice(invoiceId: string, body: {
        amount: number;
        method: string;
        reference?: string;
        notes?: string;
    }): Promise<{
        credit: {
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
        } | null;
        allocations: ({
            invoice: {
                number: string;
            };
        } & {
            id: string;
            createdAt: Date;
            invoiceId: string;
            amount: Prisma.Decimal;
            paymentId: string;
        })[];
    } & {
        id: string;
        customerId: string;
        createdAt: Date;
        notes: string | null;
        invoiceId: string | null;
        date: Date;
        amount: Prisma.Decimal;
        reference: string | null;
        voucherNumber: string | null;
        method: string;
        isSynthetic: boolean;
    }>;
    private postReceiptVoucher;
}
