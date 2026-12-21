-- CreateEnum
CREATE TYPE "PlanCode" AS ENUM ('PLUS', 'AI');

-- CreateEnum
CREATE TYPE "PlanRequestSource" AS ENUM ('PROFILES', 'PARSES', 'PRINTS', 'ACCOUNT');

-- CreateTable
CREATE TABLE "PlanRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "plan" "PlanCode" NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "source" "PlanRequestSource" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlanRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PlanRequest_createdAt_id_idx" ON "PlanRequest"("createdAt" DESC, "id" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "PlanRequest_userId_plan_key" ON "PlanRequest"("userId", "plan");

