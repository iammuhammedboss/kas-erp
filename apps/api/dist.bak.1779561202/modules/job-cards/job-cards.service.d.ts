import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { NumberingService } from '../numbering/numbering.service';
import { SettingsService } from '../settings/settings.service';
import { InsuranceClaimService } from '../insurance/insurance-claim.service';
export declare class JobCardsService {
    private prisma;
    private numbering;
    private settings;
    private insurance;
    constructor(prisma: PrismaService, numbering: NumberingService, settings: SettingsService, insurance: InsuranceClaimService);
    list(opts: {
        q?: string;
        statusId?: string;
        mechanicId?: string;
        page?: number;
        pageSize?: number;
    }): Promise<{
        items: ({
            customer: {
                id: string;
                name: string;
                type: import(".prisma/client").$Enums.CustomerType;
            };
            vehicle: {
                id: string;
                plateNumber: string;
                make: string;
                model: string;
                ownerName: string | null;
            };
            insuranceClaim: {
                id: string;
                vehicleOwnerName: string | null;
            } | null;
            status: {
                id: string;
                active: boolean;
                name: string;
                color: string | null;
                isFinal: boolean;
                position: number;
            } | null;
            priority: {
                id: string;
                active: boolean;
                name: string;
                color: string | null;
                position: number;
            } | null;
        } & {
            number: string;
            id: string;
            customerId: string;
            createdAt: Date;
            updatedAt: Date;
            date: Date;
            vehicleId: string;
            insuranceClaimId: string | null;
            qrPayload: string | null;
            sourceQuotationId: string | null;
            customerComplaint: string | null;
            serviceAdvisorNotes: string | null;
            internalRemarks: string | null;
            expectedDelivery: Date | null;
            priorityId: string | null;
            statusId: string | null;
            closedAt: Date | null;
            stickerPrintedAt: Date | null;
        })[];
        total: number;
        page: number;
        pageSize: number;
    }>;
    listStatuses(): Prisma.PrismaPromise<{
        id: string;
        active: boolean;
        name: string;
        color: string | null;
        isFinal: boolean;
        position: number;
    }[]>;
    listPriorities(): Prisma.PrismaPromise<{
        id: string;
        active: boolean;
        name: string;
        color: string | null;
        position: number;
    }[]>;
    findOne(id: string): Promise<{
        customer: {
            id: string;
            email: string | null;
            active: boolean;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            type: import(".prisma/client").$Enums.CustomerType;
            alias: string | null;
            code: string;
            vatin: string | null;
            mobile: string | null;
            address: string | null;
            contactPerson: string | null;
            paymentTermDays: number;
            openingBalance: Prisma.Decimal;
            notes: string | null;
        };
        vehicle: {
            id: string;
            customerId: string;
            createdAt: Date;
            updatedAt: Date;
            code: string;
            notes: string | null;
            status: string;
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
        insuranceClaim: ({
            insuranceCompany: {
                id: string;
                name: string;
                alias: string | null;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            notes: string | null;
            insuranceCompanyId: string;
            claimNumber: string | null;
            policyNumber: string | null;
            surveyorName: string | null;
            lpoNumber: string | null;
            approvalNumber: string | null;
            accidentDate: Date | null;
            vehicleOwnerName: string | null;
            vehiclePlate: string | null;
            approvalStatus: string;
            quotationSentAt: Date | null;
            approvedAt: Date | null;
        }) | null;
        items: {
            id: string;
            name: string;
            type: import(".prisma/client").$Enums.LineItemType;
            jobCardId: string;
            discount: Prisma.Decimal;
            position: number;
            vatPercent: Prisma.Decimal;
            description: string | null;
            unit: string | null;
            quantity: Prisma.Decimal;
            rate: Prisma.Decimal;
            amount: Prisma.Decimal;
            itemId: string | null;
        }[];
        status: {
            id: string;
            active: boolean;
            name: string;
            color: string | null;
            isFinal: boolean;
            position: number;
        } | null;
        photos: {
            id: string;
            createdAt: Date;
            notes: string | null;
            vehicleId: string;
            jobCardId: string | null;
            fileUrl: string;
            fileName: string;
            category: string;
            previewUrl: string | null;
            uploadedById: string | null;
        }[];
        damageReports: ({
            marks: {
                id: string;
                notes: string | null;
                damageReportId: string;
                categoryId: string | null;
                shape: string;
                geometry: Prisma.JsonValue;
                severity: string | null;
                closeupUrl: string | null;
                aiConfidence: number | null;
                acceptedByStaff: boolean;
            }[];
        } & {
            id: string;
            createdAt: Date;
            notes: string | null;
            vehicleId: string;
            jobCardId: string | null;
            quotationId: string | null;
            diagram: string | null;
            photoUrl: string | null;
            aiSource: string | null;
        })[];
        priority: {
            id: string;
            active: boolean;
            name: string;
            color: string | null;
            position: number;
        } | null;
        tasks: {
            id: string;
            name: string;
            notes: string | null;
            jobCardId: string;
            position: number;
            done: boolean;
            completedAt: Date | null;
            completedById: string | null;
        }[];
        assignments: ({
            user: {
                id: string;
                fullName: string;
            };
            department: {
                id: string;
                active: boolean;
                name: string;
                position: number;
            } | null;
        } & {
            id: string;
            jobCardId: string;
            userId: string;
            releasedAt: Date | null;
            assignedAt: Date;
            departmentId: string | null;
        })[];
    } & {
        number: string;
        id: string;
        customerId: string;
        createdAt: Date;
        updatedAt: Date;
        date: Date;
        vehicleId: string;
        insuranceClaimId: string | null;
        qrPayload: string | null;
        sourceQuotationId: string | null;
        customerComplaint: string | null;
        serviceAdvisorNotes: string | null;
        internalRemarks: string | null;
        expectedDelivery: Date | null;
        priorityId: string | null;
        statusId: string | null;
        closedAt: Date | null;
        stickerPrintedAt: Date | null;
    }>;
    findByQrPayload(payload: string): Promise<({
        customer: {
            id: string;
            email: string | null;
            active: boolean;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            type: import(".prisma/client").$Enums.CustomerType;
            alias: string | null;
            code: string;
            vatin: string | null;
            mobile: string | null;
            address: string | null;
            contactPerson: string | null;
            paymentTermDays: number;
            openingBalance: Prisma.Decimal;
            notes: string | null;
        };
        vehicle: {
            id: string;
            customerId: string;
            createdAt: Date;
            updatedAt: Date;
            code: string;
            notes: string | null;
            status: string;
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
        status: {
            id: string;
            active: boolean;
            name: string;
            color: string | null;
            isFinal: boolean;
            position: number;
        } | null;
    } & {
        number: string;
        id: string;
        customerId: string;
        createdAt: Date;
        updatedAt: Date;
        date: Date;
        vehicleId: string;
        insuranceClaimId: string | null;
        qrPayload: string | null;
        sourceQuotationId: string | null;
        customerComplaint: string | null;
        serviceAdvisorNotes: string | null;
        internalRemarks: string | null;
        expectedDelivery: Date | null;
        priorityId: string | null;
        statusId: string | null;
        closedAt: Date | null;
        stickerPrintedAt: Date | null;
    }) | null>;
    create(data: any): Promise<{
        items: {
            id: string;
            name: string;
            type: import(".prisma/client").$Enums.LineItemType;
            jobCardId: string;
            discount: Prisma.Decimal;
            position: number;
            vatPercent: Prisma.Decimal;
            description: string | null;
            unit: string | null;
            quantity: Prisma.Decimal;
            rate: Prisma.Decimal;
            amount: Prisma.Decimal;
            itemId: string | null;
        }[];
        tasks: {
            id: string;
            name: string;
            notes: string | null;
            jobCardId: string;
            position: number;
            done: boolean;
            completedAt: Date | null;
            completedById: string | null;
        }[];
    } & {
        number: string;
        id: string;
        customerId: string;
        createdAt: Date;
        updatedAt: Date;
        date: Date;
        vehicleId: string;
        insuranceClaimId: string | null;
        qrPayload: string | null;
        sourceQuotationId: string | null;
        customerComplaint: string | null;
        serviceAdvisorNotes: string | null;
        internalRemarks: string | null;
        expectedDelivery: Date | null;
        priorityId: string | null;
        statusId: string | null;
        closedAt: Date | null;
        stickerPrintedAt: Date | null;
    }>;
    update(id: string, data: any): Promise<{
        number: string;
        id: string;
        customerId: string;
        createdAt: Date;
        updatedAt: Date;
        date: Date;
        vehicleId: string;
        insuranceClaimId: string | null;
        qrPayload: string | null;
        sourceQuotationId: string | null;
        customerComplaint: string | null;
        serviceAdvisorNotes: string | null;
        internalRemarks: string | null;
        expectedDelivery: Date | null;
        priorityId: string | null;
        statusId: string | null;
        closedAt: Date | null;
        stickerPrintedAt: Date | null;
    }>;
    fromQuotation(quotationId: string): Promise<{
        items: {
            id: string;
            name: string;
            type: import(".prisma/client").$Enums.LineItemType;
            jobCardId: string;
            discount: Prisma.Decimal;
            position: number;
            vatPercent: Prisma.Decimal;
            description: string | null;
            unit: string | null;
            quantity: Prisma.Decimal;
            rate: Prisma.Decimal;
            amount: Prisma.Decimal;
            itemId: string | null;
        }[];
        tasks: {
            id: string;
            name: string;
            notes: string | null;
            jobCardId: string;
            position: number;
            done: boolean;
            completedAt: Date | null;
            completedById: string | null;
        }[];
    } & {
        number: string;
        id: string;
        customerId: string;
        createdAt: Date;
        updatedAt: Date;
        date: Date;
        vehicleId: string;
        insuranceClaimId: string | null;
        qrPayload: string | null;
        sourceQuotationId: string | null;
        customerComplaint: string | null;
        serviceAdvisorNotes: string | null;
        internalRemarks: string | null;
        expectedDelivery: Date | null;
        priorityId: string | null;
        statusId: string | null;
        closedAt: Date | null;
        stickerPrintedAt: Date | null;
    }>;
    duplicate(id: string): Promise<{
        items: {
            id: string;
            name: string;
            type: import(".prisma/client").$Enums.LineItemType;
            jobCardId: string;
            discount: Prisma.Decimal;
            position: number;
            vatPercent: Prisma.Decimal;
            description: string | null;
            unit: string | null;
            quantity: Prisma.Decimal;
            rate: Prisma.Decimal;
            amount: Prisma.Decimal;
            itemId: string | null;
        }[];
        tasks: {
            id: string;
            name: string;
            notes: string | null;
            jobCardId: string;
            position: number;
            done: boolean;
            completedAt: Date | null;
            completedById: string | null;
        }[];
    } & {
        number: string;
        id: string;
        customerId: string;
        createdAt: Date;
        updatedAt: Date;
        date: Date;
        vehicleId: string;
        insuranceClaimId: string | null;
        qrPayload: string | null;
        sourceQuotationId: string | null;
        customerComplaint: string | null;
        serviceAdvisorNotes: string | null;
        internalRemarks: string | null;
        expectedDelivery: Date | null;
        priorityId: string | null;
        statusId: string | null;
        closedAt: Date | null;
        stickerPrintedAt: Date | null;
    }>;
    delete(id: string): Promise<void>;
    setStatus(id: string, statusId: string): Promise<{
        number: string;
        id: string;
        customerId: string;
        createdAt: Date;
        updatedAt: Date;
        date: Date;
        vehicleId: string;
        insuranceClaimId: string | null;
        qrPayload: string | null;
        sourceQuotationId: string | null;
        customerComplaint: string | null;
        serviceAdvisorNotes: string | null;
        internalRemarks: string | null;
        expectedDelivery: Date | null;
        priorityId: string | null;
        statusId: string | null;
        closedAt: Date | null;
        stickerPrintedAt: Date | null;
    }>;
    assignMechanic(id: string, userId: string, departmentId?: string): Promise<{
        id: string;
        jobCardId: string;
        userId: string;
        releasedAt: Date | null;
        assignedAt: Date;
        departmentId: string | null;
    }>;
    releaseAssignment(assignmentId: string): Promise<{
        id: string;
        jobCardId: string;
        userId: string;
        releasedAt: Date | null;
        assignedAt: Date;
        departmentId: string | null;
    }>;
    toggleTask(jobCardId: string, taskId: string, done: boolean, userId: string): Promise<{
        id: string;
        name: string;
        notes: string | null;
        jobCardId: string;
        position: number;
        done: boolean;
        completedAt: Date | null;
        completedById: string | null;
    }>;
    addTasks(jobCardId: string, tasks: {
        name: string;
    }[]): Promise<Prisma.BatchPayload>;
    close(id: string): Promise<{
        number: string;
        id: string;
        customerId: string;
        createdAt: Date;
        updatedAt: Date;
        date: Date;
        vehicleId: string;
        insuranceClaimId: string | null;
        qrPayload: string | null;
        sourceQuotationId: string | null;
        customerComplaint: string | null;
        serviceAdvisorNotes: string | null;
        internalRemarks: string | null;
        expectedDelivery: Date | null;
        priorityId: string | null;
        statusId: string | null;
        closedAt: Date | null;
        stickerPrintedAt: Date | null;
    }>;
}
