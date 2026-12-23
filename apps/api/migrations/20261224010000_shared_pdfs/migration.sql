-- AlterEnum
ALTER TYPE "JobType" ADD VALUE 'SHARED_PRINT';

-- AlterTable
ALTER TABLE "Job" ADD COLUMN     "linkId" TEXT,
ADD COLUMN     "page" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Job_page_key" ON "Job"("page");

-- CreateIndex
CREATE INDEX "Job_linkId_idx" ON "Job"("linkId");

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "ResumeLink"("id") ON DELETE CASCADE ON UPDATE CASCADE;
