# Agent Guidelines & Repository Context

This file holds what applies to the whole repository. Rules of one app or package live in its own `AGENTS.md`
(with a `CLAUDE.md` that imports it), loaded only when work touches that folder:

- `apps/api/AGENTS.md`: ownership of data, JSON Resume validation, DTO and Swagger rules, HTTP tests.
- `apps/auth/AGENTS.md`: tokens and cookies, email codes, SMTP, rate limits.
- `apps/renderer/AGENTS.md`: resume templates, the preview document, page-break attributes.
- `apps/workplace/AGENTS.md`: the profile editor and its validation.
- `apps/web/AGENTS.md`: the Next.js version notice, promo pages, legal pages.
- `apps/gateway/AGENTS.md`: routes, headers and caching of the gateway.
- `packages/error-reporting/AGENTS.md`: what is reported to Sentry and what a report may hold.
- `deploy/AGENTS.md`: Docker images, compose files, production.

Put a new rule in the nearest file that covers every place it applies to.

The `README.md` files are for people who see the project for the first time, so they stay short: what it does, what is
interesting and links. The details are in `docs/` (`architecture.md`, `development.md`, `api.md`, `auth.md`). When a change
makes a statement of either untrue, correct it in the same PR; rules stay in `AGENTS.md`.

Planned features, their order and the decisions already made are in [`docs/roadmap.md`](docs/roadmap.md), with a file
for each item in `docs/roadmap/`. Before planning a task read that file and only the item the task belongs to, and update
them when a decision changes. When an item is finished, delete its file and its lines in the plan.

This repository is public. Costs and margins, the current state of production (what is off, missing or weak) and launch
checklists go to the owner's private repository `cvkeeper-notes`, never to the roadmap or a PR description.

## Project Architecture Overview

This repository (`cvkeeper`) is a Turborepo monorepo managed with `pnpm`.

- **`apps/`**:
  - `web`: Next.js frontend with URL-based i18n support.
  - `api`: NestJS Core API service with Prisma (Port 3002).
  - `auth`: NestJS Auth service with Prisma (Port 3001).
  - `renderer`: NestJS service without a database that renders resume data with a built-in template into a paged HTML
    document and prints it to PDF with headless Chromium (Port 3004).
  - `gateway`: Nginx gateway configuration: `nginx.conf` for the Docker stack (Port 80), `nginx.dev.conf` for local dev
    (Port 8000).
  - `workplace`: The signed-in app (Vite + React, served under `/workplace`).
  - `e2e`: Browser tests of the whole stack; nothing of it is deployed.
