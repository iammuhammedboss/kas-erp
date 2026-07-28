import { PrismaService } from '../../prisma/prisma.service';
export interface InsuranceClaimInput {
    insuranceCompanyId: string;
    vehicleOwnerName?: string;
    vehiclePlate?: string;
    claimNumber?: string;
    policyNumber?: string;
    surveyorName?: string;
    lpoNumber?: string;
    approvalNumber?: string;
    accidentDate?: string | Date;
    notes?: string;
}
export declare class InsuranceClaimService {
    private prisma;
    constructor(prisma: PrismaService);
    resolveForDoc(opts: {
        customerId: string;
        insurance?: InsuranceClaimInput | null;
        existingClaimId?: string | null;
    }): Promise<{
        customerId: string;
        insuranceClaimId: string | null;
    }>;
}
