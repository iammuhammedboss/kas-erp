import { VoucherType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { NumberingService } from '../numbering/numbering.service';
export declare class AccountingController {
    private prisma;
    private numbering;
    constructor(prisma: PrismaService, numbering: NumberingService);
    accounts(): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        active: boolean;
        name: string;
        type: import(".prisma/client").$Enums.AccountType;
        code: string;
        parentId: string | null;
    }[]>;
    createAccount(body: any): import(".prisma/client").Prisma.Prisma__AccountClient<{
        id: string;
        active: boolean;
        name: string;
        type: import(".prisma/client").$Enums.AccountType;
        code: string;
        parentId: string | null;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    vouchers(type?: VoucherType): import(".prisma/client").Prisma.PrismaPromise<({
        entries: ({
            account: {
                id: string;
                active: boolean;
                name: string;
                type: import(".prisma/client").$Enums.AccountType;
                code: string;
                parentId: string | null;
            };
        } & {
            id: string;
            customerId: string | null;
            voucherId: string | null;
            accountId: string;
            invoiceId: string | null;
            debit: import("@prisma/client/runtime/library").Decimal;
            credit: import("@prisma/client/runtime/library").Decimal;
            date: Date;
            narration: string | null;
        })[];
    } & {
        number: string;
        id: string;
        createdAt: Date;
        type: import(".prisma/client").$Enums.VoucherType;
        date: Date;
        narration: string | null;
        refType: string | null;
        refId: string | null;
        postedAt: Date | null;
    })[]>;
    createVoucher(body: {
        type: VoucherType;
        narration?: string;
        date?: string;
        entries: {
            accountId: string;
            debit?: number;
            credit?: number;
            customerId?: string;
            narration?: string;
        }[];
    }): Promise<{
        entries: {
            id: string;
            customerId: string | null;
            voucherId: string | null;
            accountId: string;
            invoiceId: string | null;
            debit: import("@prisma/client/runtime/library").Decimal;
            credit: import("@prisma/client/runtime/library").Decimal;
            date: Date;
            narration: string | null;
        }[];
    } & {
        number: string;
        id: string;
        createdAt: Date;
        type: import(".prisma/client").$Enums.VoucherType;
        date: Date;
        narration: string | null;
        refType: string | null;
        refId: string | null;
        postedAt: Date | null;
    }>;
    ledger(id: string): import(".prisma/client").Prisma.PrismaPromise<({
        customer: {
            id: string;
            email: string | null;
            active: boolean;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            type: import(".prisma/client").$Enums.CustomerType;
            insuranceCompanyId: string | null;
            alias: string | null;
            code: string;
            vatin: string | null;
            mobile: string | null;
            address: string | null;
            contactPerson: string | null;
            paymentTermDays: number;
            openingBalance: import("@prisma/client/runtime/library").Decimal;
            notes: string | null;
        } | null;
        voucher: {
            number: string;
            id: string;
            createdAt: Date;
            type: import(".prisma/client").$Enums.VoucherType;
            date: Date;
            narration: string | null;
            refType: string | null;
            refId: string | null;
            postedAt: Date | null;
        } | null;
    } & {
        id: string;
        customerId: string | null;
        voucherId: string | null;
        accountId: string;
        invoiceId: string | null;
        debit: import("@prisma/client/runtime/library").Decimal;
        credit: import("@prisma/client/runtime/library").Decimal;
        date: Date;
        narration: string | null;
    })[]>;
    vatReport(from?: string, to?: string): Promise<{
        from: Date;
        to: Date;
        totalSub: number;
        totalVat: number;
        count: number;
        invoices: {
            number: string;
            date: Date;
            subTotal: import("@prisma/client/runtime/library").Decimal;
            vatTotal: import("@prisma/client/runtime/library").Decimal;
            grandTotal: import("@prisma/client/runtime/library").Decimal;
        }[];
    }>;
}
