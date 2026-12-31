# 4. Batches of prints, file storage and the Tasks screen

The queue works for files, requests to the model and single prints. Today the page itself prints up to 20 chosen profiles and zips
them, so this is needed only for more of them, or to let people leave the page.

- **Batch:** a table (`ownerId`, type, status, total, done, failed) and `batchId` of `Job`. Statuses:
  `QUEUED → RUNNING → DONE | PARTIAL | FAILED`, and `CANCELED` for a job.
- **Fair share:** prints go oldest first today. With batches the next print comes from the account served longest ago, as
  `ParseQueue.claim` does it, so 100 prints of a company do not delay one person's single print.
- **File storage,** for results (PDF, ZIP) and fonts of companies ([item 8](08-own-templates-and-fonts.md)): an interface `FileStorage`
  (`put`, `get`, `delete`) with a local-disk driver on a volume both `api` containers share; an S3 driver can replace it later.
  Downloads go through `api` with an access check. Results expire after 7 days, only fonts are backed up, and storage counts
  against a quota of the plan.
- **Tasks screen:** one page with status, progress, errors of single items and a cancel button (queued jobs are dropped, a
  running one finishes), the files with download and delete, and a counter of active tasks in the header. Progress by polling.
  Uploads of a company are no batch: its managers share one list of files.
