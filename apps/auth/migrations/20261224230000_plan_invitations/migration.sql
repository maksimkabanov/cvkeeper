-- CreateEnum
CREATE TYPE "DurationUnit" AS ENUM ('DAY', 'MONTH');

-- CreateTable
CREATE TABLE "PlanInvitation" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "plan" "PlanCode" NOT NULL,
    "durationCount" INTEGER NOT NULL,
    "durationUnit" "DurationUnit" NOT NULL,
    "maxUses" INTEGER NOT NULL,
    "uses" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlanInvitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanInvitationUse" (
    "invitationId" TEXT NOT NULL,
    "limitsId" TEXT NOT NULL,
    "usedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlanInvitationUse_pkey" PRIMARY KEY ("invitationId","limitsId")
);

-- CreateIndex
CREATE UNIQUE INDEX "PlanInvitation_code_key" ON "PlanInvitation"("code");

-- CreateIndex
CREATE INDEX "PlanInvitation_createdAt_id_idx" ON "PlanInvitation"("createdAt" DESC, "id" DESC);

