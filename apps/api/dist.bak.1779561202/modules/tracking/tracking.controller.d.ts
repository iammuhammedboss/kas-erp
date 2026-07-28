import { PrismaService } from '../../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
export declare class TrackingController {
    private prisma;
    private settings;
    constructor(prisma: PrismaService, settings: SettingsService);
    track(vehicleCode?: string, jobCardNumber?: string, qr?: string): Promise<{
        quotationNumber?: string | undefined;
        garage: {
            name: any;
            phone: any;
            email: any;
        };
        vehicle: {
            plate: any;
            make: any;
            model: any;
            code: any;
        };
        jobCard: {
            number: any;
            receivedAt: any;
            expectedDelivery: any;
            status: any;
            statusColor: any;
        };
        timeline: {
            at: Date;
            label: string;
        }[];
        photos: any;
    }>;
}
