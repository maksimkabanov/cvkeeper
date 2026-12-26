-- AlterTable
ALTER TABLE "AccountPlan" ADD COLUMN     "seenAt" TIMESTAMP(3);

-- Who has a plan already knows it
UPDATE "AccountPlan" SET "seenAt" = CURRENT_TIMESTAMP;
