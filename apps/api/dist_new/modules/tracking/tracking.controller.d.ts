import type { Response } from 'express';
import { PrismaService } from '../../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { PhotosService } from '../photos/photos.service';
export declare class TrackingController {
    private prisma;
    private settings;
    private photos;
    constructor(prisma: PrismaService, settings: SettingsService, photos: PhotosService);
    track(vehicleCode?: string, jobCardNumber?: string, qr?: string): Promise<{
        quotationNumber?: string | undefined;
        garage: {
            name: any;
            phone: any;
            email: any;
        };
        vehicle: {
            plate: string;
            make: string;
            model: string;
            code: string;
        };
        jobCard: {
            number: string;
            receivedAt: Date;
            expectedDelivery: Date | null;
            status: string;
            statusColor: string | null | undefined;
        };
        timeline: {
            at: Date;
            label: string;
        }[];
        photos: {
            id: string;
            category: string;
            fileUrl: string;
            previewUrl: string | null;
        }[];
        reportUrl: string | null;
    }>;
    report(res: Response, vehicleCode?: string, jobCardNumber?: string, qr?: string): Promise<void>;
    private resolveJob;
}
