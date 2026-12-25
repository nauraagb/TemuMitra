-- AlterTable
ALTER TABLE "OutreachActivity" ADD COLUMN     "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "OutreachActivity_organizationId_projectId_institutionId_idx" ON "OutreachActivity"("organizationId", "projectId", "institutionId");

-- CreateIndex
CREATE INDEX "SavedInstitution_organizationId_idx" ON "SavedInstitution"("organizationId");
