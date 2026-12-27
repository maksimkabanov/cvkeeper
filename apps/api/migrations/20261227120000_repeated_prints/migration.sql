-- AlterTable
ALTER TABLE "Job" ADD COLUMN     "contentHash" TEXT;

-- CreateIndex
CREATE INDEX "Job_createdById_contentHash_idx" ON "Job"("createdById", "contentHash");
