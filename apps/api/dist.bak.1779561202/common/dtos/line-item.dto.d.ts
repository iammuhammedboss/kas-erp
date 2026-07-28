import { LineItemType } from '@prisma/client';
export declare class LineItemDto {
    type: LineItemType;
    itemId?: string;
    name: string;
    description?: string;
    unit?: string;
    quantity: number;
    rate: number;
    discount?: number;
    vatPercent?: number;
}
