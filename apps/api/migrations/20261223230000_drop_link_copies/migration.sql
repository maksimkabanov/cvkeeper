-- The copy of the profile a link showed before "links_show_the_profile". The previous release does not know these
-- columns; the copies in them are deleted for good, as a link shows the profile itself.
ALTER TABLE "ResumeLink" DROP COLUMN "content",
DROP COLUMN "publishedAt";
