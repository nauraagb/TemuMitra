-- DropForeignKey
ALTER TABLE "OutreachActivity" DROP CONSTRAINT "OutreachActivity_institutionId_fkey";

-- AddForeignKey
ALTER TABLE "OutreachActivity" ADD CONSTRAINT "OutreachActivity_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
