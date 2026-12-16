# cvkeeper

Keep your career data in one place and print it as a polished resume. Live at **[cvkeeper.maxkab.com](https://cvkeeper.maxkab.com)**.

[![CI](https://github.com/maksimkabanov/cvkeeper/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/maksimkabanov/cvkeeper/actions/workflows/ci.yml)

You fill in a profile once, pick a template and download a PDF whose pages are the ones you saw on the screen. The data
is plain [JSON Resume](https://jsonresume.org): import it, edit it as a form or as JSON, export it, or delete it with
the account.

| Profile editor | Template, settings and live preview |
| --- | --- |
| ![Profile editor with the work section open](docs/images/editor.jpg) | ![Print dialog with a template and the preview](docs/images/print.jpg) |

## Architecture

```mermaid
flowchart LR
    browser([Browser]) --> gateway[gateway<br/>Nginx]
    gateway --> web[web<br/>Next.js, public site]
    gateway --> workplace[workplace<br/>Vite + React, signed-in app]
    gateway -->|/api/auth| auth[auth<br/>NestJS]
    gateway -->|/api| api[api<br/>NestJS]
    gateway -->|/api/render| renderer[renderer<br/>NestJS + Chromium]
    auth --> authdb[(Postgres<br/>cvkeeper_auth)]
    api --> apidb[(Postgres<br/>cvkeeper_api)]
    auth -.->|delete user data,<br/>retried until confirmed| api
```

| Path | What it does |
| --- | --- |
| [`apps/web`](apps/web/README.md) | Public site in English, Spanish and Russian, built ahead as static pages |
| [`apps/workplace`](apps/workplace/README.md) | The app behind sign-in: profiles, templates, printing, account |
| [`apps/api`](apps/api/README.md) | Organizations, profiles, resumes |
| [`apps/auth`](apps/auth/README.md) | Accounts, email codes, tokens |
| [`apps/renderer`](apps/renderer/README.md) | Resume data and a template in, HTML pages or a PDF out |
| `apps/gateway` | The only entry point; routes by path |
| [`packages/resume-paginator`](packages/resume-paginator/README.md) | Page-break algorithm shared by the preview and the PDF |
| `packages/common-auth` | Access-token verification for the NestJS services |
| `packages/error-reporting` | Errors to Sentry, built so that they cannot carry resume data |
| `packages/api-client` | API client generated from OpenAPI, and the token refresh |
| `packages/ui`, `packages/i18n` | Shared components and translations |

## Decisions and their price

**Three backend services, not one and not ten.** Each split has a reason beyond size. `auth` is alone because it is the
only holder of the key that signs tokens; the others can verify a token but never issue one. `renderer` is alone because
it runs Chromium on user input: it has no database, no secrets and no network while printing, and a crash there leaves
editing untouched. Everything else is modules inside `api`. The price is that `auth` and `api` share no transaction, so
deleting an account needs the next point.

**A table instead of a message broker.** Deleting an account writes an order for `api` in the same transaction that
deletes the user (a transactional outbox). The order is sent at once and then every minute until `api` confirms, and
repeating it is harmless. The whole stack runs on one machine with 8 GB of memory, where RabbitMQ or Redis would be one
more thing to run, back up and monitor for very little traffic. The planned print queue follows the same idea with
`FOR UPDATE SKIP LOCKED`. A broker becomes worth it when several consumers need the same events.

**The browser decides page breaks, and the PDF reuses them.** CSS printing breaks pages in places the preview cannot
show. Here one script lays the resume out on A4 pages; the preview runs it in an iframe and the PDF is the same document
printed by headless Chromium. The price is a browser on the server, so prints are limited: two at a time, with fair
turns between users.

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

**Data belongs to an organization, not to a user.** Today everyone has a personal one. Team accounts are the next large
step of the [roadmap](docs/roadmap.md), and ownership is expensive to change after the fact.

## Security and privacy

- Tokens travel only in `httpOnly` cookies. Access tokens (RS256) live 15 minutes; refresh tokens are stored as hashes
  and replaced on every use.
- Sign-in, codes and mail are rate-limited, and the time of a sign-in or password reset answer does not tell whether the
  account exists.
- The preview runs in a sandboxed iframe with an opaque origin. The printed page cannot reach the network, so resume
  data cannot make the server request a URL.
- Error reports are built from a list of allowed parts; the text of a resume or an email is never among them.
- Someone who is not a member of an organization gets a 404, not a 403.

## Delivery

Every change goes through a pull request. A green `main` builds ARM images, and the server rolls them out by itself: a
new container starts next to the old one and takes over once it is healthy, otherwise the old one stays. Under constant
load this dropped none of 44,713 requests. It also means that a migration has to work with the previous release.
One job dumps the databases daily and another sends encrypted copies off-site. Details are in [`deploy/README.md`](deploy/README.md).

## Known limits

- Rate limits and the print queue live in the memory of one process. More instances need the Postgres queue first.
- The API tests run against an in-memory stand-in for Prisma, so raw SQL and locks are not covered in CI yet.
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

Copy `.env.example` to `.env` in `apps/api`, `apps/auth` and `apps/renderer`, and fill in the keys and the two database
addresses:

```bash
# apps/api/.env
DATABASE_URL=postgresql://admin:admin_password@localhost:5432/cvkeeper_api
# apps/auth/.env
DATABASE_URL=postgresql://admin:admin_password@localhost:5432/cvkeeper_auth
SMTP_HOST=localhost
SMTP_PORT=1025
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
