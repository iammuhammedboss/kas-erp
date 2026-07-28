import { SettingsService } from './settings.service';
export declare class SettingsController {
    private settings;
    constructor(settings: SettingsService);
    list(): Promise<{
        [k: string]: import("@prisma/client/runtime/library").JsonValue;
    }>;
    uploadLogo(file: Express.Multer.File): Promise<{
        logo: string;
    }>;
    clearLogo(): Promise<{
        [x: string]: any;
    }>;
    one(key: string): Promise<any>;
    set(key: string, body: {
        value: any;
    }): Promise<{
        updatedAt: Date;
        key: string;
        value: import("@prisma/client/runtime/library").JsonValue;
    }>;
}
