-- CreateTable
CREATE TABLE "AccountPlans" (
    "limitsId" TEXT NOT NULL,
    "plans" JSONB NOT NULL,
    "version" INTEGER NOT NULL,

    CONSTRAINT "AccountPlans_pkey" PRIMARY KEY ("limitsId")
);

-- AlterTable
ALTER TABLE "UsageCounter" ADD COLUMN     "days" INTEGER;
