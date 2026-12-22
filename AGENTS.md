# Agent Guidelines & Repository Context

This file holds what applies to the whole repository. Rules of one app or package live in its own `AGENTS.md`
(with a `CLAUDE.md` that imports it), loaded only when work touches that folder:

- `apps/api/AGENTS.md`: ownership of data, JSON Resume validation, DTO and Swagger rules, HTTP tests.
- `apps/auth/AGENTS.md`: tokens and cookies, email codes, SMTP, rate limits.
- `apps/renderer/AGENTS.md`: resume templates, the preview document, page-break attributes.
- `apps/workplace/AGENTS.md`: the profile editor and its validation.
- `apps/web/AGENTS.md`: the Next.js version notice, promo pages, legal pages.

Put a new rule in the nearest file that covers every place it applies to.

The `README.md` files are for people who see the project for the first time, so they stay short: what it does, what is
interesting and links. The details are in `docs/` (`architecture.md`, `development.md`, `api.md`, `auth.md`). When a change
makes a statement of either untrue, correct it in the same PR; rules stay in `AGENTS.md`.

Planned features, their order and the decisions already made are in [`docs/roadmap.md`](docs/roadmap.md); read the
item a task belongs to before planning it, and update the roadmap when a decision changes.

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
    at startup.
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

### Keys and secrets

- Access tokens are signed with **RS256**: only `auth` holds the private key (`JWT_PRIVATE_KEY`) and can issue tokens; every other service gets only the public key (`JWT_PUBLIC_KEY`) and can only verify them. Never give a service other than `auth` the private key or the refresh secret.
- JWT keys have no defaults: read them only via `getJwtPublicKey()` / `getJwtPrivateKey()` from `@repo/common-auth` (and `getJwtRefreshSecret()` in `auth`). They throw when a variable is unset or holds the wrong kind of key, so a service fails at startup.
- A new environment variable goes, in the same PR, into the `.env.example` of its app and into the app's service in all
  three compose files (`${NAME:?NAME is required}` when the service does not work without it, `${NAME:-}` when it is
  optional); a required one also into `deploy/setup.sh`. `pnpm test:env` checks it. `pnpm dev` stops when an `.env` does
  not name a variable of its example, and the deployer when `deploy/.env` lacks a required one.
- `RENDERER_KEY` is the secret with which `api` asks `renderer` for PDFs, read via `getRendererKey()`: only these two get
  it. In production it is required; elsewhere both have the same default.
- PEM keys are stored on one line with `\n` for line breaks; generate a full set with `pnpm keys:generate`. Locally they live in `apps/<app>/.env` (see `apps/<app>/.env.example`); docker-compose takes them from the root `.env` (see `.env.example`) and refuses to start without them. CI sets no keys: unit tests and Swagger generation create throwaway key pairs. Real values belong only in the deployment environment.

- A service that stores data of a user must learn of the account's deletion: `auth` writes an order for it in the
  transaction that deletes the account and repeats it until the service confirms (`AccountDeliveryService`, today for
  `api` only). The service deletes the data, keeps the user's id with `deletedAt`, and refuses (401) every write of a
  deleted user inside the transaction of that write (`UsersService.lockActive` in `api`): an access token stays valid
  for up to 15 minutes after the deletion. A new such service needs all of this, and a line in "How the
  services talk" of `docs/architecture.md`.
- A token for one purpose between services carries an `aud` claim (`ACCOUNT_DELETION_AUDIENCE` in `@repo/common-auth`);
  access tokens have none, and `CommonJwtStrategy` rejects a token that has one.

### Error reports

- `main.ts` of `api`, `auth` and `renderer` calls `startErrorReports('<service>')`; without `SENTRY_DSN` it does nothing.
  `configureApp` calls `useErrorReports(app)`, which reports every answer of 500 and above except 503.
- An error that is caught and only logged (mail, background jobs) is not seen there: add
  `reportError(error, { operation: '<what-failed>' })` next to the log line. `operation` is a fixed text of ours, never
  built from data.
- Every failed print is reported once, by the one who knows the cause: `renderer` its 5xx (a full queue and a timeout
  too), `api` a `renderer` that refuses or does not answer, the workplace a lost connection or an answer of the gateway.
  Limits (403, 429) are not failures.
- **A report must never hold user data.** It is built from a list of allowed parts (`describe-error.ts`): the type, the
  codes, the calls of the stack, the route pattern. Messages can quote a resume or an email, so only those that match
  `SAFE_MESSAGES` are sent; the rest stay in the container's log. For the same reason the package uses `@sentry/core`
  alone, which collects nothing by itself (and takes about 20 MB instead of the 67 MB of `@sentry/node`): do not
  replace it with a full SDK or add its integrations.
- The same error is reported once an hour per process, so an outage does not use up the quota.
- The workplace sends its errors to `POST /api/client-errors` of `api` (`features/error-reports`), which passes them on
  with `reportClientError`: the browser holds no DSN, and its message goes through the same `SAFE_MESSAGES`. The browser
  sends only the type, the calls of its own bundle (paths, no site) and the page as a pattern (`/profiles/:id`); the DTO
  refuses anything else. Do not add a Sentry SDK to a frontend. They go to a Sentry project of their own,
  `SENTRY_CLIENT_DSN` of `api` (to `SENTRY_DSN` while it is unset), so the noise of browsers stays apart from errors of
  the services.

### Docker images

- Every app image except the gateway builds from the repository root (`docker build -f apps/<app>/Dockerfile .`) the
  way `apps/renderer/Dockerfile` does: `turbo prune <app> --docker`, `pnpm install`, `pnpm --filter "<app>..." run build`
  (not turbo: the root `turbo.json` names packages the pruned repository lacks), then a Debian slim runner with a
  production-only install and the build output, running as `node`. So whatever an app imports at runtime (`dotenv`
  included) must be in `dependencies`, not `devDependencies`. The root `.dockerignore` keeps `node_modules`, build
  output and `.env` files out of every image.
