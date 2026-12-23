-- CreateEnum
CREATE TYPE "LinkAccess" AS ENUM ('ANYONE', 'SIGNED_IN');

-- CreateTable
CREATE TABLE "ResumeLink" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "profileDataId" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "hidden" TEXT[],
    "access" "LinkAccess" NOT NULL,
    "templateId" TEXT NOT NULL,
    "settings" JSONB NOT NULL DEFAULT '{}',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResumeLink_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ResumeLink_code_key" ON "ResumeLink"("code");

-- CreateIndex
CREATE INDEX "ResumeLink_createdById_updatedAt_id_idx" ON "ResumeLink"("createdById", "updatedAt" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "ResumeLink_profileDataId_idx" ON "ResumeLink"("profileDataId");

-- AddForeignKey
ALTER TABLE "ResumeLink" ADD CONSTRAINT "ResumeLink_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResumeLink" ADD CONSTRAINT "ResumeLink_profileDataId_fkey" FOREIGN KEY ("profileDataId") REFERENCES "ProfileData"("id") ON DELETE CASCADE ON UPDATE CASCADE;

