# cvkeeper

Keep your career data in one place and print it as a polished resume. Live at **[cvkeeper.maxkab.com](https://cvkeeper.maxkab.com)**.

[![CI](https://github.com/maksimkabanov/cvkeeper/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/maksimkabanov/cvkeeper/actions/workflows/ci.yml)

You fill in a profile once, pick a template and download a PDF whose pages are the ones you saw on the screen. The data
is plain [JSON Resume](https://jsonresume.org): import it, edit it as a form or as JSON, export it, or delete it with
the account. An existing resume in PDF can be read into a new profile by a language model, which the user checks before
saving.

| Profile editor | Template, settings and live preview |
| --- | --- |
| ![Profile editor with the work section open](docs/images/editor.jpg) | ![Print dialog with a template and the preview](docs/images/print.jpg) |

## Architecture

```mermaid
flowchart LR
    browser([Browser]) --> gateway[gateway: Nginx]
    gateway --> web[web: Next.js, public site]
    gateway --> workplace[workplace: Vite + React, signed-in app]
    gateway -->|/api/auth| auth[auth: NestJS]
    gateway -->|/api| api[api: NestJS]
    gateway -->|/api/render| renderer[renderer: NestJS + Chromium]
    auth --> authdb[(Postgres cvkeeper_auth)]
    api --> apidb[(Postgres cvkeeper_api, with the job queue)]
    api -->|resume PDF from the queue| claude[Claude API]
    auth -.->|delete user data, retried until confirmed| api
```

| Path | What it does |
| --- | --- |
| [`apps/web`](apps/web/README.md) | Public site in English, Spanish, French, Portuguese and Russian, built ahead as static pages |
| [`apps/workplace`](apps/workplace/README.md) | The app behind sign-in: profiles, templates, printing, account |
| [`apps/api`](apps/api/README.md) | Profiles, resumes, reading resume files through a queue |
| [`apps/auth`](apps/auth/README.md) | Accounts, email codes, tokens |
| [`apps/renderer`](apps/renderer/README.md) | Resume data and a template in, HTML pages or a PDF out |
| `apps/gateway` | The only entry point; routes by path |
| [`packages/resume-paginator`](packages/resume-paginator/README.md) | Page-break algorithm shared by the preview and the PDF |
| `packages/common-auth` | Access-token verification for the NestJS services |
| `packages/error-reporting` | Errors to Sentry, built so that they cannot carry resume data |
| `packages/api-client` | API client generated from OpenAPI, and the token refresh |
| `packages/ui`, `packages/i18n` | Shared components and translations |

### How the services talk

**A request does not go to `auth`.** `auth` signs access tokens with its private key; `api` and `renderer` hold only the
public key and check a token themselves, in memory. The browser calls `auth` only to sign in, to ask who it is when the
app opens and to renew the access token every 15 minutes. So a busy `api` puts no load on `auth`, and while `auth` is
down, editing goes on until the access token runs out.

**`api` asks `renderer` for the PDFs.** It counts each one against the user's limit and keeps it in a queue in its
database, which `renderer` does not have. A worker of `api` sends the print to `renderer` with a secret only the two know,
as the user's own access token may run out while the print waits.

**Deleting an account goes from `auth` to the others.** Each service keeps its own database, so a deletion must reach
every service that holds data of the user. Today that is `api`:

1. `auth`, in one transaction, clears the name, email and password, marks the user deleted, ends their sessions and
   writes an order into its table `AccountDeletion`. Either all of it happens or none: the order cannot get lost.
2. `auth` sends the order to `api` right away, over the internal network to a route the gateway does not expose, with a
   token made for this purpose only. If `api` does not confirm, the order stays in the table and is sent again every
   minute, also after a restart.
3. `api` deletes the user's profiles, resumes and jobs and keeps a mark that the user is deleted. Doing it twice changes
   nothing, so repeating an order is safe.
4. `auth` deletes the order once `api` confirms.

An access token cannot be taken back and stays valid for up to 15 minutes after the deletion, in another browser too.
It cannot store anything: `api` checks the mark in the same transaction that would write, and answers 401. A request that
starts at the same moment as the deletion waits for it, so it is either deleted with the rest or refused.

## Decisions and their price

**Three backend services, not one and not ten.** Each split has a reason beyond size. `auth` is alone because it is the
only holder of the key that signs tokens; the others can verify a token but never issue one. `renderer` is alone because
it runs Chromium on user input: it has no database, holds only the public key that verifies tokens, has no network while
printing, and a crash there leaves editing untouched. Everything else is modules inside `api`. The price is that `auth` and `api` share no transaction, so
deleting an account needs the next point.

**A table instead of a message broker.** Deleting an account writes an order for `api` in the same transaction that
deletes the user (a transactional outbox). The order is sent at once and then every minute until `api` confirms, and
repeating it is harmless. The whole stack runs on one machine with 8 GB of memory, where RabbitMQ or Redis would be one
more thing to run, back up and monitor for very little traffic. A broker becomes worth it when several consumers need the
same events.

**Reading a resume file is a job in a Postgres queue.** A PDF goes to a Claude model, which answers in a fixed JSON
format; the result is a draft profile the user checks before saving. A reading takes tens of seconds and costs money, so
an upload is answered at once with its place in the queue, and workers take jobs with `FOR UPDATE SKIP LOCKED` and a
lease: three files are read at a time, two containers of a rolling deploy never read the same file, and a file of a
crashed worker is read again. The job, the file and the counter of the user's limit (three files in 30 days, a failed reading
given back, and a cap of 200 files a day for the whole service, as accounts are cheap) share one transaction. The file is deleted once it is read and never gets into the backups. The price is a
worker that polls every 2 seconds, and a file that leaves the server for the model.

**Printing goes through the same queue.** A burst of prints or a restart loses none of them: up to 200 wait in the table,
two are printed at a time, and a user has one running print, so many prints of one person do not hold up the others.
A failed print is tried once more, then given back. The price is that a copy of the resume and the PDF lie in the
database for a while, the PDF for an hour.

**The browser decides page breaks, and the PDF reuses them.** CSS printing breaks pages in places the preview cannot
show. Here one script lays the resume out on A4 pages; the preview runs it in an iframe and the PDF is the same document
printed by headless Chromium. The price is a browser on the server, so printing is for signed-in users only and limited:
two at a time, and 20 PDFs in 30 days per user.

**Resumes are one JSONB document.** A profile is always read and saved whole, and JSON Resume is an existing standard,
so a table per section would add joins and no benefit. The API validates every field against the schema, and lists read
only their summary fields in SQL, so large documents and photos stay in the database. The price is that a search by
skill across many profiles will need indexes of its own.

**Saves never overwrite silently.** A save names the version it started from. The check and the write are a single
statement; a stale version gets a 409 and the editor lets the user choose. This is simpler than merging documents, which
nobody has needed so far.

**Next.js for the site, Vite for the app.** The public pages need static HTML, metadata and languages in the address.
The editor is a client-side app behind a login, where server rendering would only add a server to run. They deploy
separately and share components and translations through packages.

**One source of truth for limits.** Field lengths, formats and list sizes are declared once, on the DTOs of `api`. They
travel through OpenAPI into the generated client and into the validation of the form.

**Data belongs to a user directly.** There is no organization around an individual. A company will be an entity of its
own that a user may belong to, added when the first company needs it (see the [roadmap](docs/roadmap.md)).

## Security and privacy

- Tokens travel only in `httpOnly` cookies. Access tokens (RS256) live 15 minutes; refresh tokens are stored as hashes
  and replaced on every use.
- Sign-in, codes and mail are rate-limited, and the time of a sign-in or password reset answer does not tell whether the
  account exists.
- Every route of `renderer` but its font files needs an access token, like those of `api`: the preview and the PDF are
  not a free rendering service for anyone. Every PDF counts against the user's limit, as the gateway closes the
  renderer's own PDF route.
- The preview runs in a sandboxed iframe with an opaque origin. The printed page cannot reach the network, so resume
  data cannot make the server request a URL.
- A resume file is sent to the model only for reading and deleted after it; nothing of it is logged.
- Error reports are built from a list of allowed parts; the text of a resume or an email is never among them.
- Asking for another user's record gets a 404, not a 403.

## Delivery

Every change goes through a pull request. A green `main` builds amd64 images, and the server rolls them out by itself: a
new container starts next to the old one and takes over once it is healthy, otherwise the old one stays. Under constant
load this dropped none of 44,713 requests. It also means that a migration has to work with the previous release.
One job dumps the databases daily and another sends encrypted copies off-site. Details are in [`deploy/README.md`](deploy/README.md).

## Known limits

- Rate limits (per IP on public routes, per user on every route with an access token) live in the memory of one process.
- The HTTP tests of `api` run against an in-memory stand-in for Prisma; only the queues have e2e tests against a real
  Postgres, so other raw SQL is not covered in CI yet.
- `workplace` uses two component libraries, shadcn for the shell and Mantine for the editor's forms. It was faster to
  build and costs bundle size.

## Run it locally

You need Node 22, pnpm, Docker and Nginx (`brew install nginx`).

```bash
pnpm install
pnpm --filter renderer exec playwright-core install chromium-headless-shell
docker compose -f docker-compose.dev.yml up -d
pnpm keys:generate
```

Create the `.env` files of `apps/api`, `apps/auth` and `apps/renderer` from their examples with `pnpm env:sync`, and fill in
the keys and the two database addresses. `pnpm dev` stops when a variable was added since; the same command adds it.

```bash
# apps/api/.env
DATABASE_URL=postgresql://admin:admin_password@localhost:5432/cvkeeper_api
# apps/auth/.env
DATABASE_URL=postgresql://admin:admin_password@localhost:5432/cvkeeper_auth
SMTP_HOST=localhost
SMTP_PORT=1025
OWN_SMTP_HOST=localhost
OWN_SMTP_PORT=1025
```

```bash
pnpm db:migrate
pnpm dev
```

The site is at `http://localhost:8000`, and the mail it sends (sign-up codes) at `http://localhost:8025`. To run the
whole stack in Docker instead, see the command reference in [`AGENTS.md`](AGENTS.md).

`pnpm build` and `pnpm test` build and test everything. The tests need no database; those of `renderer` print with a real
Chromium.

## How it is developed

The project is also an exercise in working with coding agents. The rules they follow are in the repository:
[`AGENTS.md`](AGENTS.md) and one per app for conventions, [`CLAUDE.md`](CLAUDE.md) for the workflow and the definition of
done, and a [hook](.claude/hooks/guard.mjs) that blocks pushes to `main`, reading secrets and editing generated code.
Features start from the [roadmap](docs/roadmap.md), which also records why decisions were made.
