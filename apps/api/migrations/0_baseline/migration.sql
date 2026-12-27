-- The whole schema on 2026-12-27, in place of the 43 migrations before it (they are in git, up to commit 03ae1682).
-- A database that had those is marked with `prisma migrate resolve --applied 0_baseline`, see docs/development.md.
--
-- Prisma does not know the first and the last statements: they are not in schema.prisma.

-- The alphabetical order of lists: numbers by value ("CV 2" before "CV 10"),
-- the same in every language. The workplace sorts with the same rules
-- (Intl.Collator), so a list looks alike whoever orders it.
CREATE COLLATION "natural_order" (provider = icu, locale = 'en-u-kn');

-- CreateEnum
CREATE TYPE "ManagerRole" AS ENUM ('OWNER', 'MANAGER');

-- CreateEnum
CREATE TYPE "ProfileVisibility" AS ENUM ('INTERNAL', 'SHARED_WITH_EMPLOYEE');

-- CreateEnum
CREATE TYPE "EmployeeAccess" AS ENUM ('READ', 'EDIT');

-- CreateEnum
CREATE TYPE "RevisionStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "DraftStatus" AS ENUM ('DRAFT', 'PENDING', 'REJECTED');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('REVISION_PROPOSED', 'REVISION_ACCEPTED', 'REVISION_REJECTED', 'PROFILE_SHARED', 'PROFILE_CHANGED', 'DRAFT_SENT', 'DRAFT_ACCEPTED', 'DRAFT_REJECTED');

-- CreateEnum
CREATE TYPE "LinkAccess" AS ENUM ('ANYONE', 'SIGNED_IN');

-- CreateEnum
CREATE TYPE "OfferStatus" AS ENUM ('DRAFT', 'OPEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "JobType" AS ENUM ('PARSE', 'PRINT', 'SHARED_PRINT', 'TAILOR', 'WORD_ANSWERS');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('QUEUED', 'RUNNING', 'DONE', 'FAILED');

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
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),
    "sharingBlockedAt" TIMESTAMP(3),
    "organizationId" TEXT,
    "deactivatedAt" TIMESTAMP(3),

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Organization" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "limitsId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "employeeTailorings" INTEGER NOT NULL DEFAULT 0,
    "look" JSONB,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrganizationBrand" (
    "organizationId" TEXT NOT NULL,
    "logo" TEXT,
    "website" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL DEFAULT '',
    "onNamedResumes" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "OrganizationBrand_pkey" PRIMARY KEY ("organizationId")
);

-- CreateTable
CREATE TABLE "ClientName" (
    "organizationId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "shownAs" TEXT NOT NULL,

    CONSTRAINT "ClientName_pkey" PRIMARY KEY ("organizationId","key")
);

-- CreateTable
CREATE TABLE "Employee" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Employee_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrganizationManager" (
    "userId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "role" "ManagerRole" NOT NULL,

    CONSTRAINT "OrganizationManager_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "UserPreferences" (
    "userId" TEXT NOT NULL,
    "profileList" JSONB,
    "print" JSONB,
    "language" TEXT,
    "warnAboutReaders" BOOLEAN,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserPreferences_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "UsageCounter" (
    "userId" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "days" INTEGER,
    "value" INTEGER NOT NULL,

    CONSTRAINT "UsageCounter_pkey" PRIMARY KEY ("userId","metric")
);

-- CreateTable
CREATE TABLE "SiteCount" (
    "day" DATE NOT NULL,
    "event" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT '',
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "SiteCount_pkey" PRIMARY KEY ("day","event","source")
);

-- CreateTable
CREATE TABLE "ProfileData" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "project" TEXT NOT NULL DEFAULT '',
    "content" JSONB NOT NULL,
    "isMain" BOOLEAN NOT NULL DEFAULT false,
    "look" JSONB,
    "createdById" TEXT NOT NULL,
    "organizationId" TEXT,
    "employeeId" TEXT,
    "visibility" "ProfileVisibility" NOT NULL DEFAULT 'INTERNAL',
    "employeeAccess" "EmployeeAccess" NOT NULL DEFAULT 'READ',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProfileData_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SearchedProfile" (
    "profileDataId" TEXT NOT NULL,
    "content" JSONB NOT NULL,

    CONSTRAINT "SearchedProfile_pkey" PRIMARY KEY ("profileDataId")
);

