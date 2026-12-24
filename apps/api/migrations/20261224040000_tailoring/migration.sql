-- AlterEnum
ALTER TYPE "JobType" ADD VALUE 'TAILOR';

-- AlterTable
ALTER TABLE "Job" ADD COLUMN     "input" JSONB,
ADD COLUMN     "profileDataId" TEXT;

-- CreateIndex
CREATE INDEX "Job_profileDataId_idx" ON "Job"("profileDataId");

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_profileDataId_fkey" FOREIGN KEY ("profileDataId") REFERENCES "ProfileData"("id") ON DELETE CASCADE ON UPDATE CASCADE;

