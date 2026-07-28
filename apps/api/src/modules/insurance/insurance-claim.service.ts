import { BadRequestException, Injectable } from '@nestjs/common';
import { CustomerType } from '@prisma/client';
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

/**
 * Resolves the (customerId, insuranceClaimId) pair to persist on a doc.
 * Mirrors the simple "Customer | Insurance" toggle exposed in the UI.
 *
 *  - When the doc is for a regular customer: returns { customerId, insuranceClaimId: null }
 *  - When the doc is for an insurance company: validates the company is INSURANCE,
 *    upserts an InsuranceClaim with the supplied owner/claim metadata, and returns
 *    { customerId: companyId, insuranceClaimId }.
 */
@Injectable()
export class InsuranceClaimService {
  constructor(private prisma: PrismaService) {}

  async resolveForDoc(opts: {
    customerId: string;
    insurance?: InsuranceClaimInput | null;
    existingClaimId?: string | null;
  }): Promise<{ customerId: string; insuranceClaimId: string | null }> {
    const ins = opts.insurance;
    if (!ins) {
      // No insurance payload — keep what was already linked (e.g. preserve on update).
      return { customerId: opts.customerId, insuranceClaimId: opts.existingClaimId ?? null };
    }
    const company = await this.prisma.customer.findUnique({
      where: { id: ins.insuranceCompanyId },
      select: { id: true, type: true },
    });
    if (!company || company.type !== CustomerType.INSURANCE) {
      throw new BadRequestException('Selected insurance company is not valid');
    }
    const data = {
      insuranceCompanyId: company.id,
      vehicleOwnerName: empty(ins.vehicleOwnerName),
      vehiclePlate: empty(ins.vehiclePlate),
      claimNumber: empty(ins.claimNumber),
      policyNumber: empty(ins.policyNumber),
      surveyorName: empty(ins.surveyorName),
      lpoNumber: empty(ins.lpoNumber),
      approvalNumber: empty(ins.approvalNumber),
      accidentDate: ins.accidentDate ? new Date(ins.accidentDate) : null,
      notes: empty(ins.notes),
    };
    let claimId = opts.existingClaimId ?? null;
    if (claimId) {
      const updated = await this.prisma.insuranceClaim.update({
        where: { id: claimId },
        data,
      });
      claimId = updated.id;
    } else {
      const created = await this.prisma.insuranceClaim.create({ data });
      claimId = created.id;
    }
    return { customerId: company.id, insuranceClaimId: claimId };
  }
}

function empty(s?: string | null) {
  if (s === undefined || s === null) return undefined;
  const t = s.trim();
  return t.length ? t : null;
}
