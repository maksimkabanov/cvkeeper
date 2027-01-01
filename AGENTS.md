# Agent Guidelines & Repository Context

This file holds what applies to the whole repository. Rules of one app or package live in its own `AGENTS.md`
(with a `CLAUDE.md` that imports it), loaded only when work touches that folder:

- `apps/api/AGENTS.md`: ownership of data, JSON Resume validation, DTO and Swagger rules, HTTP tests.
- `apps/api/src/auth/AGENTS.md`: tokens and cookies, sign-in with Google, email codes, SMTP, rate limits, plans, admin pages.
- `apps/api/src/resume-links/AGENTS.md`, `resume-import`, `tailoring`: links and offers, reading files, requests to a model.
- `apps/renderer/AGENTS.md`: resume templates, the preview document, page-break attributes.
- `apps/workplace/AGENTS.md`: the app; `src/features/company` and `src/features/page-editor` have files of their own.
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
  - `api`: NestJS API service with Prisma (Port 3002); accounts and sign-in are its module `src/auth`.
  - `renderer`: NestJS service without a database that renders resume data with a built-in template into a paged HTML
    document and prints it to PDF with headless Chromium (Port 3004).
  - `gateway`: Nginx gateway configuration: `nginx.conf` for the Docker stack (Port 80), `nginx.dev.conf` for local dev
    (Port 8000).
  - `workplace`: The signed-in app (Vite + React, served under `/workplace`).
  - `e2e`: Browser tests of the whole stack; nothing of it is deployed.
