-- AlterEnum
ALTER TYPE "CustomerType" ADD VALUE 'INSURED' AFTER 'INSURANCE';

-- AlterTable
ALTER TABLE "Customer" ADD COLUMN "insuranceCompanyId" TEXT;

-- CreateIndex
CREATE INDEX "Customer_insuranceCompanyId_idx" ON "Customer"("insuranceCompanyId");

-- AddForeignKey
ALTER TABLE "Customer" ADD CONSTRAINT "Customer_insuranceCompanyId_fkey" FOREIGN KEY ("insuranceCompanyId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;
