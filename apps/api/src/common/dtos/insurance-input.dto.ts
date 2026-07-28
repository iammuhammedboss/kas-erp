import { IsDateString, IsOptional, IsString } from 'class-validator';

/**
 * Inline insurance details accepted on Quotation/JobCard/Invoice create+update.
 * The service layer upserts an InsuranceClaim from this and links it to the doc.
 * `insuranceCompanyId` is required to create a claim; everything else is optional.
 */
export class InsuranceInputDto {
  @IsString() insuranceCompanyId!: string;
  @IsOptional() @IsString() vehicleOwnerName?: string;
  @IsOptional() @IsString() vehiclePlate?: string;
  @IsOptional() @IsString() claimNumber?: string;
  @IsOptional() @IsString() policyNumber?: string;
  @IsOptional() @IsString() surveyorName?: string;
  @IsOptional() @IsString() lpoNumber?: string;
  @IsOptional() @IsString() approvalNumber?: string;
  @IsOptional() @IsDateString() accidentDate?: string;
  @IsOptional() @IsString() notes?: string;
}
