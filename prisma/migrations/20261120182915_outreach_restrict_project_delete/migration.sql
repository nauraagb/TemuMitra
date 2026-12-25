-- DropForeignKey
ALTER TABLE "OutreachActivity" DROP CONSTRAINT "OutreachActivity_projectId_fkey";

-- AddForeignKey
ALTER TABLE "OutreachActivity" ADD CONSTRAINT "OutreachActivity_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
