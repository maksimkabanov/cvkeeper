-- Counters are kept by the id of the first account of an email, which may
-- have no row here
ALTER TABLE "UsageCounter" DROP CONSTRAINT "UsageCounter_userId_fkey";

-- Whose counter paid for the job
ALTER TABLE "Job" ADD COLUMN     "limitsId" TEXT;
