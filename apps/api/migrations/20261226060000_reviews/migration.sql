-- AlterTable
ALTER TABLE "ProfileDraft" ADD COLUMN     "basedOnId" TEXT,
ADD COLUMN     "reviewedById" TEXT,
ADD COLUMN     "reviewedUntil" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "ProfileRevision" ADD COLUMN     "reviewedById" TEXT,
ADD COLUMN     "reviewedUntil" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "ProfileDraft_basedOnId_idx" ON "ProfileDraft"("basedOnId");

-- AddForeignKey
ALTER TABLE "ProfileDraft" ADD CONSTRAINT "ProfileDraft_basedOnId_fkey" FOREIGN KEY ("basedOnId") REFERENCES "ProfileData"("id") ON DELETE SET NULL ON UPDATE CASCADE;

