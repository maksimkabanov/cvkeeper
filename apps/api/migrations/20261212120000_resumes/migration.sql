-- DropForeignKey
ALTER TABLE "Template" DROP CONSTRAINT "Template_orgId_fkey";

-- DropTable
DROP TABLE "Template";

-- CreateTable
CREATE TABLE "Resume" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "profileDataId" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "settings" JSONB NOT NULL DEFAULT '{}',
    "orgId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Resume_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Resume_orgId_idx" ON "Resume"("orgId");

-- CreateIndex
CREATE INDEX "Resume_profileDataId_idx" ON "Resume"("profileDataId");

-- AddForeignKey
ALTER TABLE "Resume" ADD CONSTRAINT "Resume_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resume" ADD CONSTRAINT "Resume_profileDataId_fkey" FOREIGN KEY ("profileDataId") REFERENCES "ProfileData"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

