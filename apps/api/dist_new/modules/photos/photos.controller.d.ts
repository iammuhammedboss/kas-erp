import type { Response } from 'express';
import { RequestUser } from '../../common/decorators/current-user.decorator';
import { PhotosService } from './photos.service';
export declare class PhotosController {
    private svc;
    constructor(svc: PhotosService);
    list(vehicleId: string, jobCardId?: string): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        vehicleId: string;
        createdAt: Date;
        notes: string | null;
        jobCardId: string | null;
        category: string;
        fileUrl: string;
        previewUrl: string | null;
        fileName: string;
        uploadedById: string | null;
    }[]>;
    upload(file: Express.Multer.File, body: {
        vehicleId: string;
        jobCardId?: string;
        category: string;
        notes?: string;
    }, user: RequestUser): Promise<{
        id: string;
        vehicleId: string;
        createdAt: Date;
        notes: string | null;
        jobCardId: string | null;
        category: string;
        fileUrl: string;
        previewUrl: string | null;
        fileName: string;
        uploadedById: string | null;
    }>;
    vehiclePhotosPdf(vehicleId: string, res: Response, title?: string): Promise<void>;
    remove(id: string): Promise<{
        id: string;
        vehicleId: string;
        createdAt: Date;
        notes: string | null;
        jobCardId: string | null;
        category: string;
        fileUrl: string;
        previewUrl: string | null;
        fileName: string;
        uploadedById: string | null;
    }>;
}
