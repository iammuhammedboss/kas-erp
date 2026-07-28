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
        }[];
        total: number;
        page: number;
        pageSize: number;
    }>;
    dup(mobile?: string, vatin?: string, name?: string): Promise<{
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
    }[]>;
    one(id: string): Promise<{
        insuranceCompany: {
            id: string;
            name: string;
            alias: string | null;
            code: string;
        } | null;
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
        debit: import("@prisma/client/runtime/library").Decimal;
        credit: import("@prisma/client/runtime/library").Decimal;
        date: Date;
        narration: string | null;
    })[]>;
    outstanding(id: string): Promise<{
        balance: number;
    }>;
    create(dto: CustomerDto): Promise<{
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
    }>;
    update(id: string, dto: Partial<CustomerDto>): Promise<{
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
    }>;
    private validateInsurerLink;
    remove(id: string): Promise<{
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
    }>;
}
export {};
