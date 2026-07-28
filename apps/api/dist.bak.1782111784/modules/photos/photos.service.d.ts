import type { Response } from 'express';
import { PrismaService } from '../../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
export declare class PhotosService {
    private prisma;
    private settings;
    constructor(prisma: PrismaService, settings: SettingsService);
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
    renderVehiclePhotosPdf(vehicleId: string, res: Response, title?: string, categories?: string[]): Promise<void>;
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
