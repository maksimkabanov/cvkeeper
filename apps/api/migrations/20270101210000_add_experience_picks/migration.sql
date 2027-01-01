-- A new kind of job and empty columns only, so the release before this one goes on without them.
-- CreateEnum
CREATE TYPE "PickCover" AS ENUM ('AGAIN', 'SPENT');

-- AlterEnum
ALTER TYPE "JobType" ADD VALUE 'PICK';

-- AlterTable
ALTER TABLE "Job" ADD COLUMN     "cover" "PickCover",
ADD COLUMN     "pickId" TEXT;

-- CreateIndex
CREATE INDEX "Job_pickId_idx" ON "Job"("pickId");

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_pickId_fkey" FOREIGN KEY ("pickId") REFERENCES "Job"("id") ON DELETE SET NULL ON UPDATE CASCADE;

