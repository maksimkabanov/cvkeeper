-- One statement in each migration: Postgres runs a file as one transaction, and a lock kept on
-- "Job" while waiting for "User" would deadlock with requests, which lock "User" first.
-- CreateIndex
CREATE INDEX "Job_type_finishedAt_idx" ON "Job"("type", "finishedAt");
