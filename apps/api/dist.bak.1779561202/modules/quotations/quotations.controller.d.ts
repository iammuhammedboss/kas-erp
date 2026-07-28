import { QuotationStatus } from '@prisma/client';
import { LineItemDto } from '../../common/dtos/line-item.dto';
import { InsuranceInputDto } from '../../common/dtos/insurance-input.dto';
import { QuotationsService } from './quotations.service';
declare class CreateQuotationDto {
    customerId: string;
    vehicleId?: string;
    insuranceClaimId?: string;
    insurance?: InsuranceInputDto;
    notes?: string;
    termsConditions?: string;
    discount?: number;
    roundOff?: number;
    vehicleReceivedAt?: string;
    status?: QuotationStatus;
    items: LineItemDto[];
}
declare class UpdateQuotationDto {
    customerId?: string;
    vehicleId?: string;
    insuranceClaimId?: string;
    insurance?: InsuranceInputDto;
    notes?: string;
    termsConditions?: string;
    discount?: number;
    roundOff?: number;
    vehicleReceivedAt?: string;
    items?: LineItemDto[];
}
declare class StatusDto {
    status: QuotationStatus;
}
export declare class QuotationsController {
    private svc;
    constructor(svc: QuotationsService);
    list(q?: string, customerId?: string, status?: QuotationStatus, page?: string, pageSize?: string, from?: string, to?: string): Promise<{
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
            } | null;
            insuranceClaim: {
                id: string;
                vehicleOwnerName: string | null;
            } | null;
        } & {
            number: string;
            id: string;
            customerId: string;
            createdAt: Date;
            updatedAt: Date;
            notes: string | null;
            date: Date;
            vehicleId: string | null;
            insuranceClaimId: string | null;
            vehicleReceivedAt: Date | null;
            discount: import("@prisma/client/runtime/library").Decimal;
            roundOff: import("@prisma/client/runtime/library").Decimal;
            subTotal: import("@prisma/client/runtime/library").Decimal;
            vatTotal: import("@prisma/client/runtime/library").Decimal;
            grandTotal: import("@prisma/client/runtime/library").Decimal;
            status: import(".prisma/client").$Enums.QuotationStatus;
            approvedAt: Date | null;
            termsConditions: string | null;
            rejectedAt: Date | null;
            convertedJobCardId: string | null;
        })[];
        total: number;
        page: number;
        pageSize: number;
    }>;
    one(id: string): Promise<{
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
            openingBalance: import("@prisma/client/runtime/library").Decimal;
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
        } | null;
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
            discount: import("@prisma/client/runtime/library").Decimal;
            position: number;
            quotationId: string;
            vatPercent: import("@prisma/client/runtime/library").Decimal;
            description: string | null;
            unit: string | null;
            quantity: import("@prisma/client/runtime/library").Decimal;
            rate: import("@prisma/client/runtime/library").Decimal;
            amount: import("@prisma/client/runtime/library").Decimal;
            itemId: string | null;
        }[];
    } & {
        number: string;
        id: string;
        customerId: string;
        createdAt: Date;
        updatedAt: Date;
        notes: string | null;
        date: Date;
        vehicleId: string | null;
        insuranceClaimId: string | null;
        vehicleReceivedAt: Date | null;
        discount: import("@prisma/client/runtime/library").Decimal;
        roundOff: import("@prisma/client/runtime/library").Decimal;
        subTotal: import("@prisma/client/runtime/library").Decimal;
        vatTotal: import("@prisma/client/runtime/library").Decimal;
        grandTotal: import("@prisma/client/runtime/library").Decimal;
        status: import(".prisma/client").$Enums.QuotationStatus;
        approvedAt: Date | null;
        termsConditions: string | null;
        rejectedAt: Date | null;
        convertedJobCardId: string | null;
    }>;
    create(body: CreateQuotationDto): Promise<{
        items: {
            id: string;
            name: string;
            type: import(".prisma/client").$Enums.LineItemType;
            discount: import("@prisma/client/runtime/library").Decimal;
            position: number;
            quotationId: string;
            vatPercent: import("@prisma/client/runtime/library").Decimal;
            description: string | null;
            unit: string | null;
            quantity: import("@prisma/client/runtime/library").Decimal;
            rate: import("@prisma/client/runtime/library").Decimal;
            amount: import("@prisma/client/runtime/library").Decimal;
            itemId: string | null;
        }[];
    } & {
        number: string;
        id: string;
        customerId: string;
        createdAt: Date;
        updatedAt: Date;
        notes: string | null;
        date: Date;
        vehicleId: string | null;
        insuranceClaimId: string | null;
        vehicleReceivedAt: Date | null;
        discount: import("@prisma/client/runtime/library").Decimal;
        roundOff: import("@prisma/client/runtime/library").Decimal;
        subTotal: import("@prisma/client/runtime/library").Decimal;
        vatTotal: import("@prisma/client/runtime/library").Decimal;
        grandTotal: import("@prisma/client/runtime/library").Decimal;
        status: import(".prisma/client").$Enums.QuotationStatus;
        approvedAt: Date | null;
        termsConditions: string | null;
        rejectedAt: Date | null;
        convertedJobCardId: string | null;
    }>;
    update(id: string, body: UpdateQuotationDto): Promise<{
        number: string;
        id: string;
        customerId: string;
        createdAt: Date;
        updatedAt: Date;
        notes: string | null;
        date: Date;
        vehicleId: string | null;
        insuranceClaimId: string | null;
        vehicleReceivedAt: Date | null;
        discount: import("@prisma/client/runtime/library").Decimal;
        roundOff: import("@prisma/client/runtime/library").Decimal;
        subTotal: import("@prisma/client/runtime/library").Decimal;
        vatTotal: import("@prisma/client/runtime/library").Decimal;
        grandTotal: import("@prisma/client/runtime/library").Decimal;
        status: import(".prisma/client").$Enums.QuotationStatus;
        approvedAt: Date | null;
        termsConditions: string | null;
        rejectedAt: Date | null;
        convertedJobCardId: string | null;
    }>;
    status(id: string, body: StatusDto): Promise<{
        number: string;
        id: string;
        customerId: string;
        createdAt: Date;
        updatedAt: Date;
        notes: string | null;
        date: Date;
        vehicleId: string | null;
        insuranceClaimId: string | null;
        vehicleReceivedAt: Date | null;
        discount: import("@prisma/client/runtime/library").Decimal;
        roundOff: import("@prisma/client/runtime/library").Decimal;
        subTotal: import("@prisma/client/runtime/library").Decimal;
        vatTotal: import("@prisma/client/runtime/library").Decimal;
        grandTotal: import("@prisma/client/runtime/library").Decimal;
        status: import(".prisma/client").$Enums.QuotationStatus;
        approvedAt: Date | null;
        termsConditions: string | null;
        rejectedAt: Date | null;
        convertedJobCardId: string | null;
    }>;
    dup(id: string): Promise<{
        items: {
            id: string;
            name: string;
            type: import(".prisma/client").$Enums.LineItemType;
            discount: import("@prisma/client/runtime/library").Decimal;
            position: number;
            quotationId: string;
            vatPercent: import("@prisma/client/runtime/library").Decimal;
            description: string | null;
            unit: string | null;
            quantity: import("@prisma/client/runtime/library").Decimal;
            rate: import("@prisma/client/runtime/library").Decimal;
            amount: import("@prisma/client/runtime/library").Decimal;
            itemId: string | null;
        }[];
    } & {
        number: string;
        id: string;
        customerId: string;
        createdAt: Date;
        updatedAt: Date;
        notes: string | null;
        date: Date;
        vehicleId: string | null;
        insuranceClaimId: string | null;
        vehicleReceivedAt: Date | null;
        discount: import("@prisma/client/runtime/library").Decimal;
        roundOff: import("@prisma/client/runtime/library").Decimal;
        subTotal: import("@prisma/client/runtime/library").Decimal;
        vatTotal: import("@prisma/client/runtime/library").Decimal;
        grandTotal: import("@prisma/client/runtime/library").Decimal;
        status: import(".prisma/client").$Enums.QuotationStatus;
        approvedAt: Date | null;
        termsConditions: string | null;
        rejectedAt: Date | null;
        convertedJobCardId: string | null;
    }>;
    remove(id: string): Promise<void>;
}
export {};