- **`packages/`**:
  - `@repo/common-auth`: Verification of RS256 access tokens (strategy, guard, decorators, key loading), bundled via `tsup` into `dist/`.
    `CommonJwtAuthGuard` also limits each signed-in user to `USER_REQUESTS_PER_WINDOW` requests a minute per process,
    over all routes of a service, and answers 429 with `Retry-After` above it: a route behind it needs no limit of its
    own against floods. Counters are in memory, keyed by `userId`.
  - `@repo/error-reporting`: Reports unexpected errors of the NestJS services to Sentry without personal data, bundled
    via `tsup` into `dist/` (see [Error reports](#error-reports)).
  - `@repo/api-client`: Auto-generated API client (`src/generated/**`), plus hand-written `src/refresh-on-unauthorized.ts`
    (exported as `@repo/api-client/refresh-on-unauthorized`): an axios interceptor that, on a 401, calls `/api/auth/refresh`
    once and retries the request. Tabs take turns through a Web Lock, as a refresh token works once. Frontends install it
    at startup. Also by hand: `src/wait-notice.ts`, what a person who waits for a turn is told, and `src/shared-resume.ts`.
  - `@repo/resume-paginator`: Lays a rendered resume out on A4 pages in the browser (pure algorithm in `paginate.ts`,
    DOM side in `dom-host.ts`), bundled via `tsup` into `dist/browser.global.js`, which `renderer` inlines into its pages.
  - `@repo/i18n`: Internationalization helpers and dictionaries.
  - `@repo/ui`: Shared UI component library.
  - `@repo/typescript-config`: Shared `tsconfig.json` bases.
  - `@repo/eslint-config`: ESLint configs of the React apps (`react-internal`, `next-js`); the NestJS apps have their own.

---

## Monorepo Rules & Invariants

### Internal packages

- **DO NOT** import TypeScript source files directly from package `src/` directories (e.g., `import {} from '@repo/common-auth/src'`).
- Shared packages MUST be pre-compiled into `dist/` using `tsup` or `tsc`.
- Consuming apps MUST import packages strictly via their workspace alias (e.g., `import {} from '@repo/common-auth'`).
- **NEVER** add manual `paths` mappings pointing to `.ts` files inside an app's `tsconfig.json` (this breaks the `rootDir` compiler option).

### Turbo cache

- CI keeps `.turbo/cache` between runs, so a build or a test whose inputs did not change is replayed, not run. By default
  the inputs are the files of the package itself and of the packages in its dependencies. A task that reads anything
  else (a file of another app, an environment variable) must name it in `inputs` or `env` of `turbo.json`, or it will
  answer with an old result.
- The e2e tests of `api` and `auth` go through Turbo in CI too (`test:e2e`).
- `browser-tests` are skipped when they already passed in the same pull request with the same code, whatever its comments
  in TypeScript, documents and unit tests say. `apps/e2e/fingerprint.mjs` lists the files that have no effect on them;
  add one only if neither the images nor the tests use it. "Re-run all jobs" on GitHub runs them anyway.
- Merging requires `build-and-test` and `browser-tests`, also for an auto-merge, so neither job may be skipped as a whole
  by a filter on paths: a required check that never starts blocks the pull request.

### Languages

- The interface and the resumes come in the same languages: `en`, `es`, `fr`, `pt` (Brazilian) and `ru`. A changed
  text is translated into all of them in the same PR, once, when the English one is final.
- To save tokens, read and edit only the keys that change, not whole dictionaries.
- Check the layout in a browser in English only. The layout in the other languages is a separate task, done when asked
  for: name it as not checked in the PR.
- A new language goes into `Locale` of `@repo/i18n`, `RESUME_LANGUAGES` of `api`, `renderer` (with `LABELS`) and
  `workplace`, the dictionaries of `web` and `workplace`, the `locales` of every resume template and the names of
  months in `dates.ts` of the profile editor, and the emails of `auth` (`MAIL_LANGUAGES`, `email-texts.ts`); then `pnpm api:generate`. `apps/web/AGENTS.md` and
  `apps/workplace/AGENTS.md` name the rest.

### NestJS services and Prisma

- `apps/api` and `apps/auth` are NestJS apps; module resolution MUST use `Node16` / `nodenext` with matching `module` settings in `tsconfig.json`.
- Each has its own `schema.prisma` and database. After changing a schema, run `pnpm --filter <app> db:generate`.
- The generated Prisma client imports `@prisma/client-runtime-utils` at runtime, so every app with Prisma lists it as a dependency next to `@prisma/client`.
- The generated Prisma client and DTOs (`src/generated/**`) are committed to git, so builds and CI do not need a database.
- Each app keeps its app-wide HTTP setup (cookie parser, global `ValidationPipe` with `whitelist` + `forbidNonWhitelisted`, ...) in `src/configure-app.ts`, applied by both `main.ts` and tests. Put new global middleware/pipes there, not in `main.ts`.

### Waiting for a turn

- Work that must wait stands in a queue in the database: never answer "try again later" because a queue is full. Floods are
  stopped by the limits of a user or an IP address.
- A person who waits is told only what `nextNotice` of `@repo/api-client/wait-notice` says: nothing at first and in a short
  wait, then that the service is busy and about how many minutes are left. Never the word "queue", a place in it, seconds
  or a countdown.
- A reload goes on with the same place. Whoever closed the page loses it after 15 seconds, but an import of a file goes
  on: the interface promises that one may leave.

### Keys and secrets

- Access tokens are signed with **RS256**: only `auth` holds the private key (`JWT_PRIVATE_KEY`) and can issue tokens; every other service gets only the public key (`JWT_PUBLIC_KEY`) and can only verify them. Never give a service other than `auth` the private key or the refresh secret.
- JWT keys have no defaults: read them only via `getJwtPublicKey()` / `getJwtPrivateKey()` from `@repo/common-auth` (and `getJwtRefreshSecret()` in `auth`). They throw when a variable is unset or holds the wrong kind of key, so a service fails at startup.
- A new environment variable goes, in the same PR, into the `.env.example` of its app and into the app's service in all
  three compose files (`${NAME:?NAME is required}` when the service does not work without it, `${NAME:-}` when it is
  optional); a required one also into `deploy/setup.sh`. `pnpm test:env` checks it. `pnpm dev` stops when an `.env` does
  not name a variable of its example, and the deployer when `deploy/.env` lacks a required one.
- `RENDERER_KEY` is the secret with which `api` asks `renderer` for PDFs and shared pages, read via `getRendererKey()`: only these two get
  it. In production it is required; elsewhere both have the same default.
- PEM keys are stored on one line with `\n` for line breaks; generate a full set with `pnpm keys:generate`. Locally they live in `apps/<app>/.env` (see `apps/<app>/.env.example`); docker-compose takes them from the root `.env` (see `.env.example`) and refuses to start without them. CI sets no keys: unit tests and Swagger generation create throwaway key pairs. Real values belong only in the deployment environment.

- A service that stores data of a user must learn of the account's deletion: `auth` writes an order for it in the
  transaction that deletes the account and repeats it until the service confirms (`AccountDeliveryService`, today for
  `api` only). The service deletes the data, keeps the user's id with `deletedAt`, and refuses (401) every write of a
  deleted user inside the transaction of that write (`UsersService.lockActive` in `api`): an access token stays valid
  for up to 15 minutes after the deletion. A new such service needs all of this, and a line in "How the
  services talk" of `docs/architecture.md`.
- A token for one purpose between services carries an `aud` claim (`ACCOUNT_DELETION_AUDIENCE`, `LIMITS_RESET_AUDIENCE`,
  `SHARING_BLOCK_AUDIENCE` in `@repo/common-auth`); access tokens have none, and `CommonJwtStrategy` rejects a token that has one.

### Error reports

- `api`, `auth` and `renderer` report answers of 500 and above (except 503) to Sentry by themselves. An error that is
  caught and only logged is not seen there: add `reportError(error, { operation: '<what-failed>' })` next to the log
  line, with a fixed text of ours, never built from data.
- **A report must never hold user data**, and no app gets a Sentry SDK of its own. Before changing what is reported, in a
  service or in the workplace, read `packages/error-reporting/AGENTS.md`.

### Docker images

- Before changing a Dockerfile, a compose file, `deploy/` or the images in `ci.yml`, or adding a service, read
  `deploy/AGENTS.md`.
- Never run, or tell the user to run, `docker compose up` on the production server: it recreates the database and may
  start an old image (`deploy/README.md`, Day to day).
- Deploys are rolling, so a migration must work with the previous release's code: add in one release, drop in a later one.
- Whatever an app imports at runtime (`dotenv` included) must be in `dependencies`, not `devDependencies`: the images
  install production dependencies only.
- `docker-compose.yml` and `docker-compose.prod.yml` list the same services; change both together.

### API & Nginx Gateway Routing

- Before changing the gateway, a public route prefix, security headers or caching, read `apps/gateway/AGENTS.md`.
- The gateway's `client_max_body_size` (1 MB) must match `REQUEST_BODY_LIMIT` of `api` and `renderer`.
- All client-side network requests MUST go through the Gateway (relative `/api/...`; in local dev the gateway is
  `http://localhost:8000`).
- NEVER hardcode backend ports (`3001`, `3002`, `3004`) inside frontend application code.

---

## Command Reference

- Start development environment: `pnpm dev`
- Build all apps and packages: `pnpm build`
- Run all unit tests: `pnpm test` (builds dependencies first)
- Lint: `pnpm lint` (ESLint, no warnings allowed); fix what it can in one app: `pnpm --filter api exec eslint src --fix`
- Types of the NestJS apps with their specs: `pnpm check-types` (Jest only transpiles specs, so they are checked here)
- Unit tests of one app: `pnpm --filter api test` (Jest, `*.spec.ts` next to the code, config in the app's `package.json` + `tsconfig.spec.json`)
- Unit tests of the API client: `pnpm --filter @repo/api-client test` (Vitest, `*.spec.ts` next to the code)
- Unit tests of the choice of a language: `pnpm --filter @repo/i18n test` (Vitest)
- Unit tests of the workplace app: `pnpm --filter workplace test` (Vitest, `*.spec.ts` next to the code)
- Unit tests of the paginator: `pnpm --filter @repo/resume-paginator test` (Vitest; the DOM side has no unit tests, check
  page breaks in a browser)
- Unit tests of the fingerprint that decides whether CI repeats the browser tests: `pnpm --filter e2e test` (Node's test
  runner)
- Unit tests of the agent guard hook (`.claude/hooks`): `pnpm test:hooks` (Node's test runner; also part of `pnpm test`)
- Tests of the deployer and the off-site backup script (`deploy`): `pnpm test:deploy` (Node's test runner with stand-ins
  for docker, git, wget, rclone and age; also part of `pnpm test`)
- E2E tests (each app needs a throwaway database of its own in `DATABASE_URL`, migrated; those of `api` delete every job
  in it; CI runs them): `pnpm --filter api test:e2e`, `pnpm --filter auth test:e2e`
- Browser tests of the main paths of a user (`apps/e2e`, Playwright): `pnpm test:browser` builds the whole stack in Docker
  as a project of its own (ports 18080 and 18025, a new database, throwaway keys), tests it and removes it; `--keep` leaves
  it running, other arguments go to Playwright. Once per machine: `pnpm --filter e2e exec playwright install
  chromium-headless-shell`. CI runs them on every pull request. Add one only for a path whose failure would stop people
  from using the product; everything else is a unit test.
- Headless Chromium for PDF printing and the renderer's tests (once per machine, after `pnpm install`):
  `pnpm --filter renderer exec playwright-core install chromium-headless-shell`
- Whole stack in Docker: root `.env` from `.env.example` (keys from `pnpm keys:generate`), then `docker compose up --build`;
  site at `http://localhost`, Mailpit at `http://localhost:8025`, Swagger UI at `http://localhost/docs/`. Stop the
  containers of `docker-compose.dev.yml` first: both publish port 8025. Wipe its database: `docker compose down -v`.
- Unit tests of the per-user rate limit: `pnpm --filter @repo/common-auth test` (Vitest)
- Unit tests of the error reports: `pnpm --filter @repo/error-reporting test` (Vitest, with a stand-in for Sentry)
- Names of variables missing in the local `.env` files: `pnpm env:check` (also run by `pnpm dev`); add them, empty, with
  the comments of the examples: `pnpm env:sync`. Neither prints a value. Unit tests: `pnpm test:env`.
- Generate JWT keys and `RENDERER_KEY` for `.env`: `pnpm keys:generate`
- Local gateway: `pnpm dev` also starts it, with the host's nginx (`brew install nginx`) and `apps/gateway/nginx.dev.conf`,
  at `http://localhost:8000` (macOS lets only root bind ports below 1024). It proxies to the apps on `127.0.0.1`.
- Local mail catcher for verification and reset codes: `docker compose -f docker-compose.dev.yml up -d mailpit` (inbox at `http://localhost:8025`)
- Generate Prisma Client: `pnpm --filter api db:generate` / `pnpm --filter auth db:generate`
- Apply all migrations to the Postgres in each app's `DATABASE_URL`: `pnpm db:migrate` (`prisma migrate deploy` in every app that has migrations); see what is applied: `pnpm db:status`
- Local databases: `docker compose -f docker-compose.dev.yml up -d postgres` (creates `cvkeeper_api` and `cvkeeper_auth`), then `pnpm db:migrate`
- Prisma migrations live in `apps/<app>/migrations/`; without a database, write the SQL by hand and check it with `npx prisma migrate diff --from-schema <old schema> --to-schema schema.prisma --script` in the app folder
- Regenerate the API client after changing controllers or DTOs: `pnpm api:generate`
- Clean build artifacts: `rm -rf apps/*/dist packages/*/dist`
