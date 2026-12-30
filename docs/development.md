# Run it locally

You need Node 22, pnpm, Docker and Nginx (`brew install nginx`).

```bash
pnpm install
pnpm --filter renderer exec playwright-core install chromium-headless-shell
docker compose -f docker-compose.dev.yml up -d
pnpm keys:generate
```

Create the `.env` files of `apps/api` and `apps/renderer` from their examples with `pnpm env:sync`, and fill in
the keys and the database address. `pnpm dev` stops when a variable was added since; the same command adds it.

```bash
# apps/api/.env
DATABASE_URL=postgresql://admin:admin_password@localhost:5432/cvkeeper_api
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
whole stack in Docker instead, see [below](#other-commands).

`pnpm build` and `pnpm test` build and test everything. The tests need no database; those of `renderer` print with a real
Chromium.

## Other commands

The commands used every day are in [`AGENTS.md`](../AGENTS.md).

- Whole stack in Docker: root `.env` from `.env.example` (keys from `pnpm keys:generate`), then `docker compose up --build`;
  site at `http://localhost`, Mailpit at `http://localhost:8025`, Swagger UI at `http://localhost/docs/`. Stop the
  containers of `docker-compose.dev.yml` first: both publish port 8025. Wipe its database: `docker compose down -v`.
  The database of this stack, or of `docker-compose.prod.yml`, from before `db-roles.sql` needs its role once: put
  `API_DB_PASSWORD` into `.env`, run `up`, then
  `docker compose exec postgres sh -c 'psql -U "$POSTGRES_USER" -d postgres -f /docker-entrypoint-initdb.d/z-db-roles.sql'`,
  then `up` again.
- Headless Chromium for PDF printing and the renderer's tests (once per machine, after `pnpm install`):
  `pnpm --filter renderer exec playwright-core install chromium-headless-shell`
- Names of variables missing in the local `.env` files: `pnpm env:check` (also run by `pnpm dev`); add them, empty, with
  the comments of the examples: `pnpm env:sync`. `pnpm env:tidy` leaves only the variables in use, each once, and keeps the
  files as they were in your home folder. None of them prints a value. Unit tests: `pnpm test:env`.
- Generate JWT keys and `RENDERER_KEY` for `.env`: `pnpm keys:generate`
- Local gateway: `pnpm dev` also starts it, with the host's nginx (`brew install nginx`) and `apps/gateway/nginx.dev.conf`,
  at `http://localhost:8000` (macOS lets only root bind ports below 1024). It proxies to the apps on `127.0.0.1`.
- Local mail catcher for verification and reset codes: `docker compose -f docker-compose.dev.yml up -d mailpit` (inbox at `http://localhost:8025`)
- Local databases: `docker compose -f docker-compose.dev.yml up -d postgres` (creates `cvkeeper_api`), then `pnpm db:migrate`
- <a id="before-the-baseline"></a>A database from before 2026-12-27 has the 43 migrations that `0_baseline` replaced, so `api`
  and `pnpm db:migrate` stop at a collation that already exists. To keep its data, in `apps/api`:
  1. If that has already happened, clear the failed attempt: `npx prisma migrate resolve --rolled-back 0_baseline`.
  2. If it may lack some of the 43, apply them from commit 03ae1682: `npx prisma migrate deploy` there. Do not skip this in
     doubt: the next step believes you, and missing tables show only as errors later.
  3. `npx prisma migrate resolve --applied 0_baseline`. For the Docker stacks of the root:
     `docker compose -f <file> run --rm --no-deps api node_modules/.bin/prisma migrate resolve --applied 0_baseline`.

  `prisma migrate dev` offers to reset such a database until the old names are gone:
  `DELETE FROM _prisma_migrations WHERE migration_name < '20261228' AND migration_name <> '0_baseline'`. After that, and in a
  database made from the baseline, code from before the squash cannot run its migrations any more.

## Tests of single packages

- Unit tests of the API client: `pnpm --filter @repo/api-client test` (Vitest, `*.spec.ts` next to the code)
- Unit tests of the search over the features on the site: `pnpm --filter web test` (Vitest)
- Unit tests of the choice of a language: `pnpm --filter @repo/i18n test` (Vitest)
- Unit tests of the paginator: `pnpm --filter @repo/resume-paginator test` (Vitest; the DOM side has no unit tests, check
  page breaks in a browser)
- Unit tests of the fingerprint that decides whether CI repeats the browser tests: `pnpm --filter e2e test` (Node's test
  runner)
- Unit tests of the agent guard hook (`.claude/hooks`): `pnpm test:hooks` (Node's test runner; also part of `pnpm test`)
- Tests of the deployer and the off-site backup script (`deploy`): `pnpm test:deploy` (Node's test runner with stand-ins
  for docker, git, wget, rclone and age; also part of `pnpm test`)
- Unit tests of the per-user rate limit: `pnpm --filter @repo/common-auth test` (Vitest)
- Unit tests of the error reports: `pnpm --filter @repo/error-reporting test` (Vitest, with a stand-in for Sentry)
- Unit tests of comparing people: `pnpm --filter @repo/same-person test` (Vitest)

## Merging pull requests

A pull request merges when `build-and-test` and `browser-tests` are green, even if `main` has moved since. Waiting for a
fresh `main` every time would let in only one pull request per run of CI, while two that pass alone seldom break `main`
together. When that is likely, the branch is updated first: the cases are in `CLAUDE.md`, Git workflow.

What still slips through is caught on `main`: both jobs run there again, and images are built only after they pass, so a
broken `main` is not deployed, not even to staging. Fix it before merging anything else.
