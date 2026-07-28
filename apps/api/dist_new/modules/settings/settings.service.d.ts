import { PrismaService } from '../../prisma/prisma.service';
export declare const SETTING_KEYS: {
    readonly COMPANY: "company";
    readonly VAT_PERCENT: "vatPercent";
    readonly CURRENCY: "currency";
    readonly ROUND_OFF_ENABLED: "roundOffEnabled";
    readonly DISCOUNT_ENABLED: "discountEnabled";
    readonly MANDATORY_PHOTOS: "mandatoryPhotos";
    readonly CUSTOMER_PRIVACY: "customerPrivacy";
    readonly STICKER_DEFAULT: "stickerDefault";
};
export declare class SettingsService {
    private prisma;
    constructor(prisma: PrismaService);
    get<T = any>(key: string, fallback?: T): Promise<T | undefined>;
    getAll(): Promise<{
        [k: string]: import("@prisma/client/runtime/library").JsonValue;
    }>;
    set(key: string, value: any): Promise<{
        updatedAt: Date;
        key: string;
        value: import("@prisma/client/runtime/library").JsonValue;
    }>;
    vatPercent(): Promise<number>;
    private uploadDir;
    uploadLogo(file: Express.Multer.File): Promise<{
        logo: string;
    }>;
    clearLogo(): Promise<{
        [x: string]: any;
    }>;
    private deleteUpload;
}
