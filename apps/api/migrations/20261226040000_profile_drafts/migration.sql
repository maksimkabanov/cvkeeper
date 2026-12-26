-- CreateEnum
CREATE TYPE "DraftStatus" AS ENUM ('DRAFT', 'PENDING', 'REJECTED');

-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "draftId" TEXT,
ALTER COLUMN "profileDataId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "ProfileDraft" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "project" TEXT NOT NULL DEFAULT '',
    "content" JSONB NOT NULL,
    "status" "DraftStatus" NOT NULL DEFAULT 'DRAFT',
    "comment" TEXT NOT NULL DEFAULT '',
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProfileDraft_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProfileDraft_organizationId_status_idx" ON "ProfileDraft"("organizationId", "status");

-- CreateIndex
CREATE INDEX "ProfileDraft_employeeId_idx" ON "ProfileDraft"("employeeId");

-- CreateIndex
CREATE INDEX "Notification_draftId_idx" ON "Notification"("draftId");

-- CreateIndex
CREATE UNIQUE INDEX "Notification_userId_type_draftId_key" ON "Notification"("userId", "type", "draftId");

-- AddForeignKey
ALTER TABLE "ProfileDraft" ADD CONSTRAINT "ProfileDraft_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileDraft" ADD CONSTRAINT "ProfileDraft_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_draftId_fkey" FOREIGN KEY ("draftId") REFERENCES "ProfileDraft"("id") ON DELETE CASCADE ON UPDATE CASCADE;

