import { PrismaService } from '../../prisma/prisma.service';
export declare class PhotosService {
    private prisma;
    constructor(prisma: PrismaService);
    private uploadDir;
    save(file: Express.Multer.File, params: {
        vehicleId: string;
        jobCardId?: string;
        category: string;
        notes?: string;
        uploadedById?: string;
    }): Promise<{
        id: string;
        createdAt: Date;
        notes: string | null;
        vehicleId: string;
        jobCardId: string | null;
        fileUrl: string;
        fileName: string;
        category: string;
        previewUrl: string | null;
        uploadedById: string | null;
    }>;
    list(vehicleId: string, jobCardId?: string): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        createdAt: Date;
        notes: string | null;
        vehicleId: string;
        jobCardId: string | null;
        fileUrl: string;
        fileName: string;
        category: string;
        previewUrl: string | null;
        uploadedById: string | null;
    }[]>;
    remove(id: string): Promise<{
        id: string;
        createdAt: Date;
        notes: string | null;
        vehicleId: string;
        jobCardId: string | null;
        fileUrl: string;
        fileName: string;
        category: string;
        previewUrl: string | null;
        uploadedById: string | null;
    }>;
}
