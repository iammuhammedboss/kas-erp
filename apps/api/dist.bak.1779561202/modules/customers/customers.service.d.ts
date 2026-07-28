import { CustomerType, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
export declare class CustomersService {
    private prisma;
    constructor(prisma: PrismaService);
    list(opts: {
        q?: string;
        type?: CustomerType;
        page?: number;
        pageSize?: number;
    }): Promise<{
        items: {
            id: string;
            email: string | null;
            active: boolean;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            type: import(".prisma/client").$Enums.CustomerType;
            alias: string | null;
            code: string;
            vatin: string | null;
            mobile: string | null;
            address: string | null;
            contactPerson: string | null;
            paymentTermDays: number;
            openingBalance: Prisma.Decimal;
            notes: string | null;
        }[];
        total: number;
        page: number;
        pageSize: number;
    }>;
    create(data: any): Promise<{
        id: string;
        email: string | null;
        active: boolean;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        type: import(".prisma/client").$Enums.CustomerType;
        alias: string | null;
        code: string;
        vatin: string | null;
        mobile: string | null;
        address: string | null;
        contactPerson: string | null;
        paymentTermDays: number;
        openingBalance: Prisma.Decimal;
        notes: string | null;
    }>;
    update(id: string, data: any): Promise<{
        id: string;
        email: string | null;
        active: boolean;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        type: import(".prisma/client").$Enums.CustomerType;
        alias: string | null;
        code: string;
        vatin: string | null;
        mobile: string | null;
        address: string | null;
        contactPerson: string | null;
        paymentTermDays: number;
        openingBalance: Prisma.Decimal;
        notes: string | null;
    }>;
    findOne(id: string): Promise<{
        documents: {
            id: string;
            customerId: string;
            createdAt: Date;
            notes: string | null;
            kind: string;
            fileUrl: string;
            fileName: string;
        }[];
        vehicles: {
            id: string;
            customerId: string;
            createdAt: Date;
            updatedAt: Date;
            code: string;
            notes: string | null;
            status: string;
            plateNumber: string;
            make: string;
            model: string;
            year: number | null;
            color: string | null;
            chassisNumber: string | null;
            engineNumber: string | null;
            odometer: number | null;
            fuelLevel: string | null;
            registrationExpiry: Date | null;
            receivedAt: Date | null;
            deliveredAt: Date | null;
            ownerName: string | null;
            ownerMobile: string | null;
        }[];
    } & {
        id: string;
        email: string | null;
        active: boolean;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        type: import(".prisma/client").$Enums.CustomerType;
        alias: string | null;
        code: string;
        vatin: string | null;
        mobile: string | null;
        address: string | null;
        contactPerson: string | null;
        paymentTermDays: number;
        openingBalance: Prisma.Decimal;
        notes: string | null;
    }>;
    remove(id: string): Promise<{
        id: string;
        email: string | null;
        active: boolean;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        type: import(".prisma/client").$Enums.CustomerType;
        alias: string | null;
        code: string;
        vatin: string | null;
        mobile: string | null;
        address: string | null;
        contactPerson: string | null;
        paymentTermDays: number;
        openingBalance: Prisma.Decimal;
        notes: string | null;
    }>;
    ledger(id: string): Promise<({
        invoice: {
            number: string;
            date: Date;
        } | null;
    } & {
        id: string;
        customerId: string | null;
        voucherId: string | null;
        accountId: string;
        invoiceId: string | null;
        debit: Prisma.Decimal;
        credit: Prisma.Decimal;
        date: Date;
        narration: string | null;
    })[]>;
    outstanding(id: string): Promise<number>;
    findDuplicates(input: {
        mobile?: string;
        vatin?: string;
        name?: string;
    }): Promise<{
        id: string;
        email: string | null;
        active: boolean;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        type: import(".prisma/client").$Enums.CustomerType;
        alias: string | null;
        code: string;
        vatin: string | null;
        mobile: string | null;
        address: string | null;
        contactPerson: string | null;
        paymentTermDays: number;
        openingBalance: Prisma.Decimal;
        notes: string | null;
    }[]>;
    private nextCode;
}
