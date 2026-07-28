import type { Writable } from 'stream';
import { Company } from '../../common/pdf/doc-layout';
export interface VehicleReportVehicle {
    code?: string;
    plateNumber?: string;
    make?: string;
    model?: string;
    year?: number | string | null;
    color?: string | null;
    chassisNumber?: string | null;
    ownerName?: string | null;
    customer?: {
        name?: string | null;
    } | null;
}
export interface VehicleReportPhoto {
    fileUrl?: string | null;
    previewUrl?: string | null;
    category?: string | null;
    notes?: string | null;
}
export interface VehicleReportOpts {
    title?: string;
    date?: Date;
}
export declare function renderVehicleReportPdf(out: Writable, vehicle: VehicleReportVehicle, photos: VehicleReportPhoto[], company: Company, opts?: VehicleReportOpts): Promise<void>;
