-- AlterEnum
ALTER TYPE "JobType" ADD VALUE 'WORD_ANSWERS';

-- AlterTable
ALTER TABLE "Job" ADD COLUMN     "tailoringId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Job_tailoringId_key" ON "Job"("tailoringId");

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_tailoringId_fkey" FOREIGN KEY ("tailoringId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

