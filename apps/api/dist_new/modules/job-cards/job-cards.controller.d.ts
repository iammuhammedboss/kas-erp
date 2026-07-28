import type { Response } from 'express';
import { RequestUser } from '../../common/decorators/current-user.decorator';
import { LineItemDto } from '../../common/dtos/line-item.dto';
import { InsuranceInputDto } from '../../common/dtos/insurance-input.dto';
import { JobCardsService } from './job-cards.service';
import { SettingsService } from '../settings/settings.service';
declare class TaskInputDto {
    name: string;
}
declare class CreateJobCardDto {
    customerId: string;
    vehicleId: string;
    insuranceClaimId?: string;
    insurance?: InsuranceInputDto;
    sourceQuotationId?: string;
    receptionChecklist?: Record<string, boolean>;
    jobType?: string;
    customerComplaint?: string;
    serviceAdvisorNotes?: string;
    internalRemarks?: string;
    expectedDelivery?: string;
    priorityId?: string;
    statusId?: string;
    items?: LineItemDto[];
    tasks?: TaskInputDto[];
}
declare class UpdateJobCardDto {
    customerId?: string;
    vehicleId?: string;
    insuranceClaimId?: string;
    insurance?: InsuranceInputDto;
    receptionChecklist?: Record<string, boolean>;
    jobType?: string;
    customerComplaint?: string;
    serviceAdvisorNotes?: string;
    internalRemarks?: string;
    expectedDelivery?: string;
    priorityId?: string;
    statusId?: string;
    items?: LineItemDto[];
}
declare class StatusDto {
    statusId: string;
}
declare class AssignDto {
    userId: string;
    departmentId?: string;
}
declare class TasksAddDto {
    tasks: TaskInputDto[];
}
declare class TaskToggleDto {
    done: boolean;
}
export declare class JobCardsController {
    private svc;
    private settings;
    constructor(svc: JobCardsService, settings: SettingsService);
    list(q?: string, statusId?: string, mechanicId?: string, page?: string, pageSize?: string): Promise<{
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
            priority: {
                id: string;
                name: string;
                active: boolean;
                color: string | null;
                position: number;
            } | null;
            status: {
                id: string;
                name: string;
                active: boolean;
                color: string | null;
                position: number;
                isFinal: boolean;
            } | null;
        } & {
            number: string;
            id: string;
            date: Date;
            customerId: string;
            vehicleId: string;
            insuranceClaimId: string | null;
            sourceQuotationId: string | null;
            receptionChecklist: import("@prisma/client/runtime/library").JsonValue | null;
            jobType: string | null;
            customerComplaint: string | null;
            serviceAdvisorNotes: string | null;
            internalRemarks: string | null;
            expectedDelivery: Date | null;
            priorityId: string | null;
            statusId: string | null;
            closedAt: Date | null;
            qrPayload: string | null;
            stickerPrintedAt: Date | null;
            createdAt: Date;
            updatedAt: Date;
        })[];
        total: number;
        page: number;
        pageSize: number;
    }>;
    statuses(): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        name: string;
        active: boolean;
        color: string | null;
        position: number;
        isFinal: boolean;
    }[]>;
    priorities(): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        name: string;
        active: boolean;
        color: string | null;
        position: number;
    }[]>;
    one(id: string): Promise<{
        customer: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            code: string;
            name: string;
            alias: string | null;
            type: import(".prisma/client").$Enums.CustomerType;
            mobile: string | null;
            email: string | null;
            address: string | null;
            vatin: string | null;
            contactPerson: string | null;
            paymentTermDays: number;
            openingBalance: import("@prisma/client/runtime/library").Decimal;
            notes: string | null;
            active: boolean;
            insuranceCompanyId: string | null;
        };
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
        insuranceClaim: ({
            insuranceCompany: {
                id: string;
                name: string;
                alias: string | null;
                address: string | null;
                vatin: string | null;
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
        priority: {
            id: string;
            name: string;
            active: boolean;
            color: string | null;
            position: number;
        } | null;
        status: {
            id: string;
            name: string;
            active: boolean;
            color: string | null;
            position: number;
            isFinal: boolean;
        } | null;
        items: {
            id: string;
            name: string;
            type: import(".prisma/client").$Enums.LineItemType;
            position: number;
            jobCardId: string;
            itemId: string | null;
            description: string | null;
            unit: string | null;
            quantity: import("@prisma/client/runtime/library").Decimal;
            rate: import("@prisma/client/runtime/library").Decimal;
            discount: import("@prisma/client/runtime/library").Decimal;
            vatPercent: import("@prisma/client/runtime/library").Decimal;
            amount: import("@prisma/client/runtime/library").Decimal;
        }[];
        tasks: {
            id: string;
            name: string;
            notes: string | null;
            position: number;
            jobCardId: string;
            done: boolean;
            completedAt: Date | null;
            completedById: string | null;
        }[];
        assignments: ({
            department: {
                id: string;
                name: string;
                active: boolean;
                position: number;
            } | null;
            user: {
                id: string;
                fullName: string;
            };
        } & {
            id: string;
            jobCardId: string;
            userId: string;
            departmentId: string | null;
            assignedAt: Date;
            releasedAt: Date | null;
        })[];
        photos: {
            id: string;
            vehicleId: string;
            createdAt: Date;
            notes: string | null;
            jobCardId: string | null;
            category: string;
            fileUrl: string;
            previewUrl: string | null;
            fileName: string;
            uploadedById: string | null;
        }[];
        damageReports: ({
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
        })[];
    } & {
        number: string;
        id: string;
        date: Date;
        customerId: string;
        vehicleId: string;
        insuranceClaimId: string | null;
        sourceQuotationId: string | null;
        receptionChecklist: import("@prisma/client/runtime/library").JsonValue | null;
        jobType: string | null;
        customerComplaint: string | null;
        serviceAdvisorNotes: string | null;
        internalRemarks: string | null;
        expectedDelivery: Date | null;
        priorityId: string | null;
        statusId: string | null;
        closedAt: Date | null;
        qrPayload: string | null;
        stickerPrintedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    create(body: CreateJobCardDto): Promise<{
        items: {
            id: string;
            name: string;
            type: import(".prisma/client").$Enums.LineItemType;
            position: number;
            jobCardId: string;
            itemId: string | null;
            description: string | null;
            unit: string | null;
            quantity: import("@prisma/client/runtime/library").Decimal;
            rate: import("@prisma/client/runtime/library").Decimal;
            discount: import("@prisma/client/runtime/library").Decimal;
            vatPercent: import("@prisma/client/runtime/library").Decimal;
            amount: import("@prisma/client/runtime/library").Decimal;
        }[];
        tasks: {
            id: string;
            name: string;
            notes: string | null;
            position: number;
            jobCardId: string;
            done: boolean;
            completedAt: Date | null;
            completedById: string | null;
        }[];
    } & {
        number: string;
        id: string;
        date: Date;
        customerId: string;
        vehicleId: string;
        insuranceClaimId: string | null;
        sourceQuotationId: string | null;
        receptionChecklist: import("@prisma/client/runtime/library").JsonValue | null;
        jobType: string | null;
        customerComplaint: string | null;
        serviceAdvisorNotes: string | null;
        internalRemarks: string | null;
        expectedDelivery: Date | null;
        priorityId: string | null;
        statusId: string | null;
        closedAt: Date | null;
        qrPayload: string | null;
        stickerPrintedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    update(id: string, body: UpdateJobCardDto): Promise<{
        number: string;
        id: string;
        date: Date;
        customerId: string;
        vehicleId: string;
        insuranceClaimId: string | null;
        sourceQuotationId: string | null;
        receptionChecklist: import("@prisma/client/runtime/library").JsonValue | null;
        jobType: string | null;
        customerComplaint: string | null;
        serviceAdvisorNotes: string | null;
        internalRemarks: string | null;
        expectedDelivery: Date | null;
        priorityId: string | null;
        statusId: string | null;
        closedAt: Date | null;
        qrPayload: string | null;
        stickerPrintedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    fromQuotation(id: string): Promise<{
        items: {
            id: string;
            name: string;
            type: import(".prisma/client").$Enums.LineItemType;
            position: number;
            jobCardId: string;
            itemId: string | null;
            description: string | null;
            unit: string | null;
            quantity: import("@prisma/client/runtime/library").Decimal;
            rate: import("@prisma/client/runtime/library").Decimal;
            discount: import("@prisma/client/runtime/library").Decimal;
            vatPercent: import("@prisma/client/runtime/library").Decimal;
            amount: import("@prisma/client/runtime/library").Decimal;
        }[];
        tasks: {
            id: string;
            name: string;
            notes: string | null;
            position: number;
            jobCardId: string;
            done: boolean;
            completedAt: Date | null;
            completedById: string | null;
        }[];
    } & {
        number: string;
        id: string;
        date: Date;
        customerId: string;
        vehicleId: string;
        insuranceClaimId: string | null;
        sourceQuotationId: string | null;
        receptionChecklist: import("@prisma/client/runtime/library").JsonValue | null;
        jobType: string | null;
        customerComplaint: string | null;
        serviceAdvisorNotes: string | null;
        internalRemarks: string | null;
        expectedDelivery: Date | null;
        priorityId: string | null;
        statusId: string | null;
        closedAt: Date | null;
        qrPayload: string | null;
        stickerPrintedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    dup(id: string): Promise<{
        items: {
            id: string;
            name: string;
            type: import(".prisma/client").$Enums.LineItemType;
            position: number;
            jobCardId: string;
            itemId: string | null;
            description: string | null;
            unit: string | null;
            quantity: import("@prisma/client/runtime/library").Decimal;
            rate: import("@prisma/client/runtime/library").Decimal;
            discount: import("@prisma/client/runtime/library").Decimal;
            vatPercent: import("@prisma/client/runtime/library").Decimal;
            amount: import("@prisma/client/runtime/library").Decimal;
        }[];
        tasks: {
            id: string;
            name: string;
            notes: string | null;
            position: number;
            jobCardId: string;
            done: boolean;
            completedAt: Date | null;
            completedById: string | null;
        }[];
    } & {
        number: string;
        id: string;
        date: Date;
        customerId: string;
        vehicleId: string;
        insuranceClaimId: string | null;
        sourceQuotationId: string | null;
        receptionChecklist: import("@prisma/client/runtime/library").JsonValue | null;
        jobType: string | null;
        customerComplaint: string | null;
        serviceAdvisorNotes: string | null;
        internalRemarks: string | null;
        expectedDelivery: Date | null;
        priorityId: string | null;
        statusId: string | null;
        closedAt: Date | null;
        qrPayload: string | null;
        stickerPrintedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    remove(id: string): Promise<void>;
    setStatus(id: string, body: StatusDto): Promise<{
        number: string;
        id: string;
        date: Date;
        customerId: string;
        vehicleId: string;
        insuranceClaimId: string | null;
        sourceQuotationId: string | null;
        receptionChecklist: import("@prisma/client/runtime/library").JsonValue | null;
        jobType: string | null;
        customerComplaint: string | null;
        serviceAdvisorNotes: string | null;
        internalRemarks: string | null;
        expectedDelivery: Date | null;
        priorityId: string | null;
        statusId: string | null;
        closedAt: Date | null;
        qrPayload: string | null;
        stickerPrintedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    assign(id: string, body: AssignDto): Promise<{
        id: string;
        jobCardId: string;
        userId: string;
        departmentId: string | null;
        assignedAt: Date;
        releasedAt: Date | null;
    }>;
    release(id: string): Promise<{
        id: string;
        jobCardId: string;
        userId: string;
        departmentId: string | null;
        assignedAt: Date;
        releasedAt: Date | null;
    }>;
    toggleTask(id: string, taskId: string, body: TaskToggleDto, user: RequestUser): Promise<{
        id: string;
        name: string;
        notes: string | null;
        position: number;
        jobCardId: string;
        done: boolean;
        completedAt: Date | null;
        completedById: string | null;
    }>;
    addTasks(id: string, body: TasksAddDto): Promise<import(".prisma/client").Prisma.BatchPayload>;
    close(id: string): Promise<{
        number: string;
        id: string;
        date: Date;
        customerId: string;
        vehicleId: string;
        insuranceClaimId: string | null;
        sourceQuotationId: string | null;
        receptionChecklist: import("@prisma/client/runtime/library").JsonValue | null;
        jobType: string | null;
        customerComplaint: string | null;
        serviceAdvisorNotes: string | null;
        internalRemarks: string | null;
        expectedDelivery: Date | null;
        priorityId: string | null;
        statusId: string | null;
        closedAt: Date | null;
        qrPayload: string | null;
        stickerPrintedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    pdf(id: string, res: Response): Promise<void>;
}
export {};
