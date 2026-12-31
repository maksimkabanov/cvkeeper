-- One statement in each migration: Postgres runs a file as one transaction, and a lock kept on
-- "Job" while waiting for "User" would deadlock with requests, which lock "User" first.
-- "Job_createdById_contentHash_idx" starts with the same column
-- DropIndex
DROP INDEX "Job_createdById_idx";
