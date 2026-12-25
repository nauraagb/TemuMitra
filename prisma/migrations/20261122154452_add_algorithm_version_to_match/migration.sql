-- AlterTable
ALTER TABLE "Match" ADD COLUMN     "algorithmVersion" TEXT NOT NULL DEFAULT '1.0.0';

-- CreateIndex
CREATE INDEX "Match_projectId_idx" ON "Match"("projectId");
