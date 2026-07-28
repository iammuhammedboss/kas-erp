import { InventoryService } from './inventory.service';
export declare class InventoryController {
    private svc;
    constructor(svc: InventoryService);
    list(q?: string, categoryId?: string, lowStock?: string, page?: string, pageSize?: string): Promise<{
        items: ({
            category: {
                id: string;
                active: boolean;
                name: string;
            } | null;
        } & {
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
        })[];
        total: number;
        page: number;
        pageSize: number;
    }>;
    byBarcode(code: string): Promise<{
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
    } | null>;
    one(id: string): Promise<{
        category: {
            id: string;
            active: boolean;
            name: string;
        } | null;
        movements: {
            id: string;
            createdAt: Date;
            notes: string | null;
            itemId: string;
            delta: import("@prisma/client/runtime/library").Decimal;
            reason: string;
            refType: string | null;
            refId: string | null;
        }[];
    } & {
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
    }>;
    create(body: any): Promise<{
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
    }>;
    update(id: string, body: any): Promise<{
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
    }>;
    adjust(id: string, body: {
        delta: number;
        notes?: string;
    }): Promise<[{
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
    }, {
        id: string;
        createdAt: Date;
        notes: string | null;
        itemId: string;
        delta: import("@prisma/client/runtime/library").Decimal;
        reason: string;
        refType: string | null;
        refId: string | null;
    }]>;
    listCategories(): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        active: boolean;
        name: string;
    }[]>;
    addCategory(body: {
        name: string;
    }): import(".prisma/client").Prisma.Prisma__ItemCategoryClient<{
        id: string;
        active: boolean;
        name: string;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
}