- **`packages/`**:
  - `@repo/common-auth`: verification of RS256 access tokens. `CommonJwtAuthGuard` also limits each signed-in user to
    `USER_REQUESTS_PER_WINDOW` requests a minute per process: a route behind it needs no limit of its own against floods.
  - `@repo/error-reporting`: reports unexpected errors to Sentry without personal data (see [Error reports](#error-reports)).
  - `@repo/api-client`: API client written by its `generate-client.mjs` (`src/generated/**`; the script stops at a form of schema it does
    not know: teach it that one). By hand: `src/core/**` and the files beside it, such as `refresh-on-unauthorized` (on a 401
    refreshes the session once; tabs take turns, as a refresh token works once) and `wait-notice`.
  - `@repo/resume-paginator`: lays a rendered resume out on A4 pages in the browser; `renderer` inlines its bundle into its pages.
  - `@repo/same-person`: whether two names and emails are of one person, in any alphabet; `addressName` writes a name for an address.
  - `@repo/i18n`: languages, helpers and dictionaries.
  - `@repo/ui`: shared UI components.
  - `@repo/typescript-config`, `@repo/eslint-config`: shared configs; the NestJS apps have an ESLint config of their own.

---

## Monorepo Rules & Invariants

### Internal packages

- Import a package only by its alias (`@repo/common-auth`), never from its `src/`, and add no `paths` to `.ts` files in a
  `tsconfig.json`: that breaks `rootDir`.
- Shared packages are compiled into `dist/` with `tsup` or `tsc`.

### Turbo cache

- CI keeps `.turbo/cache` between runs, so a build or a test whose inputs did not change is replayed, not run. By default
  the inputs are the files of the package itself and of the packages in its dependencies. A task that reads anything
  else (a file of another app, an environment variable) must name it in `inputs` or `env` of `turbo.json`, or it will
  answer with an old result.
- The e2e tests of `api` go through Turbo in CI too (`test:e2e`).
- `browser-tests` are skipped when they already passed in the same pull request or on `main` with the same code, whatever
  its comments in TypeScript, documents and unit tests say. `apps/e2e/fingerprint.mjs` lists the files that have no effect on them;
  add one only if neither the images nor the tests use it. "Re-run all jobs" on GitHub runs them anyway.
- `build-and-test` and `browser-tests` are required checks: never skip either job as a whole by a filter on paths, or a pull
  request waits for it forever.

### Languages

- The interface and the resumes come in the same languages: `en`, `es` and `ru`. A changed text is
  translated into all of them in the same PR, once, when the English one is final.
- To save tokens, read and edit only the keys that change, not whole dictionaries.
- Check the layout in a browser in English only. The layout in the other languages is a separate task, done when asked
  for: name it as not checked in the PR.
- A new language goes into `Locale` of `@repo/i18n`, `RESUME_LANGUAGES` of `api`, `renderer` (with `LABELS`) and
  `workplace`, the dictionaries of `web` and `workplace`, the `locales` of every resume template and the names of
  months in `dates.ts` of the profile editor, and the emails of `src/auth` of `api` (`MAIL_LANGUAGES`, `email-texts.ts`); then `pnpm api:generate`. `apps/web/AGENTS.md` and
  `apps/workplace/AGENTS.md` name the rest.

### Accessibility

- The interface is used from the keyboard and with a screen reader: `jsx-a11y` rules of ESLint and `accessibility.spec.ts`
  of `apps/e2e` (axe, WCAG 2.2 AA) check a part of it. It must cost ordinary users nothing: do not change the look or a
  habit of the product for a rule without asking the owner. The look of resumes is up to their templates.
- A page has one `h1` and no level is skipped; the size is set apart from the level (`<Title order={2} size="h4">`).
  Pale texts take their colours from `readableColors` of the workplace's `theme.ts`, not from Mantine's shades.

### NestJS services and Prisma

- `apps/api` and `apps/renderer` are NestJS apps; module resolution MUST use `Node16` / `nodenext` with matching `module` settings in `tsconfig.json`.
- Only `api` has a `schema.prisma` and a database. After changing the schema, run `pnpm --filter api db:generate`.
- The generated Prisma client imports `@prisma/client-runtime-utils` at runtime, so every app with Prisma lists it as a dependency next to `@prisma/client`.
- The generated Prisma client and DTOs (`src/generated/**`) are committed to git, so builds and CI do not need a database.
- Each app keeps its app-wide HTTP setup (cookie parser, global `ValidationPipe` with `whitelist` + `forbidNonWhitelisted`, ...) in `src/configure-app.ts`, applied by both `main.ts` and tests. Put new global middleware/pipes there, not in `main.ts`.

### Waiting for a turn

- Work that must wait stands in a queue in the database (only the page of a shared resume, made in a moment, waits in
  memory): never answer "try again later" because a queue is full. Floods are stopped by the limits of a user or an IP address.
- A person who waits is told only what `nextNotice` of `@repo/api-client/wait-notice` says: nothing at first and in a short
  wait, then that the service is busy and about how many minutes are left. Never the word "queue", a place in it, seconds
  or a countdown.
- A reload goes on with the same place. Whoever closed the page loses it after 15 seconds, but an import of a file goes
  on: the interface promises that one may leave.

### Keys and secrets

- Access tokens are signed with **RS256**: only `api` holds the private key (`JWT_PRIVATE_KEY`) and can issue tokens; every other service gets only the public key (`JWT_PUBLIC_KEY`) and can only verify them. Never give a service other than `api` the private key or the refresh secret.
- JWT keys have no defaults: read them only via `getJwtPublicKey()` / `getJwtPrivateKey()` from `@repo/common-auth` (and `getJwtRefreshSecret()` in `src/auth`). They throw when a variable is unset or holds the wrong kind of key, so a service fails at startup.
- A new environment variable goes, in the same PR, into the `.env.example` of its app and into the app's service in all
  three compose files (`${NAME:?NAME is required}` when the service does not work without it, `${NAME:-}` when it is
  optional); a required one also into `deploy/setup.sh`. `pnpm test:env` checks it; `pnpm env:tidy` takes unused ones out of the local files. `pnpm dev` stops when an `.env` does
  not name a variable of its example, and the deployer when `deploy/.env` lacks a required one.
- `RENDERER_KEY` is the secret with which `api` asks `renderer` for PDFs and shared pages, read via `getRendererKey()`: only these two get
  it. In production it is required; elsewhere both have the same default.
- PEM keys are stored on one line with `\n` for line breaks; `pnpm keys:generate` makes a full set. Real values belong only in the
  deployment environment.
- Deleting an account must reach every service that stores data of a user, and such a service refuses writes of a deleted
  user: read "Deleting an account" in `apps/api/src/auth/AGENTS.md` before adding one.
- A token that is no access token must carry an `aud` claim, an access token has none: see `apps/api/src/auth/AGENTS.md`, Tokens.

### Error reports

- `api`, `renderer` and the server of `web` report answers of 500 and above (except 503) to Sentry by themselves. An error that is
  caught and only logged is not seen there: add `reportError(error, { operation: '<what-failed>' })` next to the log
  line, with a fixed text of ours, never built from data.
- **A report must never hold user data**, and no app gets a Sentry SDK of its own. Before changing what is reported, in a
  service, in the workplace or on the site, read `packages/error-reporting/AGENTS.md`.

### Docker images

- Before changing a Dockerfile, a compose file, `deploy/` or the images in `ci.yml`, or adding a service, read
  `deploy/AGENTS.md`.
- Never run, or tell the user to run, `docker compose up` on the production server: it recreates the database.
- Deploys are rolling, so a migration must work with the previous release's code: add in one release, drop in a later one.
- Whatever an app imports at runtime (`dotenv` included) must be in `dependencies`, not `devDependencies`: the images
  install production dependencies only.
- `docker-compose.yml` and `docker-compose.prod.yml` list the same services; change both together.

### API & Nginx Gateway Routing

- Before changing the gateway, a public route prefix, security headers or caching, read `apps/gateway/AGENTS.md`.
- The gateway's `client_max_body_size` (1 MB) must match `REQUEST_BODY_LIMIT` of `api` and `renderer`.
- All client-side network requests MUST go through the Gateway (relative `/api/...`; in local dev the gateway is
  `http://localhost:8000`).
- NEVER hardcode backend ports (`3002`, `3004`) inside frontend application code.

---

## Command Reference

The setup of a machine, the whole stack in Docker and the tests of single packages are in
[`docs/development.md`](docs/development.md).

- Start development environment: `pnpm dev`
- Build all apps and packages: `pnpm build`
- Run all unit tests: `pnpm test` (builds dependencies first)
- Lint: `pnpm lint` (ESLint, no warnings allowed); fix what it can in one app: `pnpm --filter api exec eslint src --fix`
- Types of the NestJS apps with their specs: `pnpm check-types` (Jest only transpiles specs, so they are checked here)
- Unit tests of one app: `pnpm --filter api test` (Jest, `*.spec.ts` next to the code, config in the app's `package.json` + `tsconfig.spec.json`)
- Unit tests of the workplace app: `pnpm --filter workplace test` (Vitest, `*.spec.ts` next to the code)
- E2E tests (they need a throwaway database in `DATABASE_URL`, migrated, and delete every job in it; CI runs them):
  `pnpm --filter api test:e2e`
- Browser tests of the main paths of a user (`apps/e2e`, Playwright): `pnpm test:browser` builds the whole stack in Docker
  as a project of its own (ports 18080 and 18025, a new database, throwaway keys), tests it and removes it; `--keep` leaves
  it running, other arguments go to Playwright. Once per machine: `pnpm --filter e2e exec playwright install
  chromium-headless-shell`. CI runs them on every pull request. Add one only for a path whose failure would stop people
  from using the product; everything else is a unit test.
- Generate Prisma Client: `pnpm --filter api db:generate` (needs neither a database nor `DATABASE_URL`)
- Apply all migrations to the Postgres in each app's `DATABASE_URL`: `pnpm db:migrate` (`prisma migrate deploy` in every app that has migrations); see what is applied: `pnpm db:status`
- Prisma migrations live in `apps/<app>/migrations/`; without a database, write the SQL by hand and check it with `npx prisma migrate diff --from-schema <old schema> --to-schema schema.prisma --script` in the app folder
- Regenerate the API client after changing controllers or DTOs: `pnpm api:generate`
- Clean build artifacts: `rm -rf apps/*/dist packages/*/dist`
