-- CreateEnum
CREATE TYPE "BusinessTask" AS ENUM ('ONE_STYLE', 'CLIENT_OFFERS', 'TAILORING', 'RECRUITING', 'OTHER');

-- CreateTable
CREATE TABLE "BusinessRequest" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "company" TEXT NOT NULL,
    "website" TEXT,
    "position" TEXT,
    "plan" "PlanCode",
    "priceCents" INTEGER,
    "tasks" "BusinessTask"[],
    "comment" TEXT,
    "language" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "answeredAt" TIMESTAMP(3),

    CONSTRAINT "BusinessRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BusinessRequest_createdAt_id_idx" ON "BusinessRequest"("createdAt" DESC, "id" DESC);