-- CreateTable
CREATE TABLE "ProfileRevision" (
    "id" TEXT NOT NULL,
    "profileDataId" TEXT NOT NULL,
    "authorUserId" TEXT NOT NULL,
    "status" "RevisionStatus" NOT NULL DEFAULT 'PENDING',
    "baseUpdatedAt" TIMESTAMP(3) NOT NULL,
    "base" JSONB,
    "content" JSONB,
    "reviewedById" TEXT,
    "reviewedUntil" TIMESTAMP(3),
    "decidedById" TEXT,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProfileRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProfileDraft" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "project" TEXT NOT NULL DEFAULT '',
    "content" JSONB NOT NULL,
    "status" "DraftStatus" NOT NULL DEFAULT 'DRAFT',
    "reviewedById" TEXT,
    "reviewedUntil" TIMESTAMP(3),
    "basedOnId" TEXT,
    "comment" TEXT NOT NULL DEFAULT '',
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProfileDraft_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "profileDataId" TEXT,
    "draftId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readAt" TIMESTAMP(3),

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResumeLink" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "profileDataId" TEXT NOT NULL,
    "hidden" TEXT[],
    "anonymous" BOOLEAN NOT NULL DEFAULT false,
    "alias" TEXT NOT NULL DEFAULT '',
    "access" "LinkAccess" NOT NULL,
    "followsProfile" BOOLEAN NOT NULL DEFAULT false,
    "templateId" TEXT NOT NULL,
    "settings" JSONB NOT NULL DEFAULT '{}',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResumeLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Offer" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "clientName" TEXT NOT NULL DEFAULT '',
    "intro" TEXT NOT NULL DEFAULT '',
    "contactName" TEXT NOT NULL DEFAULT '',
    "contactEmail" TEXT NOT NULL DEFAULT '',
    "showRates" BOOLEAN NOT NULL DEFAULT false,
    "access" "LinkAccess" NOT NULL DEFAULT 'ANYONE',
    "status" "OfferStatus" NOT NULL DEFAULT 'DRAFT',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "templateId" TEXT NOT NULL,
    "settings" JSONB NOT NULL DEFAULT '{}',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Offer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OfferPerson" (
    "id" TEXT NOT NULL,
    "offerId" TEXT NOT NULL,
    "profileDataId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "role" TEXT NOT NULL DEFAULT '',
    "summary" TEXT NOT NULL DEFAULT '',
    "availableFrom" DATE,
    "allocation" INTEGER,
    "rate" TEXT NOT NULL DEFAULT '',
    "anonymous" BOOLEAN NOT NULL DEFAULT true,
    "alias" TEXT NOT NULL DEFAULT '',
    "content" JSONB NOT NULL,
    "contentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "version" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "OfferPerson_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PageTicket" (
    "id" TEXT NOT NULL,
    "linkId" TEXT,
    "offerPersonId" TEXT,
    "page" TEXT NOT NULL,
    "request" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "keptUntil" TIMESTAMP(3) NOT NULL,
    "lockedUntil" TIMESTAMP(3),

    CONSTRAINT "PageTicket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Job" (
    "id" TEXT NOT NULL,
    "type" "JobType" NOT NULL,
    "status" "JobStatus" NOT NULL DEFAULT 'QUEUED',
    "fileName" TEXT NOT NULL,
    "file" BYTEA,
    "input" JSONB,
    "result" JSONB,
    "pdf" BYTEA,
    "problem" TEXT,
    "usePeriodStart" TIMESTAMP(3) NOT NULL,
    "limitsId" TEXT,
    "shareOfId" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "keptUntil" TIMESTAMP(3),
    "linkId" TEXT,
    "offerPersonId" TEXT,
    "page" TEXT,
    "contentHash" TEXT,
    "profileDataId" TEXT,
    "tailoringId" TEXT,
    "createdById" TEXT NOT NULL,
    "organizationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "usedAt" TIMESTAMP(3),
    "seenAt" TIMESTAMP(3),

    CONSTRAINT "Job_pkey" PRIMARY KEY ("id")
);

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
CREATE TABLE "AccountPlan" (
    "limitsId" TEXT NOT NULL,
    "plan" "PlanCode" NOT NULL,
    "endsAt" TIMESTAMP(3),
    "seenAt" TIMESTAMP(3),

    CONSTRAINT "AccountPlan_pkey" PRIMARY KEY ("limitsId","plan")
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
CREATE UNIQUE INDEX "Employee_userId_key" ON "Employee"("userId");

-- CreateIndex
CREATE INDEX "Employee_organizationId_idx" ON "Employee"("organizationId");

-- CreateIndex
CREATE INDEX "OrganizationManager_organizationId_idx" ON "OrganizationManager"("organizationId");

-- CreateIndex
CREATE INDEX "ProfileData_createdById_updatedAt_id_idx" ON "ProfileData"("createdById", "updatedAt" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "ProfileData_organizationId_updatedAt_id_idx" ON "ProfileData"("organizationId", "updatedAt" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "ProfileData_employeeId_idx" ON "ProfileData"("employeeId");

-- CreateIndex
CREATE UNIQUE INDEX "ProfileRevision_profileDataId_key" ON "ProfileRevision"("profileDataId");

-- CreateIndex
CREATE INDEX "ProfileRevision_authorUserId_idx" ON "ProfileRevision"("authorUserId");

-- CreateIndex
CREATE INDEX "ProfileDraft_organizationId_status_idx" ON "ProfileDraft"("organizationId", "status");

-- CreateIndex
CREATE INDEX "ProfileDraft_employeeId_idx" ON "ProfileDraft"("employeeId");

-- CreateIndex
CREATE INDEX "ProfileDraft_basedOnId_idx" ON "ProfileDraft"("basedOnId");

-- CreateIndex
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Notification_profileDataId_idx" ON "Notification"("profileDataId");

-- CreateIndex
CREATE INDEX "Notification_draftId_idx" ON "Notification"("draftId");

-- CreateIndex
CREATE UNIQUE INDEX "Notification_userId_type_profileDataId_key" ON "Notification"("userId", "type", "profileDataId");

-- CreateIndex
CREATE UNIQUE INDEX "Notification_userId_type_draftId_key" ON "Notification"("userId", "type", "draftId");

-- CreateIndex
CREATE UNIQUE INDEX "ResumeLink_code_key" ON "ResumeLink"("code");

-- CreateIndex
CREATE INDEX "ResumeLink_createdById_updatedAt_id_idx" ON "ResumeLink"("createdById", "updatedAt" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "ResumeLink_profileDataId_idx" ON "ResumeLink"("profileDataId");

-- CreateIndex
CREATE UNIQUE INDEX "Offer_code_key" ON "Offer"("code");

-- CreateIndex
CREATE INDEX "Offer_organizationId_updatedAt_id_idx" ON "Offer"("organizationId", "updatedAt" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "Offer_createdById_idx" ON "Offer"("createdById");

-- CreateIndex
CREATE INDEX "OfferPerson_profileDataId_idx" ON "OfferPerson"("profileDataId");

-- CreateIndex
CREATE UNIQUE INDEX "OfferPerson_offerId_profileDataId_key" ON "OfferPerson"("offerId", "profileDataId");

-- CreateIndex
CREATE INDEX "PageTicket_createdAt_id_idx" ON "PageTicket"("createdAt", "id");

-- CreateIndex
CREATE INDEX "PageTicket_linkId_idx" ON "PageTicket"("linkId");

-- CreateIndex
CREATE INDEX "PageTicket_offerPersonId_idx" ON "PageTicket"("offerPersonId");

-- CreateIndex
CREATE UNIQUE INDEX "Job_page_key" ON "Job"("page");

-- CreateIndex
CREATE UNIQUE INDEX "Job_tailoringId_key" ON "Job"("tailoringId");

-- CreateIndex
CREATE INDEX "Job_status_createdAt_id_idx" ON "Job"("status", "createdAt", "id");

-- CreateIndex
CREATE INDEX "Job_createdById_idx" ON "Job"("createdById");

-- CreateIndex
CREATE INDEX "Job_createdById_contentHash_idx" ON "Job"("createdById", "contentHash");

-- CreateIndex
CREATE INDEX "Job_organizationId_idx" ON "Job"("organizationId");

-- CreateIndex
CREATE INDEX "Job_linkId_idx" ON "Job"("linkId");

-- CreateIndex
CREATE INDEX "Job_offerPersonId_idx" ON "Job"("offerPersonId");

-- CreateIndex
CREATE INDEX "Job_profileDataId_idx" ON "Job"("profileDataId");

-- CreateIndex
CREATE UNIQUE INDEX "Account_email_key" ON "Account"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Account_employeeId_key" ON "Account"("employeeId");

-- CreateIndex
CREATE INDEX "Account_emailHash_idx" ON "Account"("emailHash");

-- CreateIndex
CREATE INDEX "Account_companyId_idx" ON "Account"("companyId");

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

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationBrand" ADD CONSTRAINT "OrganizationBrand_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientName" ADD CONSTRAINT "ClientName_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationManager" ADD CONSTRAINT "OrganizationManager_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationManager" ADD CONSTRAINT "OrganizationManager_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPreferences" ADD CONSTRAINT "UserPreferences_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileData" ADD CONSTRAINT "ProfileData_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileData" ADD CONSTRAINT "ProfileData_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileData" ADD CONSTRAINT "ProfileData_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SearchedProfile" ADD CONSTRAINT "SearchedProfile_profileDataId_fkey" FOREIGN KEY ("profileDataId") REFERENCES "ProfileData"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileRevision" ADD CONSTRAINT "ProfileRevision_profileDataId_fkey" FOREIGN KEY ("profileDataId") REFERENCES "ProfileData"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileRevision" ADD CONSTRAINT "ProfileRevision_authorUserId_fkey" FOREIGN KEY ("authorUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileDraft" ADD CONSTRAINT "ProfileDraft_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileDraft" ADD CONSTRAINT "ProfileDraft_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileDraft" ADD CONSTRAINT "ProfileDraft_basedOnId_fkey" FOREIGN KEY ("basedOnId") REFERENCES "ProfileData"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_profileDataId_fkey" FOREIGN KEY ("profileDataId") REFERENCES "ProfileData"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_draftId_fkey" FOREIGN KEY ("draftId") REFERENCES "ProfileDraft"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResumeLink" ADD CONSTRAINT "ResumeLink_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResumeLink" ADD CONSTRAINT "ResumeLink_profileDataId_fkey" FOREIGN KEY ("profileDataId") REFERENCES "ProfileData"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Offer" ADD CONSTRAINT "Offer_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Offer" ADD CONSTRAINT "Offer_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OfferPerson" ADD CONSTRAINT "OfferPerson_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "Offer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OfferPerson" ADD CONSTRAINT "OfferPerson_profileDataId_fkey" FOREIGN KEY ("profileDataId") REFERENCES "ProfileData"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PageTicket" ADD CONSTRAINT "PageTicket_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "ResumeLink"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PageTicket" ADD CONSTRAINT "PageTicket_offerPersonId_fkey" FOREIGN KEY ("offerPersonId") REFERENCES "OfferPerson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "ResumeLink"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_offerPersonId_fkey" FOREIGN KEY ("offerPersonId") REFERENCES "OfferPerson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_profileDataId_fkey" FOREIGN KEY ("profileDataId") REFERENCES "ProfileData"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_tailoringId_fkey" FOREIGN KEY ("tailoringId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- A trigger and not the code: profiles change in several places, and the
-- previous release goes on writing them during a deploy.
CREATE FUNCTION "keepSearchedProfile"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO "SearchedProfile" ("profileDataId", "content")
  VALUES (NEW."id", NEW."content" #- '{basics,image}')
  ON CONFLICT ("profileDataId") DO UPDATE SET "content" = EXCLUDED."content";
  RETURN NULL;
END
$$;

CREATE TRIGGER "ProfileData_keepSearchedProfile"
AFTER INSERT OR UPDATE OF "content", "organizationId" ON "ProfileData"
FOR EACH ROW WHEN (NEW."organizationId" IS NOT NULL)
EXECUTE FUNCTION "keepSearchedProfile"();
