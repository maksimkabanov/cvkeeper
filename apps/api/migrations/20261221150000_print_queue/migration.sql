-- AlterEnum
ALTER TYPE "JobType" ADD VALUE 'PRINT';

-- AlterTable
ALTER TABLE "Job" ADD COLUMN     "pdf" BYTEA;
