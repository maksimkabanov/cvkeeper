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
- **Reading a resume file.** A PDF goes to a Claude model, which answers in a fixed JSON format; the result is a draft the
  user checks before saving. The file stays in memory and is never stored. One file a week per user; a failed reading is
  given back, but at most three files a day reach the model.
- **Lists.** Paged by a cursor on `(updatedAt, id)` with a matching index. Summary fields are read out of the JSONB
  document in SQL; the document and the photo stay in the database.
- **Find and replace.** A preview lists every match, then the chosen ones change in one transaction. If a profile was
  edited in between, nothing is changed.
- **Deleted accounts.** `auth` orders the deletion through a route the gateway does not expose, with a token made for
  this purpose only. The id of the deleted user is kept, because their access token stays valid for up to 15 minutes and
  must not create the data again.

## Why it is built this way

| Choice | Reason | Price |
| --- | --- | --- |
| JSONB document instead of tables per section | Always read and saved whole; the format is a standard | Search inside documents needs its own indexes |
| Optimistic versions instead of locks | Editing takes minutes; a lock would outlive a closed tab | The user has to settle a conflict |
| Cursors instead of page numbers | Stable while items are added, fast at any depth | No jump to page N |
| A language model in the cloud reads resume files | Any layout and language, a fraction of a cent per file | The file leaves the server; a model can misread |
| Raw SQL for the summary list | Prisma cannot select parts of a JSON column | One query to maintain by hand |

## Run and test

```bash
pnpm --filter api dev
pnpm --filter api test
```

It listens on port 3002, with Swagger at `/docs`. The HTTP tests boot the real application with an in-memory stand-in for
Prisma. Conventions for changing the code are in [`AGENTS.md`](AGENTS.md).
