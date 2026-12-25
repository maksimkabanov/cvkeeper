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

