-- Which manager reads it: the release before this one neither reads nor writes these columns.
-- A migration for each table, so that neither lock is kept while waiting for the other.
ALTER TABLE "ProfileDraft" DROP COLUMN "reviewedById", DROP COLUMN "reviewedUntil";
