# 4. Job queue, file storage and Tasks screen

## Queue

A generic job table in the `api` database serves printing (item 5) and parsing (items 10–11).

The queue exists for one file and for single prints (`apps/api/AGENTS.md`, Queues), one job of a type per user at a time.
Left: batches, `QueueState`, file storage and the Tasks screen. The fields below are the plan for them.

```
Job:           id, ownerId, createdById, type (PRINT | PARSE), status (QUEUED | RUNNING | DONE | FAILED | CANCELED),
               batchId?, payload Json, resultFileId?, error, attempts, lockedUntil,
               createdAt, startedAt, finishedAt
Batch:         id, ownerId, type, status, total, done, failed, createdAt
QueueState:    ownerId, type, lastServedAt
```

- **Fair share across accounts:** the next job comes from the account served longest ago
  (`QueueState.lastServedAt`), oldest job first within it, and an account has at most one running job of a
  type at a time. A company with 100 queued prints does not delay one person's single print.
- Jobs are claimed with `SELECT ... FOR UPDATE SKIP LOCKED` and a lease (`lockedUntil`), so two `api` containers during
  a deploy share the work and a job left by a crashed worker is picked up again. Retries are capped (2).
- The worker runs inside `api` (or as a second process of its image) with the concurrency of the target: 2 for
  printing, 3 for parsing, which only waits for the model.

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
- Storage counts against the plan's quota (item 2).

## Tasks screen

- One page in the workplace for print and upload batches: type, status, progress `done/total`, per-item errors, time,
  and a cancel button (queued jobs are dropped, a running one finishes).
- Batch statuses: `QUEUED → RUNNING → NEEDS_REVIEW (company uploads only) → DONE | PARTIAL | FAILED`.
- Progress by polling (every 2–3 s while a batch is active); SSE only if polling becomes a load problem.
- A counter of active tasks in the header.
- File manager: the account's result files with download and delete, and storage used against the quota.
