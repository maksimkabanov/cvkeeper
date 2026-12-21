# api

The core API: profiles (JSON Resume documents) and resumes. NestJS, Prisma, PostgreSQL.

## Behaviour worth knowing

- **Access.** A record belongs to a user, and every query is limited to the user of the access token. A stranger gets a
  404, which does not reveal that the record exists.
- **Validation.** A profile is checked field by field against JSON Resume v1.0.0. Unknown fields are refused at any depth
  instead of being dropped, so nobody loses data without noticing.
- **Save conflicts.** `PATCH` takes the `updatedAt` the edit started from. The check, the write and the answer are one
  statement, so two saves of the same version cannot both pass; the second gets a 409.
- **Limits.** One service, `Entitlements`, knows what a user may do, so plans can be added in one place; today everyone
  has the same limits, such as 10 profiles. A check takes an advisory lock per user first, so parallel requests cannot
  pass a limit together. A limit over time counts from the first use, not from the start of a calendar week or month.
- **PDFs.** The user asks `api`, which counts the PDF (20 in 30 days) and puts it into a queue in the same transaction.
  Two are printed at a time by `renderer`, one of a user at a time. A print that fails is tried once more, then the use
  is given back; one whose container crashed is taken over by another. The PDF waits an hour for the user.
- **Reading a resume file.** A PDF goes to a Claude model, which answers in a fixed JSON format; the result is a draft the
  user checks before saving. Three files in 30 days per user; a failed reading is
  given back, but at most three files a day reach the model. As an account costs only an email, the whole service also
  sends at most 200 files a day, which bounds the bill whatever the number of accounts.
- **Queue of files.** An upload is answered at once with its place in the queue; three files are read at a time, so twenty
  people at once all get through and the last waits a minute or two. A worker takes a job with `FOR UPDATE SKIP LOCKED`
  and a lease: two containers of a deploy never read the same file at once, and the file of a crashed one is read again. An answer that
  comes after the lease is over is dropped. The model's failures are tried twice. The file is deleted once it is read,
  the draft after 7 days, and neither gets into the backups.
- **Lists.** Paged by a cursor on `(updatedAt, id)` with a matching index. Summary fields are read out of the JSONB
  document in SQL; the document and the photo stay in the database.
- **Find and replace.** A preview lists every match, then the chosen ones change in one transaction. If a profile was
  edited in between, nothing is changed.
- **Deleted accounts.** `auth` orders the deletion through a route the gateway does not expose, with a token made for
  this purpose only. The id of the deleted user is kept, because their access token stays valid for up to 15 minutes and
  must not create the data again. Usage counters are kept: they are counted under the `limitsId` of the token, which
  a new account of the same email shares with the deleted one.

## Why it is built this way

| Choice | Reason | Price |
| --- | --- | --- |
| JSONB document instead of tables per section | Always read and saved whole; the format is a standard | Search inside documents needs its own indexes |
| Optimistic versions instead of locks | Editing takes minutes; a lock would outlive a closed tab | The user has to settle a conflict |
| Cursors instead of page numbers | Stable while items are added, fast at any depth | No jump to page N |
| A language model in the cloud reads resume files | Any layout and language, a fraction of a cent per file | The file leaves the server; a model can misread |
| A queue in a Postgres table, not Redis or RabbitMQ | Joins the transaction that counts the reading or the print; no other service on a server with 8 GB | Workers poll every 2 seconds; not for thousands of jobs a second |
| Files wait in the database, not on a disk | Both containers of a deploy see them; deleted with the job | Up to 500 MB there when the queue is full |
| Raw SQL for the summary list | Prisma cannot select parts of a JSON column | One query to maintain by hand |

## Run and test

```bash
pnpm --filter api dev
pnpm --filter api test
# Deletes every job of the database it runs on: use a throwaway one with the migrations applied
DATABASE_URL=postgresql://... pnpm --filter api test:e2e
```

It listens on port 3002, with Swagger at `/docs`. The HTTP tests boot the real application with an in-memory stand-in for
Prisma; the e2e tests run the queues against a real Postgres. Conventions for changing the code are in [`AGENTS.md`](AGENTS.md).
