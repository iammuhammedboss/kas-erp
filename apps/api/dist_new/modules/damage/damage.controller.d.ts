import { PrismaService } from '../../prisma/prisma.service';
export declare class DamageController {
    private prisma;
    constructor(prisma: PrismaService);
    categories(): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        name: string;
        active: boolean;
        position: number;
    }[]>;
    createCategory(body: {
        name: string;
        position?: number;
    }): import(".prisma/client").Prisma.Prisma__DamageCategoryClient<{
        id: string;
        name: string;
        active: boolean;
        position: number;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    list(): import(".prisma/client").Prisma.PrismaPromise<({
        vehicle: {
            plateNumber: string;
            make: string;
        };
        marks: {
            id: string;
            notes: string | null;
            damageReportId: string;
            categoryId: string | null;
            shape: string;
            geometry: import("@prisma/client/runtime/library").JsonValue;
            severity: string | null;
            closeupUrl: string | null;
            aiConfidence: number | null;
            acceptedByStaff: boolean;
        }[];
    } & {
        id: string;
        vehicleId: string;
        createdAt: Date;
        notes: string | null;
        jobCardId: string | null;
        quotationId: string | null;
        diagram: string | null;
        photoUrl: string | null;
        aiSource: string | null;
    })[]>;
    one(id: string): import(".prisma/client").Prisma.Prisma__DamageReportClient<({
        vehicle: {
            id: string;
            customerId: string;
            createdAt: Date;
            updatedAt: Date;
            status: string;
            code: string;
            notes: string | null;
            plateNumber: string;
            make: string;
            model: string;
            year: number | null;
            color: string | null;
            chassisNumber: string | null;
            engineNumber: string | null;
            odometer: number | null;
            fuelLevel: string | null;
            registrationExpiry: Date | null;
            receivedAt: Date | null;
            deliveredAt: Date | null;
            ownerName: string | null;
            ownerMobile: string | null;
        };
        marks: ({
            category: {
                id: string;
                name: string;
                active: boolean;
                position: number;
            } | null;
        } & {
            id: string;
            notes: string | null;
            damageReportId: string;
            categoryId: string | null;
            shape: string;
            geometry: import("@prisma/client/runtime/library").JsonValue;
            severity: string | null;
            closeupUrl: string | null;
            aiConfidence: number | null;
            acceptedByStaff: boolean;
        })[];
    } & {
        id: string;
        vehicleId: string;
        createdAt: Date;
        notes: string | null;
        jobCardId: string | null;
        quotationId: string | null;
        diagram: string | null;
        photoUrl: string | null;
        aiSource: string | null;
    }) | null, null, import("@prisma/client/runtime/library").DefaultArgs>;
    createReport(body: any): import(".prisma/client").Prisma.Prisma__DamageReportClient<{
        marks: {
            id: string;
            notes: string | null;
            damageReportId: string;
            categoryId: string | null;
            shape: string;
            geometry: import("@prisma/client/runtime/library").JsonValue;
            severity: string | null;
            closeupUrl: string | null;
            aiConfidence: number | null;
            acceptedByStaff: boolean;
        }[];
    } & {
        id: string;
        vehicleId: string;
        createdAt: Date;
        notes: string | null;
        jobCardId: string | null;
        quotationId: string | null;
        diagram: string | null;
        photoUrl: string | null;
        aiSource: string | null;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    addMark(id: string, body: any): import(".prisma/client").Prisma.Prisma__DamageMarkClient<{
        id: string;
        notes: string | null;
        damageReportId: string;
        categoryId: string | null;
        shape: string;
        geometry: import("@prisma/client/runtime/library").JsonValue;
        severity: string | null;
        closeupUrl: string | null;
        aiConfidence: number | null;
        acceptedByStaff: boolean;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    updateMark(id: string, body: any): import(".prisma/client").Prisma.Prisma__DamageMarkClient<{
        id: string;
        notes: string | null;
        damageReportId: string;
        categoryId: string | null;
        shape: string;
        geometry: import("@prisma/client/runtime/library").JsonValue;
        severity: string | null;
        closeupUrl: string | null;
        aiConfidence: number | null;
        acceptedByStaff: boolean;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    deleteMark(id: string): import(".prisma/client").Prisma.Prisma__DamageMarkClient<{
        id: string;
        notes: string | null;
        damageReportId: string;
        categoryId: string | null;
        shape: string;
        geometry: import("@prisma/client/runtime/library").JsonValue;
        severity: string | null;
        closeupUrl: string | null;
        aiConfidence: number | null;
        acceptedByStaff: boolean;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
}
