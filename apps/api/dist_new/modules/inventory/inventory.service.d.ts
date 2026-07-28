import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
export declare class InventoryService {
    private prisma;
    constructor(prisma: PrismaService);
    listItems(opts: {
        q?: string;
        categoryId?: string;
        lowStock?: boolean;
        page?: number;
        pageSize?: number;
    }): Promise<{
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
            vatPercent: Prisma.Decimal;
            categoryId: string | null;
            barcode: string | null;
            purchaseRate: Prisma.Decimal;
            sellingRate: Prisma.Decimal;
            openingStock: Prisma.Decimal;
            currentStock: Prisma.Decimal;
            minStock: Prisma.Decimal;
            supplierId: string | null;
        })[];
        total: number;
        page: number;
        pageSize: number;
    }>;
    create(data: any): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        code: string;
        name: string;
        alias: string | null;
        type: import(".prisma/client").$Enums.LineItemType;
        active: boolean;
        unit: string;
        vatPercent: Prisma.Decimal;
        categoryId: string | null;
        barcode: string | null;
        purchaseRate: Prisma.Decimal;
        sellingRate: Prisma.Decimal;
        openingStock: Prisma.Decimal;
        currentStock: Prisma.Decimal;
        minStock: Prisma.Decimal;
        supplierId: string | null;
    }>;
    update(id: string, data: any): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        code: string;
        name: string;
        alias: string | null;
        type: import(".prisma/client").$Enums.LineItemType;
        active: boolean;
        unit: string;
        vatPercent: Prisma.Decimal;
        categoryId: string | null;
        barcode: string | null;
        purchaseRate: Prisma.Decimal;
        sellingRate: Prisma.Decimal;
        openingStock: Prisma.Decimal;
        currentStock: Prisma.Decimal;
        minStock: Prisma.Decimal;
        supplierId: string | null;
    }>;
    getOne(id: string): Promise<{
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
            delta: Prisma.Decimal;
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
        vatPercent: Prisma.Decimal;
        categoryId: string | null;
        barcode: string | null;
        purchaseRate: Prisma.Decimal;
        sellingRate: Prisma.Decimal;
        openingStock: Prisma.Decimal;
        currentStock: Prisma.Decimal;
        minStock: Prisma.Decimal;
        supplierId: string | null;
    }>;
    lookupByBarcode(barcode: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        code: string;
        name: string;
        alias: string | null;
        type: import(".prisma/client").$Enums.LineItemType;
        active: boolean;
        unit: string;
        vatPercent: Prisma.Decimal;
        categoryId: string | null;
        barcode: string | null;
        purchaseRate: Prisma.Decimal;
        sellingRate: Prisma.Decimal;
        openingStock: Prisma.Decimal;
        currentStock: Prisma.Decimal;
        minStock: Prisma.Decimal;
        supplierId: string | null;
    } | null>;
    adjust(id: string, delta: number, notes?: string): Promise<[{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        code: string;
        name: string;
        alias: string | null;
        type: import(".prisma/client").$Enums.LineItemType;
        active: boolean;
        unit: string;
        vatPercent: Prisma.Decimal;
        categoryId: string | null;
        barcode: string | null;
        purchaseRate: Prisma.Decimal;
        sellingRate: Prisma.Decimal;
        openingStock: Prisma.Decimal;
        currentStock: Prisma.Decimal;
        minStock: Prisma.Decimal;
        supplierId: string | null;
    }, {
        id: string;
        createdAt: Date;
        notes: string | null;
        itemId: string;
        refType: string | null;
        refId: string | null;
        delta: Prisma.Decimal;
        reason: string;
    }]>;
    listCategories(): Prisma.PrismaPromise<{
        id: string;
        name: string;
        active: boolean;
    }[]>;
    createCategory(name: string): Prisma.Prisma__ItemCategoryClient<{
        id: string;
        name: string;
        active: boolean;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    private nextCode;
}
