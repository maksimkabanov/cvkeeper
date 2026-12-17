-- Data belongs to a user directly, by the "createdById" it has had from the
-- start. The organization tables and columns stay for the previous release,
-- which may still run next to this one; the next release drops them.

-- AlterTable
ALTER TABLE "ProfileData" ALTER COLUMN "orgId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Resume" ALTER COLUMN "orgId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProfileData_createdById_updatedAt_id_idx" ON "ProfileData"("createdById", "updatedAt" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "Resume_createdById_updatedAt_id_idx" ON "Resume"("createdById", "updatedAt" DESC, "id" DESC);

-- Every user known so far: those with a personal organization, and the
-- deleted ones, who have none.
INSERT INTO "User" ("id", "createdAt")
SELECT "personalOwnerId", "createdAt"
FROM "Organization"
WHERE "personalOwnerId" IS NOT NULL;

INSERT INTO "User" ("id", "createdAt", "deletedAt")
SELECT "userId", "deletedAt", "deletedAt"
FROM "DeletedUser"
ON CONFLICT ("id") DO UPDATE SET "deletedAt" = EXCLUDED."deletedAt";
