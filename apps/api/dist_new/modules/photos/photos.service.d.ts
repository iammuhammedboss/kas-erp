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
    renderVehiclePhotosPdf(vehicleId: string, res: Response, title?: string, categories?: string[]): Promise<void>;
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
