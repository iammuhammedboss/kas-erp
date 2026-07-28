import { DocType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
interface AllocateOptions {
    docType: DocType;
    customerId?: string | null;
    financialYear?: string | null;
    branchCode?: string | null;
}
export declare class NumberingService {
    private prisma;
    constructor(prisma: PrismaService);
    allocate(opts: AllocateOptions): Promise<string>;
}
export {};
