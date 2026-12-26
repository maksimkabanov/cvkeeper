# 4. Job queue, file storage and Tasks screen

## Queue

The queue works for resume files, also many of a company, and for single prints (`apps/api/AGENTS.md`, Queues). Left:
batches of prints with fair turns, file storage and the Tasks screen.
Today the page itself prints up to 20 chosen profiles and zips them (`apps/workplace/AGENTS.md`), so a batch in the api is
needed only for more of them, or to let people leave the page.

```
Job:           + batchId?, resultFileId?, status CANCELED
Batch:         id, ownerId, type, status, total, done, failed, createdAt
```

- **Fair share across accounts:** the next job comes from the account served longest ago, oldest job first within it,
  and an account may not take all places of a queue. Resume files do so already (`ParseQueue.claim`, `Job.startedAt`);
  prints still go oldest first. A company with 100 queued prints does not delay one person's single print.

## File storage

Holds only print results (PDF, ZIP), uploaded files waiting to be parsed (in the job itself today), and
company fonts (item 9).

```
StoredFile: id, ownerId, kind (PRINT_PDF | PRINT_ZIP | UPLOAD_PENDING | FONT), name, mime, size, sha256,
            storageKey, batchId?, createdById, createdAt, expiresAt?
```

- A `FileStorage` interface (`put`, `get`, `delete`) with a local-disk driver on a `files_data` volume shared by the old
  and new `api` containers; an S3-compatible driver can replace it later.
- Downloads go through `api` with an access check and are streamed; there are no direct links to the disk.
- Expiry: print results after 7 days; pending uploads are deleted right after parsing (success or failure) or after
  48 h if never parsed. A cleanup job removes expired files.
- Only fonts are backed up; results and pending uploads can be recreated.
- Storage counts against the plan's quota (100 MB on Free and 1 GB on Plus as a first draft).

## Tasks screen

- One page in the workplace for print and upload batches: type, status, progress `done/total`, per-item errors, time,
  and a cancel button (queued jobs are dropped, a running one finishes).
- Batch statuses: `QUEUED → RUNNING → DONE | PARTIAL | FAILED`. Uploads of a company are no batch: its managers share one
  list of files (`features/company/uploads` of the workplace).
- Progress by polling (every 2–3 s while a batch is active); SSE only if polling becomes a load problem.
- A counter of active tasks in the header.
- File manager: the account's result files with download and delete, and storage used against the quota.
