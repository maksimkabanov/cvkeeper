-- DropIndex
DROP INDEX "ProfileData_orgId_idx";

-- DropIndex
DROP INDEX "Resume_orgId_idx";

-- CreateIndex
CREATE INDEX "ProfileData_orgId_updatedAt_id_idx" ON "ProfileData"("orgId", "updatedAt" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "Resume_orgId_updatedAt_id_idx" ON "Resume"("orgId", "updatedAt" DESC, "id" DESC);
