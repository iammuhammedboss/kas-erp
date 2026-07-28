import { PurchaseService } from './purchase.service';
export declare class PurchaseController {
    private svc;
    constructor(svc: PurchaseService);
    list(q?: string): Promise<({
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
    one(id: string): Promise<{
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
                purchaseRate: import("@prisma/client/runtime/library").Decimal;
                sellingRate: import("@prisma/client/runtime/library").Decimal;
                openingStock: import("@prisma/client/runtime/library").Decimal;
                currentStock: import("@prisma/client/runtime/library").Decimal;
                minStock: import("@prisma/client/runtime/library").Decimal;
                barcode: string | null;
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
    create(body: any): Promise<{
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
