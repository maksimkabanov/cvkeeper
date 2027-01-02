# Agent Guidelines & Repository Context

This file holds what applies to the whole repository. An app, a package or a feature with rules of its own has an
`AGENTS.md` in its folder, loaded only when work touches it. Before changing such a part from another folder, read its file:

- `apps/api` (with `src/auth`, `src/resume-links`, `src/resume-import`, `src/tailoring`), `apps/renderer`, `apps/web`,
  `apps/workplace` (with `src/features/company`, `src/features/page-editor`).
- `apps/gateway`: routes, security headers, caching.
- `packages/error-reporting`: what is reported to Sentry and what a report may hold.
- `deploy`: Dockerfiles, compose files, the images in `ci.yml`, production.

A rule goes into the nearest file that covers every place it applies to, and only when breaking it is easy, costly and not
visible from the code. How things work belongs in the code, its comments and `docs/`.

When a change makes a statement of a `README.md` or of `docs/` untrue, correct it in the same PR. Planned features and the
decisions already made are in [`docs/roadmap.md`](docs/roadmap.md), with a file for each item in `docs/roadmap/`: before
planning a task read only the item it belongs to, update it when a decision changes, and delete it when it is finished.

This repository is public. Costs and margins, the current state of production (what is off, missing or weak) and launch
checklists go to the owner's private repository `cvkeeper-notes`, never to the roadmap or a PR description.

## Architecture

A Turborepo monorepo managed with `pnpm`; more in [`docs/architecture.md`](docs/architecture.md).

- `apps/web`: the public site (Next.js). `apps/workplace`: the signed-in app (Vite + React, under `/workplace`).
- `apps/api`: NestJS with Prisma (port 3002), the only service with a database; accounts are its module `src/auth`.
- `apps/renderer`: NestJS, draws resumes as HTML and PDF (port 3004). `apps/gateway`: Nginx. `apps/e2e`: browser tests.
- `packages/api-client`: generated, but for `src/core/**` and the files beside it. `packages/ui`, `i18n`, `common-auth`,
  `error-reporting`, `resume-paginator`, `same-person`: shared code, imported only by its alias (`@repo/ui`), never from `src/`.

## Rules for the whole repository

### Turbo cache

- CI replays a build or a test whose inputs did not change. A task that reads anything but the files of its package and of its
  dependencies (a file of another app, an environment variable) must name it in `inputs` or `env` of `turbo.json`, or it will
  answer with an old result.
- `apps/e2e/fingerprint.mjs` lists the files without an effect on the browser tests, which are skipped when nothing else changed:
  add one only if neither the images nor the tests use it.
- `build-and-test` and `browser-tests` are required checks: never skip either job as a whole by a filter on paths, or a pull
  request waits for it forever.

### Languages

- The interface and the resumes come in `en`, `es` and `ru`. A changed text is translated into all of them in the same PR,
  once, when the English one is final. Read and edit only the keys that change, not whole dictionaries.
- Check the layout in a browser in English only, and name the other languages as not checked in the PR.
- A new language also goes into `RESUME_LANGUAGES` of `api`, `renderer` (with `LABELS`) and `workplace`, the `locales` of every
  resume template, `dates.ts` of the profile editor and the emails (`MAIL_LANGUAGES`, `email-texts.ts`);
  `apps/web/AGENTS.md` and `apps/workplace/AGENTS.md` name the rest.

### Accessibility

- The interface is used from the keyboard and with a screen reader; ESLint and `accessibility.spec.ts` check only a part of it.
  Do not change the look or a habit of the product for such a rule without asking the owner.
- Pale texts take their colours from `readableColors` of the workplace's `theme.ts`, not from Mantine's shades.

### NestJS services

- The app-wide HTTP setup (pipes, cookie parser) is in `src/configure-app.ts`, applied by both `main.ts` and the tests: put new
  global middleware there, not in `main.ts`.

### Waiting for a turn

- Work that must wait stands in a queue: never answer "try again later" because a queue is full.
- A person who waits is told only what `nextNotice` of `@repo/api-client/wait-notice` says. Never the word "queue", a place in
  it, seconds or a countdown.

### Keys and secrets

- Only `api` holds the private key (`JWT_PRIVATE_KEY`) and the refresh secret; every other service gets only `JWT_PUBLIC_KEY`.
  Only `api` and `renderer` get `RENDERER_KEY`. Read keys through their getters (`getJwtPublicKey()` and the like), which throw
  when one is missing, and give them no defaults.
- A new environment variable goes, in the same PR, into the `.env.example` of its app and into the app's service in all
  three compose files (`${NAME:?NAME is required}` when the service does not work without it, `${NAME:-}` when it is
  optional); a required one also into `deploy/setup.sh`. `pnpm test:env` checks it.

### Error reports

- Answers of 500 and above (except 503) reach Sentry by themselves. An error that is caught and only logged does not: add
  `reportError(error, { operation: '<what-failed>' })` next to the log line, with a fixed text of ours, never built from data.
- **A report must never hold user data**, and no app gets a Sentry SDK of its own.

### Production

- Never run, or tell the user to run, `docker compose up` on the production server: it recreates the database.
- Deploys are rolling, so a migration must work with the previous release's code: add in one release, drop in a later one.
- Whatever an app imports at runtime must be in `dependencies`, not `devDependencies`: the images install only these.
- The browser asks the api only through the gateway (relative `/api/...`): never write a backend port into frontend code.

## Commands

The setup of a machine, the whole stack in Docker and the tests of single packages are in
[`docs/development.md`](docs/development.md).

- `pnpm dev`, `pnpm build`, `pnpm lint` (no warnings allowed), `pnpm check-types`, `pnpm test`; for one app:
  `pnpm --filter api test`.
- E2E tests of the api: `pnpm --filter api test:e2e`. They need a throwaway, migrated database in `DATABASE_URL` and delete
  every job in it; CI runs them.
- Browser tests of the main paths (`apps/e2e`): `pnpm test:browser` builds the whole stack in Docker, tests it and removes it;
  `--keep` leaves it running, other arguments go to Playwright. Once per machine: `pnpm --filter e2e exec playwright install
  chromium-headless-shell`. CI runs them on every pull request. Add one only for a path whose failure would stop people
  from using the product.
- After changing a controller or a DTO: `pnpm api:generate`. After changing `schema.prisma`: `pnpm --filter api db:generate`.
  Both results are committed.
- Migrations live in `apps/api/migrations/`: `pnpm db:migrate` applies them, `pnpm db:status` shows what is applied. Without a
  database write the SQL by hand and check it in `apps/api` with
  `npx prisma migrate diff --from-schema <old schema> --to-schema schema.prisma --script`.
