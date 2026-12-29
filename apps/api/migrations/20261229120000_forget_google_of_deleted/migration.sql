-- The release before this column could delete an account and leave the id of Google there, which is unique:
-- its owner could not sign in with Google again. Deleting an account clears it now.
UPDATE "Account" SET "googleSub" = NULL WHERE "deletedAt" IS NOT NULL AND "googleSub" IS NOT NULL;
