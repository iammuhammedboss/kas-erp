import { SettingsService } from './settings.service';
export declare class SettingsController {
    private settings;
    constructor(settings: SettingsService);
    list(): Promise<{
        [k: string]: import("@prisma/client/runtime/library").JsonValue;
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
