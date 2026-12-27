-- The accounts, sign-in and plans, which the service auth kept in a database of its own ("User" there is "Account" here).
-- deploy/move-accounts.sh fills the tables from it.

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "Feature" AS ENUM ('PROFILE_JSON');

-- CreateEnum
CREATE TYPE "PlanCode" AS ENUM ('PLUS', 'AI', 'COMPANY_25', 'COMPANY_100', 'COMPANY_300');

-- CreateEnum
CREATE TYPE "DurationUnit" AS ENUM ('DAY', 'MONTH');

-- CreateEnum
CREATE TYPE "PlanRequestSource" AS ENUM ('PROFILES', 'PARSES', 'PRINTS', 'ACCOUNT', 'EMPLOYEES', 'MANAGERS');

-- CreateEnum
CREATE TYPE "BusinessTask" AS ENUM ('ONE_STYLE', 'CLIENT_OFFERS', 'TAILORING', 'RECRUITING', 'OTHER');

-- CreateEnum
CREATE TYPE "FeedbackType" AS ENUM ('SUGGESTION', 'BUG', 'OTHER');

-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "emailVerified" TIMESTAMP(3),
    "emailChangedAt" TIMESTAMP(3),
    "passwordHash" TEXT,
    "deletedAt" TIMESTAMP(3),
    "emailHash" TEXT,
    "limitsId" TEXT,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "features" "Feature"[] DEFAULT ARRAY[]::"Feature"[],
    "sharingBlockedAt" TIMESTAMP(3),
    "companyId" TEXT,
    "employeeId" TEXT,
    "deactivatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Company" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,

    CONSTRAINT "Company_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyInvitation" (
    "id" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "limitsId" TEXT NOT NULL,
    "emailHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "acceptedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompanyInvitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UnconfirmedAccounts" (
    "day" DATE NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "UnconfirmedAccounts_pkey" PRIMARY KEY ("day")
);

-- CreateTable
CREATE TABLE "RefreshToken" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "persistent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RefreshToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmailCode" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "newEmail" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "sentVia" TEXT NOT NULL DEFAULT 'RESEND',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmailCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccountDeletion" (
    "userId" TEXT NOT NULL,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AccountDeletion_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "AccountPlan" (
    "limitsId" TEXT NOT NULL,
    "plan" "PlanCode" NOT NULL,
    "endsAt" TIMESTAMP(3),
    "seenAt" TIMESTAMP(3),

    CONSTRAINT "AccountPlan_pkey" PRIMARY KEY ("limitsId","plan")
);

-- CreateTable
CREATE TABLE "AccountPlansOrder" (
    "limitsId" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "confirmed" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "AccountPlansOrder_pkey" PRIMARY KEY ("limitsId")
);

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

-- CreateTable
CREATE TABLE "PlanRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "plan" "PlanCode" NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "source" "PlanRequestSource" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),

    CONSTRAINT "PlanRequest_pkey" PRIMARY KEY ("id")
);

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

-- CreateTable
CREATE TABLE "Feedback" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "FeedbackType" NOT NULL,
    "text" TEXT,
    "page" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "browser" TEXT NOT NULL,
    "viewport" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fixedAt" TIMESTAMP(3),

    CONSTRAINT "Feedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Account_email_key" ON "Account"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Account_employeeId_key" ON "Account"("employeeId");

-- CreateIndex
CREATE INDEX "Account_emailHash_idx" ON "Account"("emailHash");

-- CreateIndex
CREATE INDEX "Account_companyId_idx" ON "Account"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "Company_ownerId_key" ON "Company"("ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyInvitation_codeHash_key" ON "CompanyInvitation"("codeHash");

-- CreateIndex
CREATE INDEX "CompanyInvitation_companyId_idx" ON "CompanyInvitation"("companyId");

-- CreateIndex
CREATE INDEX "CompanyInvitation_limitsId_createdAt_idx" ON "CompanyInvitation"("limitsId", "createdAt");

-- CreateIndex
CREATE INDEX "CompanyInvitation_employeeId_idx" ON "CompanyInvitation"("employeeId");

-- CreateIndex
CREATE INDEX "CompanyInvitation_emailHash_idx" ON "CompanyInvitation"("emailHash");

-- CreateIndex
CREATE INDEX "CompanyInvitation_createdAt_idx" ON "CompanyInvitation"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "RefreshToken_tokenHash_key" ON "RefreshToken"("tokenHash");

-- CreateIndex
CREATE INDEX "RefreshToken_userId_idx" ON "RefreshToken"("userId");

-- CreateIndex
CREATE INDEX "EmailCode_userId_purpose_idx" ON "EmailCode"("userId", "purpose");

-- CreateIndex
CREATE INDEX "EmailCode_sentVia_createdAt_idx" ON "EmailCode"("sentVia", "createdAt");

-- CreateIndex
CREATE INDEX "AccountPlansOrder_confirmed_idx" ON "AccountPlansOrder"("confirmed");

-- CreateIndex
CREATE UNIQUE INDEX "PlanInvitation_code_key" ON "PlanInvitation"("code");

-- CreateIndex
CREATE INDEX "PlanInvitation_createdAt_id_idx" ON "PlanInvitation"("createdAt" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "PlanRequest_createdAt_id_idx" ON "PlanRequest"("createdAt" DESC, "id" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "PlanRequest_userId_plan_key" ON "PlanRequest"("userId", "plan");

-- CreateIndex
CREATE INDEX "BusinessRequest_createdAt_id_idx" ON "BusinessRequest"("createdAt" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "Feedback_createdAt_id_idx" ON "Feedback"("createdAt" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "Feedback_userId_createdAt_idx" ON "Feedback"("userId", "createdAt");

