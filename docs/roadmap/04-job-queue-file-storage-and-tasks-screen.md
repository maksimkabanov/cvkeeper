# 4. Job queue, file storage and Tasks screen

## Queue

The queue works for one file and for single prints (`apps/api/AGENTS.md`, Queues), one job of a type per user at a time.
Left: batches, `QueueState`, file storage and the Tasks screen.

```
Job:           + batchId?, resultFileId?, status CANCELED
Batch:         id, ownerId, type, status, total, done, failed, createdAt
QueueState:    ownerId, type, lastServedAt
```

- **Fair share across accounts:** the next job comes from the account served longest ago
  (`QueueState.lastServedAt`), oldest job first within it, and an account has at most one running job of a
  type at a time. A company with 100 queued prints does not delay one person's single print.

## File storage

Holds only print results (PDF, ZIP), uploaded files waiting to be parsed (in the job itself until batches come), and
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

**Limit of space, before offers (item 33).** Files live in `Job` today and go by age only: a print after an hour, a PDF of
a shared resume after 7 days. Nothing limits their sum. Wanted: a limit for all files together and for one account, above which the
files that can be made again are deleted, those not used for the longest time first, before a new one is written. A database must never stop because of a
cache. The server also warns when little of its disk is left.

## Tasks screen

- One page in the workplace for print and upload batches: type, status, progress `done/total`, per-item errors, time,
  and a cancel button (queued jobs are dropped, a running one finishes).
- Batch statuses: `QUEUED → RUNNING → NEEDS_REVIEW (company uploads only) → DONE | PARTIAL | FAILED`.
- Progress by polling (every 2–3 s while a batch is active); SSE only if polling becomes a load problem.
- A counter of active tasks in the header.
- File manager: the account's result files with download and delete, and storage used against the quota.
