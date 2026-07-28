-- AlterTable
ALTER TABLE "User" ADD COLUMN     "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "lockedUntil" TIMESTAMP(3),
ADD COLUMN     "passwordChangedAt" TIMESTAMP(3);
-- CreateIndex
CREATE INDEX "PurchaseBillItem_purchaseId_idx" ON "PurchaseBillItem"("purchaseId");
