import { PurchaseService } from './purchase.service';
export declare class PurchaseController {
    private svc;
    constructor(svc: PurchaseService);
    list(q?: string): Promise<({
        items: {
            id: string;
            itemId: string;
            quantity: import("@prisma/client/runtime/library").Decimal;
            rate: import("@prisma/client/runtime/library").Decimal;
            discount: import("@prisma/client/runtime/library").Decimal;
            vatPercent: import("@prisma/client/runtime/library").Decimal;
            amount: import("@prisma/client/runtime/library").Decimal;
            purchaseId: string;
        }[];
    } & {
        number: string;
        id: string;
        date: Date;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        notes: string | null;
        discount: import("@prisma/client/runtime/library").Decimal;
        subTotal: import("@prisma/client/runtime/library").Decimal;
        vatTotal: import("@prisma/client/runtime/library").Decimal;
        grandTotal: import("@prisma/client/runtime/library").Decimal;
        paidTotal: import("@prisma/client/runtime/library").Decimal;
        supplierId: string;
        supplierInvoiceNo: string | null;
    })[]>;
    one(id: string): Promise<{
        items: ({
            item: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                code: string;
                name: string;
                alias: string | null;
                type: import(".prisma/client").$Enums.LineItemType;
                active: boolean;
                unit: string;
                vatPercent: import("@prisma/client/runtime/library").Decimal;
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
            itemId: string;
            quantity: import("@prisma/client/runtime/library").Decimal;
            rate: import("@prisma/client/runtime/library").Decimal;
            discount: import("@prisma/client/runtime/library").Decimal;
            vatPercent: import("@prisma/client/runtime/library").Decimal;
            amount: import("@prisma/client/runtime/library").Decimal;
            purchaseId: string;
        })[];
    } & {
        number: string;
        id: string;
        date: Date;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        notes: string | null;
        discount: import("@prisma/client/runtime/library").Decimal;
        subTotal: import("@prisma/client/runtime/library").Decimal;
        vatTotal: import("@prisma/client/runtime/library").Decimal;
        grandTotal: import("@prisma/client/runtime/library").Decimal;
        paidTotal: import("@prisma/client/runtime/library").Decimal;
        supplierId: string;
        supplierInvoiceNo: string | null;
    }>;
    create(body: any): Promise<{
        items: {
            id: string;
            itemId: string;
            quantity: import("@prisma/client/runtime/library").Decimal;
            rate: import("@prisma/client/runtime/library").Decimal;
            discount: import("@prisma/client/runtime/library").Decimal;
            vatPercent: import("@prisma/client/runtime/library").Decimal;
            amount: import("@prisma/client/runtime/library").Decimal;
            purchaseId: string;
        }[];
    } & {
        number: string;
        id: string;
        date: Date;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        notes: string | null;
        discount: import("@prisma/client/runtime/library").Decimal;
        subTotal: import("@prisma/client/runtime/library").Decimal;
        vatTotal: import("@prisma/client/runtime/library").Decimal;
        grandTotal: import("@prisma/client/runtime/library").Decimal;
        paidTotal: import("@prisma/client/runtime/library").Decimal;
        supplierId: string;
        supplierInvoiceNo: string | null;
    }>;
}
