import { LineItemType } from '@prisma/client';
import { InventoryService } from './inventory.service';
declare class ItemDto {
    name: string;
    code?: string;
    alias?: string;
    categoryId?: string;
    unit?: string;
    type?: LineItemType;
    purchaseRate?: number;
    sellingRate?: number;
    vatPercent?: number;
    openingStock?: number;
    minStock?: number;
    barcode?: string;
    supplierId?: string;
    active?: boolean;
}
declare class ItemUpdateDto {
    name?: string;
    code?: string;
    alias?: string;
    categoryId?: string;
    unit?: string;
    type?: LineItemType;
    purchaseRate?: number;
    sellingRate?: number;
    vatPercent?: number;
    openingStock?: number;
    minStock?: number;
    barcode?: string;
    supplierId?: string;
    active?: boolean;
}
declare class AdjustDto {
    delta: number;
    notes?: string;
}
declare class CategoryDto {
    name: string;
}
export declare class InventoryController {
    private svc;
    constructor(svc: InventoryService);
    list(q?: string, categoryId?: string, lowStock?: string, page?: string, pageSize?: string): Promise<{
        items: ({
            category: {
                id: string;
                name: string;
                active: boolean;
            } | null;
        } & {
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
        })[];
        total: number;
        page: number;
        pageSize: number;
    }>;
    byBarcode(code: string): Promise<{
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
    } | null>;
    one(id: string): Promise<{
        category: {
            id: string;
            name: string;
            active: boolean;
        } | null;
        movements: {
            id: string;
            createdAt: Date;
            notes: string | null;
            itemId: string;
            refType: string | null;
            refId: string | null;
            delta: import("@prisma/client/runtime/library").Decimal;
            reason: string;
        }[];
    } & {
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
    }>;
    create(body: ItemDto): Promise<{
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
    }>;
    update(id: string, body: ItemUpdateDto): Promise<{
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
    }>;
    adjust(id: string, body: AdjustDto): Promise<[{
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
    }, {
        id: string;
        createdAt: Date;
        notes: string | null;
        itemId: string;
        refType: string | null;
        refId: string | null;
        delta: import("@prisma/client/runtime/library").Decimal;
        reason: string;
    }]>;
    listCategories(): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        name: string;
        active: boolean;
    }[]>;
    addCategory(body: CategoryDto): import(".prisma/client").Prisma.Prisma__ItemCategoryClient<{
        id: string;
        name: string;
        active: boolean;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
}
export {};
