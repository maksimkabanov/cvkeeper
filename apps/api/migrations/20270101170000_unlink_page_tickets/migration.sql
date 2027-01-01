-- The line of readers is in memory. The release before this one neither reads nor writes the table.
-- The key goes first, in a migration of its own, so that links and offers are never locked together.
BEGIN;
-- In the order of a delete of a link, whose cascade still reaches the table: otherwise the two deadlock.
LOCK TABLE "ResumeLink" IN ACCESS EXCLUSIVE MODE;
ALTER TABLE "PageTicket" DROP CONSTRAINT "PageTicket_linkId_fkey";
COMMIT;
