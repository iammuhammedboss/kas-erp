import { CustomerType } from '@prisma/client';
import { CustomersService } from './customers.service';
declare class CustomerDto {
    name: string;
    type: CustomerType;
    mobile?: string;
    email?: string;
    address?: string;
    vatin?: string;
    alias?: string;
    contactPerson?: string;
    notes?: string;
    insuranceCompanyId?: string;
}
export declare class CustomersController {
    private svc;
    constructor(svc: CustomersService);
    list(q?: string, type?: CustomerType, insuranceCompanyId?: string, page?: string, pageSize?: string): Promise<{
        items: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            code: string;
            name: string;
            alias: string | null;
            type: import(".prisma/client").$Enums.CustomerType;
            mobile: string | null;
            email: string | null;
            address: string | null;
            vatin: string | null;
            contactPerson: string | null;
            paymentTermDays: number;
            openingBalance: import("@prisma/client/runtime/library").Decimal;
            notes: string | null;
            active: boolean;
            insuranceCompanyId: string | null;
        }[];
        total: number;
        page: number;
        pageSize: number;
    }>;
    dup(mobile?: string, vatin?: string, name?: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        code: string;
        name: string;
        alias: string | null;
        type: import(".prisma/client").$Enums.CustomerType;
        mobile: string | null;
        email: string | null;
        address: string | null;
        vatin: string | null;
        contactPerson: string | null;
        paymentTermDays: number;
        openingBalance: import("@prisma/client/runtime/library").Decimal;
        notes: string | null;
        active: boolean;
        insuranceCompanyId: string | null;
    }[]>;
    one(id: string): Promise<{
        insuranceCompany: {
            id: string;
            code: string;
            name: string;
            alias: string | null;
        } | null;
        documents: {
            id: string;
            customerId: string;
            createdAt: Date;
            notes: string | null;
            fileUrl: string;
            fileName: string;
            kind: string;
        }[];
        vehicles: {
            id: string;
            customerId: string;
            createdAt: Date;
            updatedAt: Date;
            status: string;
            code: string;
            notes: string | null;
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
        createdAt: Date;
        updatedAt: Date;
        code: string;
        name: string;
        alias: string | null;
        type: import(".prisma/client").$Enums.CustomerType;
        mobile: string | null;
        email: string | null;
        address: string | null;
        vatin: string | null;
        contactPerson: string | null;
        paymentTermDays: number;
        openingBalance: import("@prisma/client/runtime/library").Decimal;
        notes: string | null;
        active: boolean;
        insuranceCompanyId: string | null;
    }>;
    ledger(id: string): Promise<({
        invoice: {
            number: string;
            date: Date;
        } | null;
    } & {
        id: string;
        date: Date;
        customerId: string | null;
        voucherId: string | null;
        accountId: string;
        invoiceId: string | null;
        debit: import("@prisma/client/runtime/library").Decimal;
        credit: import("@prisma/client/runtime/library").Decimal;
        narration: string | null;
    })[]>;
    outstanding(id: string): Promise<{
        balance: number;
    }>;
    create(dto: CustomerDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        code: string;
        name: string;
        alias: string | null;
        type: import(".prisma/client").$Enums.CustomerType;
        mobile: string | null;
        email: string | null;
        address: string | null;
        vatin: string | null;
        contactPerson: string | null;
        paymentTermDays: number;
        openingBalance: import("@prisma/client/runtime/library").Decimal;
        notes: string | null;
        active: boolean;
        insuranceCompanyId: string | null;
    }>;
    update(id: string, dto: Partial<CustomerDto>): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        code: string;
        name: string;
        alias: string | null;
        type: import(".prisma/client").$Enums.CustomerType;
        mobile: string | null;
        email: string | null;
        address: string | null;
        vatin: string | null;
        contactPerson: string | null;
        paymentTermDays: number;
        openingBalance: import("@prisma/client/runtime/library").Decimal;
        notes: string | null;
        active: boolean;
        insuranceCompanyId: string | null;
    }>;
    private validateInsurerLink;
    remove(id: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        code: string;
        name: string;
        alias: string | null;
        type: import(".prisma/client").$Enums.CustomerType;
        mobile: string | null;
        email: string | null;
        address: string | null;
        vatin: string | null;
        contactPerson: string | null;
        paymentTermDays: number;
        openingBalance: import("@prisma/client/runtime/library").Decimal;
        notes: string | null;
        active: boolean;
        insuranceCompanyId: string | null;
    }>;
}
export {};
