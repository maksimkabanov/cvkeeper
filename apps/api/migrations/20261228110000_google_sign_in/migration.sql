-- Who the person is for Google, once they signed in with it. Empty for everyone else, so the release before this one goes
-- on without knowing the column.
ALTER TABLE "Account" ADD COLUMN "googleSub" TEXT;

CREATE UNIQUE INDEX "Account_googleSub_key" ON "Account"("googleSub");
