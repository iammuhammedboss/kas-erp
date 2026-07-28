"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InsuranceClaimService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../../prisma/prisma.service");
let InsuranceClaimService = class InsuranceClaimService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async resolveForDoc(opts) {
        const ins = opts.insurance;
        if (!ins) {
            return { customerId: opts.customerId, insuranceClaimId: opts.existingClaimId ?? null };
        }
        const company = await this.prisma.customer.findUnique({
            where: { id: ins.insuranceCompanyId },
            select: { id: true, type: true },
        });
        if (!company || company.type !== client_1.CustomerType.INSURANCE) {
            throw new common_1.BadRequestException('Selected insurance company is not valid');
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
        }
        else {
            const created = await this.prisma.insuranceClaim.create({ data });
            claimId = created.id;
        }
        return { customerId: company.id, insuranceClaimId: claimId };
    }
};
exports.InsuranceClaimService = InsuranceClaimService;
exports.InsuranceClaimService = InsuranceClaimService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], InsuranceClaimService);
function empty(s) {
    if (s === undefined || s === null)
        return undefined;
    const t = s.trim();
    return t.length ? t : null;
}
//# sourceMappingURL=insurance-claim.service.js.map