-- Takes over what a container of the release before "User" stored while the
-- release that added it was being deployed, then ties records to their users.
-- The organization tables and "orgId" columns, which the code no longer knows,
-- stay once more: the previous release still reads the columns.

-- Accounts deleted then: mark them, and delete what was left of their data.
INSERT INTO "User" ("id", "createdAt", "deletedAt")
SELECT "userId", "deletedAt", "deletedAt"
FROM "DeletedUser"
ON CONFLICT ("id") DO UPDATE
SET "deletedAt" = COALESCE("User"."deletedAt", EXCLUDED."deletedAt");

DELETE FROM "Resume" WHERE "createdById" IN (SELECT "userId" FROM "DeletedUser");
DELETE FROM "ProfileData" WHERE "createdById" IN (SELECT "userId" FROM "DeletedUser");

-- Users who stored their first record then.
INSERT INTO "User" ("id", "createdAt")
SELECT "createdById", min("createdAt")
FROM "ProfileData"
GROUP BY "createdById"
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "User" ("id", "createdAt")
SELECT "createdById", min("createdAt")
FROM "Resume"
GROUP BY "createdById"
ON CONFLICT ("id") DO NOTHING;

-- AddForeignKey
ALTER TABLE "ProfileData" ADD CONSTRAINT "ProfileData_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resume" ADD CONSTRAINT "Resume_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