- `api` and `auth` run `prisma migrate deploy` on start, then the app: the compose stacks need no separate migration
  step (`pnpm db:migrate` is for databases on the host). `init-dbs.sql` creates both databases on Postgres' first start.
- Production deploys are rolling (`deploy/deployer.sh`, see `deploy/README.md`): the new container starts next to the
  old one and the old one stops once the new one is healthy. So every app service has a healthcheck in
  `deploy/docker-compose.yml` (a new service needs one too), and a migration must work with the previous release's
  code: add in one release, drop in a later one.
- Never run, or tell the user to run, `docker compose up` on the production server: it recreates the database and may
  start an old image (`deploy/README.md`, Day to day). An edit of `deploy/.env` is applied by the deployer. The default
  of `IMAGE_TAG` in `deploy/docker-compose.yml` is a tag that does not exist, so that such an `up` fails: keep it.
- Images of others in `deploy/docker-compose.yml` are pinned by digest (`name:tag@sha256:...`), or a new push of the tag
  would restart the database unasked; `pnpm test:deploy` checks it.
- UptimeRobot watches production from outside through the gateway (`deploy/README.md`, Uptime monitoring): the site,
  `/workplace/`, `/api/health` of `api` (503 when its database does not answer) and `/api/auth/health`,
  `/api/render/health`. These routes answer with `Cache-Control: no-store` and no data. A new service gets such a route
  and a monitor; keep the container healthchecks off the database, so a database outage does not stop deploys.
- `workplace` is the static Vite build served by nginx on 8080 (`apps/workplace/nginx.conf`), which answers every app
  route with the index page of its language. `web` runs `next start` on 3000.
- `docker-compose.yml` (project `cvkeeper-stack`, with Mailpit) and `docker-compose.prod.yml` (project `cvkeeper`, real
  SMTP) list the same services; change both together.

### API & Nginx Gateway Routing

- All client-side network requests MUST go through the Gateway (relative `/api/...`; in local dev the gateway is
  `http://localhost:8000`).
- NEVER hardcode backend ports (`3001`, `3002`, `3004`) inside frontend application code.
- Nginx routes `/api/auth/*` to the `auth` service, `/api/render/*` to `renderer` (except
  `/api/render/pdf`, which gets a 404: only `api` calls it), `/api/*` to the `api` service,
  `/workplace/*` and `/<locale>/workplace/*` to `workplace` and the rest to `web`. The Docker stack's gateway
  (`apps/gateway/nginx.conf`) reaches them by compose service name, always through a variable in `proxy_pass` (`set $web_upstream http://web:3000;`) with Docker's `resolver 127.0.0.11`, so a recreated container's new IP is picked up without restarting the gateway; `nginx.dev.conf` by `127.0.0.1` ports. Its `client_max_body_size` (1 MB) must match `REQUEST_BODY_LIMIT` of `api` and `renderer` (`/api/resume-import` has its own, larger one), and it must pass `X-Forwarded-For` (`proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for`), which the rate limits of `auth` rely on.
- The Docker stack's gateway adds the security headers (HSTS, `nosniff`, `frame-ancestors 'self'`) to every answer. An
  `add_header` inside a `location` drops them there: repeat them or set the header in the app. It also sends every 4xx
  and 5xx with `Cache-Control: no-store`, as Cloudflare would keep a 404 of Next.js for a year.
- Left uncached on purpose: profiles and lists (another tab or device may have changed them), previews (cheap, and
  different after every edit) and PDFs (they would put resume data in one more place).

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
- Unit tests of the agent guard hook (`.claude/hooks`): `pnpm test:hooks` (Node's test runner; also part of `pnpm test`)
- Tests of the deployer and the off-site backup script (`deploy`): `pnpm test:deploy` (Node's test runner with stand-ins
  for docker, git, wget, rclone and age; also part of `pnpm test`)
- E2E tests (need a throwaway database in `DATABASE_URL`, migrated; they delete every job in it; CI runs them):
  `pnpm --filter api test:e2e`
- Headless Chromium for PDF printing and the renderer's tests (once per machine, after `pnpm install`):
  `pnpm --filter renderer exec playwright-core install chromium-headless-shell`
- Whole stack in Docker: root `.env` from `.env.example` (keys from `pnpm keys:generate`), then `docker compose up --build`;
  site at `http://localhost`, Mailpit at `http://localhost:8025`, Swagger UI at `http://localhost/docs/`. Stop the
  containers of `docker-compose.dev.yml` first: both publish port 8025. Wipe its database: `docker compose down -v`.
- Server: `docker compose -f docker-compose.prod.yml up -d --build` (real SMTP, no Mailpit, TLS in front of port 80).
- One image: `docker build -f apps/<app>/Dockerfile -t cvkeeper-<app> .` from the root (`api`, `auth`, `renderer`, `web`,
  `workplace`; the gateway builds from `apps/gateway`).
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
- Production: `deploy/docker-compose.yml` on a Contabo VPS (Ubuntu, x86), at https://cvkeeper.maxkab.com via a Cloudflare
  Tunnel. CI pushes amd64 images to GHCR after every green push to `main` and the stack's `deployer` container rolls
  them out within a minute; setup and operations, off-site backups included, in `deploy/README.md`. A new app service needs its image in the
  `images` matrix of `ci.yml` and a service in `deploy/docker-compose.yml`.
- Clean build artifacts: `rm -rf apps/*/dist packages/*/dist`
