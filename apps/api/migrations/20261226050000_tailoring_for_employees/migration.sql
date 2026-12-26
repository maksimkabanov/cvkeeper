-- AlterTable
ALTER TABLE "Job" ADD COLUMN     "shareOfId" TEXT;

-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "employeeTailorings" INTEGER NOT NULL DEFAULT 0;

