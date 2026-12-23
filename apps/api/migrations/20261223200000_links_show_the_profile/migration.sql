-- A link shows the profile itself, no longer a copy. The previous release still reads and writes the copy during the
-- deploy, so "content" and "publishedAt" stay for one release, the first with a default for rows made without it.
ALTER TABLE "ResumeLink" ALTER COLUMN "content" SET DEFAULT '{}';
