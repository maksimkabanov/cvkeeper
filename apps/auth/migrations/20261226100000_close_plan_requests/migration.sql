-- AlterTable
ALTER TABLE "PlanRequest" ADD COLUMN     "closedAt" TIMESTAMP(3);

-- Requests for what the person, or their company, already has: the same plan or
-- a better one of its kind. Plans of `PlanCode` stand from the least to the best.
UPDATE "PlanRequest" AS r
SET "closedAt" = CURRENT_TIMESTAMP
FROM "User" AS u
LEFT JOIN "Company" AS c ON c."id" = u."companyId"
LEFT JOIN "User" AS o ON o."id" = c."ownerId"
WHERE u."id" = r."userId"
  AND EXISTS (
    SELECT 1
    FROM "AccountPlan" AS p
    WHERE p."limitsId" = CASE
        WHEN o."id" IS NULL THEN COALESCE(u."limitsId", u."id")
        ELSE COALESCE(o."limitsId", o."id")
      END
      AND (p."endsAt" IS NULL OR p."endsAt" > CURRENT_TIMESTAMP)
      AND p."plan"::text LIKE 'COMPANY%' = (r."plan"::text LIKE 'COMPANY%')
      AND p."plan" >= r."plan"
  );
