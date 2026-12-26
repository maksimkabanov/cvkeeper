# api

The core service: profiles, companies, links to resumes, PDF import and the job queue. NestJS, Prisma, PostgreSQL.

## Highlights

- **Private by default.** Every query is limited to the user of the token. Someone else's record is a 404.
- **Strict validation.** A profile is checked field by field against JSON Resume. Unknown fields are refused, not dropped.
- **No silent overwrites.** A save names the version it started from. If another tab saved first, it gets a 409.
- **PDF import.** A Claude model reads the file and answers in a fixed JSON format. The user checks the draft before saving.
- **Links that can spread.** A shared page and its PDF are made once for all readers, without the parts the owner hides.
  A closed link stops working at once.
- **Companies.** Profiles of employees, search by skills, changes proposed for approval, resumes without names and offers
  to clients ([cvkeeper for companies](../../docs/companies.md)).
- **Queue in PostgreSQL.** Imports and prints survive a restart. Two containers never take the same job, and a job of a
  crashed one is taken over.
- **Limits that hold.** Parallel requests cannot pass a limit together, and a failed import or print is given back.

Each rule in detail: [How api behaves](../../docs/api.md).

## Why it is built this way

| Choice | Reason | Price |
| --- | --- | --- |
| JSONB document instead of tables per section | Always read and saved whole; the format is a standard | Search inside documents needs its own indexes |
| Optimistic versions instead of locks | Editing takes minutes; a lock would outlive a closed tab | The user has to settle a conflict |
| Cursors instead of page numbers | Stable while items are added, fast at any depth | No jump to page N |
| A language model in the cloud reads resume files | Any layout and language, a fraction of a cent per file | The file leaves the server; a model can misread |
| A queue in a Postgres table, not Redis or RabbitMQ | Joins the transaction that counts the reading or the print; no other service on a server with 8 GB | Workers poll every 2 seconds; not for thousands of jobs a second |
| Files wait in the database, not on a disk | Both containers of a deploy see them; deleted with the job | Up to 1 GB there: 200 files a day of 5 MB |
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
