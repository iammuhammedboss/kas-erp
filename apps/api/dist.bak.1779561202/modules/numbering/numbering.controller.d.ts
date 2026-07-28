import { DocType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
export declare class NumberingController {
    private prisma;
    constructor(prisma: PrismaService);
    list(docType?: DocType): import(".prisma/client").Prisma.PrismaPromise<({
        customer: {
            id: string;
            name: string;
            alias: string | null;
        } | null;
    } & {
        id: string;
        active: boolean;
        customerId: string | null;
        createdAt: Date;
        updatedAt: Date;
        prefix: string;
        startNumber: number;
        padding: number;
        financialYear: string | null;
        docType: import(".prisma/client").$Enums.DocType;
        customerAlias: string | null;
        branchCode: string | null;
        nextNumber: number;
        separator: string;
    })[]>;
    create(body: any): import(".prisma/client").Prisma.Prisma__DocumentNumberSeriesClient<{
        id: string;
        active: boolean;
        customerId: string | null;
        createdAt: Date;
        updatedAt: Date;
        prefix: string;
        startNumber: number;
        padding: number;
        financialYear: string | null;
        docType: import(".prisma/client").$Enums.DocType;
        customerAlias: string | null;
        branchCode: string | null;
        nextNumber: number;
        separator: string;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    update(id: string, body: any): import(".prisma/client").Prisma.Prisma__DocumentNumberSeriesClient<{
        id: string;
        active: boolean;
        customerId: string | null;
        createdAt: Date;
        updatedAt: Date;
        prefix: string;
        startNumber: number;
        padding: number;
        financialYear: string | null;
        docType: import(".prisma/client").$Enums.DocType;
        customerAlias: string | null;
        branchCode: string | null;
        nextNumber: number;
        separator: string;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    remove(id: string): import(".prisma/client").Prisma.Prisma__DocumentNumberSeriesClient<{
        id: string;
        active: boolean;
        customerId: string | null;
        createdAt: Date;
        updatedAt: Date;
        prefix: string;
        startNumber: number;
        padding: number;
        financialYear: string | null;
        docType: import(".prisma/client").$Enums.DocType;
        customerAlias: string | null;
        branchCode: string | null;
        nextNumber: number;
        separator: string;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
}
