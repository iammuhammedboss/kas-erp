import { PrismaService } from '../../prisma/prisma.service';
import { NumberingService } from '../numbering/numbering.service';
export declare class PurchaseService {
    private prisma;
    private numbering;
    constructor(prisma: PrismaService, numbering: NumberingService);
    list(opts: {
        q?: string;
    }): Promise<({
        items: {
            id: string;
            discount: import("@prisma/client/runtime/library").Decimal;
            vatPercent: import("@prisma/client/runtime/library").Decimal;
            quantity: import("@prisma/client/runtime/library").Decimal;
            rate: import("@prisma/client/runtime/library").Decimal;
            amount: import("@prisma/client/runtime/library").Decimal;
            itemId: string;
            purchaseId: string;
        }[];
    } & {
        number: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        notes: string | null;
        date: Date;
        discount: import("@prisma/client/runtime/library").Decimal;
        subTotal: import("@prisma/client/runtime/library").Decimal;
        vatTotal: import("@prisma/client/runtime/library").Decimal;
        grandTotal: import("@prisma/client/runtime/library").Decimal;
        paidTotal: import("@prisma/client/runtime/library").Decimal;
        status: string;
        supplierId: string;
        supplierInvoiceNo: string | null;
    })[]>;
    findOne(id: string): Promise<{
        items: ({
            item: {
                id: string;
                active: boolean;
                createdAt: Date;
                updatedAt: Date;
                name: string;
                type: import(".prisma/client").$Enums.LineItemType;
                alias: string | null;
                code: string;
                vatPercent: import("@prisma/client/runtime/library").Decimal;
                unit: string;
                categoryId: string | null;
                barcode: string | null;
                purchaseRate: import("@prisma/client/runtime/library").Decimal;
                sellingRate: import("@prisma/client/runtime/library").Decimal;
                openingStock: import("@prisma/client/runtime/library").Decimal;
                currentStock: import("@prisma/client/runtime/library").Decimal;
                minStock: import("@prisma/client/runtime/library").Decimal;
                supplierId: string | null;
            };
        } & {
            id: string;
            discount: import("@prisma/client/runtime/library").Decimal;
            vatPercent: import("@prisma/client/runtime/library").Decimal;
            quantity: import("@prisma/client/runtime/library").Decimal;
            rate: import("@prisma/client/runtime/library").Decimal;
            amount: import("@prisma/client/runtime/library").Decimal;
            itemId: string;
            purchaseId: string;
        })[];
    } & {
        number: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        notes: string | null;
        date: Date;
        discount: import("@prisma/client/runtime/library").Decimal;
        subTotal: import("@prisma/client/runtime/library").Decimal;
        vatTotal: import("@prisma/client/runtime/library").Decimal;
        grandTotal: import("@prisma/client/runtime/library").Decimal;
        paidTotal: import("@prisma/client/runtime/library").Decimal;
        status: string;
        supplierId: string;
        supplierInvoiceNo: string | null;
    }>;
    create(data: any): Promise<{
        items: {
            id: string;
            discount: import("@prisma/client/runtime/library").Decimal;
            vatPercent: import("@prisma/client/runtime/library").Decimal;
            quantity: import("@prisma/client/runtime/library").Decimal;
            rate: import("@prisma/client/runtime/library").Decimal;
            amount: import("@prisma/client/runtime/library").Decimal;
            itemId: string;
            purchaseId: string;
        }[];
    } & {
        number: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        notes: string | null;
        date: Date;
        discount: import("@prisma/client/runtime/library").Decimal;
        subTotal: import("@prisma/client/runtime/library").Decimal;
        vatTotal: import("@prisma/client/runtime/library").Decimal;
        grandTotal: import("@prisma/client/runtime/library").Decimal;
        paidTotal: import("@prisma/client/runtime/library").Decimal;
        status: string;
        supplierId: string;
        supplierInvoiceNo: string | null;
    }>;
}
