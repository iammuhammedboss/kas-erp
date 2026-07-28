import type { Response } from 'express';
import { PrismaService } from '../../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
export declare class StickersController {
    private prisma;
    private settings;
    constructor(prisma: PrismaService, settings: SettingsService);
    png(id: string, res: Response): Promise<void>;
    pdf(id: string, res: Response, size?: string): Promise<void>;
}
