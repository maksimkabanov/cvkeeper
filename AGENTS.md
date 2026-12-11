# Agent Guidelines & Repository Context

## Project Architecture Overview

This repository (`cvkeeper`) is a Turborepo monorepo managed with `pnpm`.

### Directory Structure:

- **`apps/`**:
  - `web`: Next.js frontend with URL-based i18n support.
  - `api`: NestJS Core API service with Prisma (Port 3002).
  - `auth`: NestJS Auth service with Prisma (Port 3001).
  - `gateway`: Local/Docker Nginx gateway configuration (Port 80/8000).
  - `workplace`: The signed-in app (Vite + React, served under `/workplace`). Its pages use shadcn components from `@repo/ui`;
    the profile editor (`src/features/profile-data`, pages `profiles` and `profile-editor`) uses Mantine (`@mantine/core`,
    `modals`, `notifications`, loaded as the CSS layer `mantine` between Tailwind's `base` and `utilities`) and `@dnd-kit`
    for sortable lists and tags.
- **`packages/`**:
  - `@repo/common-auth`: Verification of RS256 access tokens (strategy, guard, decorators, key loading), bundled via `tsup` into `dist/`.
  - `@repo/api-client`: Auto-generated API client (`src/generated/**`), plus hand-written `src/refresh-on-unauthorized.ts`
    (exported as `@repo/api-client/refresh-on-unauthorized`): an axios interceptor that, on a 401, calls `/api/auth/refresh`
    once and retries the request. Frontends install it at startup; its tests run with Vitest.
  - `@repo/i18n`: Internationalization helpers and dictionaries.
  - `@repo/ui`: Shared UI component library.
  - `@repo/typescript-config`: Shared `tsconfig.json` bases.
  - `@repo/eslint-config`: Shared linter configs.

---

## Critical Monorepo Rules & Invariants

### 1. Internal Package Exports & Imports

- **DO NOT** import TypeScript source files directly from package `src/` directories (e.g., `import {} from '@repo/common-auth/src'`).
- Shared packages MUST be pre-compiled into `dist/` using `tsup` or `tsc`.
- Consuming apps MUST import packages strictly via their workspace alias (e.g., `import {} from '@repo/common-auth'`).
- **NEVER** add manual `paths` mappings pointing to `.ts` files inside an app's `tsconfig.json` (this breaks the `rootDir` compiler option).

### 2. NestJS Microservices & Prisma Rules

- Microservices run using NestJS.
- `apps/api` and `apps/auth` both use Prisma ORM, each with its own `schema.prisma` and database. After changing a schema, run `pnpm --filter <app> db:generate`.
- The generated Prisma client imports `@prisma/client-runtime-utils` at runtime, so every app with Prisma lists it as a dependency next to `@prisma/client`.
- The generated Prisma client and DTOs (`src/generated/**`) are committed to git, so builds and CI do not need a database.
- App-wide HTTP setup of `apps/api` (cookie parser, JSON body limit `REQUEST_BODY_LIMIT` = 1 MB, global `ValidationPipe` with `whitelist` + `forbidNonWhitelisted`) lives in `src/configure-app.ts` and is applied by both `main.ts` and tests. Put new global middleware/pipes there, not in `main.ts`.
- Protected `api` controllers use `@UseGuards(CommonJwtAuthGuard)` and `@CurrentUserId()` from `@repo/common-auth`; the JWT comes from the `access_token` cookie or a Bearer header.
- Data in `api` belongs to an **organization**, never directly to a user. Every user has one `PERSONAL` organization (created on the first `GET /api/orgs`); companies are `COMPANY` organizations with several members (`Membership`: `OWNER` / `ADMIN` / `MEMBER`). A new entity gets `orgId` (FK to `Organization`) plus `createdById`, its routes live under `api/orgs/:orgId/...` with `@UseGuards(CommonJwtAuthGuard, OrgMemberGuard)` and `@ApiParam({ name: 'orgId', type: String })`, and handlers take the org from `@CurrentOrgId()`, not from the raw param. Queries filter by `orgId`. A non-member gets 404. See `src/profile-data` and `src/organizations`.
- The workplace profile editor takes every limit of a JSON Resume document (lengths, item counts, URL/email formats, date patterns) from the API's OpenAPI document, exported as `@repo/api-client/openapi-schema.json` (`swagger-api.json`), so a change to the DTOs reaches the client with `pnpm api:generate`. Do not copy the limits into frontend code; add a rule to `EXTRA_FORMATS` in `src/features/profile-data/model/validate.ts` only for what OpenAPI cannot express. Before saving, the client drops blank strings, `null` and empty objects/arrays (`cleanResume`), because the API rejects them. Import never rejects a file for its values: `repairResume` (`model/repair.ts`) rewrites dates such as `Apr 2022` and links without a scheme, cuts texts and lists to their limits, leaves out what it cannot fix, and the import dialog reports every change.
- `ProfileData.content` is a JSON Resume v1.0.0 document, validated field by field by the DTOs in `src/profile-data/dto/json-resume.dto.ts` (with length and item-count limits in `JSON_RESUME_LIMITS`). Only fields of the specification are accepted: anything else, at any depth, gets 400. Do not add custom fields to these DTOs. `PATCH` replaces `content` as a whole; `POST .../profile-data/:id/duplicate` copies a record within its organization. `basics.image` takes an http(s) URL or the photo itself as a PNG/JPEG base64 `data:` URL of at most `JSON_RESUME_LIMITS.imageDataUrl` characters; the workplace shrinks uploads to 400 px JPEG before saving.
- Nested request DTOs need `@ValidateNested()` + `@Type(() => Dto)` so the global pipe checks and whitelists their fields. For a lazy Swagger type write `type: () => Dto` inline in the options object: `nestjs/swagger` recognizes a lazy type only by the function name `type`, and an anonymous thunk produces an empty `$ref` that breaks `pnpm api:generate`.
- `PrismaService` is provided once by the global `PrismaModule`; feature modules must not list it in their own `providers`.
- Generated Prisma DTOs (`src/generated/dto`) hold scalar fields only (`separateRelationFields`); relation fields are in `*_relations.ts` and must not be used as Swagger response types, because circular relations break `pnpm api:generate`.
- Access tokens are signed with **RS256**: only `auth` holds the private key (`JWT_PRIVATE_KEY`) and can issue tokens; every other service gets only the public key (`JWT_PUBLIC_KEY`) and can only verify them. `CommonJwtStrategy` pins `algorithms: ['RS256']`, so HS256 tokens forged with the public key and `alg: none` tokens are rejected. Never give a service other than `auth` the private key.
- Refresh tokens are issued and verified only by `auth`, with an HS256 secret (`JWT_REFRESH_SECRET`) that no other service has. Their strategy and guard live in `apps/auth/src/jwt-refresh.strategy.ts`, not in `@repo/common-auth`.
- Token lifetimes live in `apps/auth/src/token-lifetimes.ts`: access tokens 15 minutes; refresh tokens 7 days, or 400 days with "remember me" (`rememberMe` on login/register). Without it both auth cookies are session cookies (no `maxAge`); with it they are persistent. The choice is stored in `RefreshToken.persistent` and carried over on every refresh rotation, so a remembered device stays signed in while it is used.
- Tokens travel only in the httpOnly `access_token` / `refresh_token` cookies (options in `apps/auth/src/auth-cookies.ts`, `Secure` when `NODE_ENV=production`); sign-in answers carry only `user` in the body, never tokens. `refresh` revokes the old token with a conditional update, so of two parallel requests with one token only one gets a new pair. Every refresh token has a random `jti`, so its hash (a unique column) never repeats.
- Emails are stored and looked up trimmed and lower-cased: `normalizeEmail` / `@NormalizeEmail()` in `apps/auth/src/email.ts`, applied in every DTO with an email and in `AuthService`.
- Public `auth` routes are rate-limited per client IP and route with `@nestjs/throttler` (`apps/auth/src/rate-limits.ts`): `login`, `verify-email`, `reset-password` 10 a minute; `register`, `resend-verification`, `forgot-password` 5 a minute; over the limit they answer 429. Counters live in memory of one process. `auth` trusts `X-Forwarded-For` from loopback and private networks (`TRUSTED_PROXIES` in `configure-app.ts`), so the gateway must pass it (`proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for`).
- A new account must confirm its email before it gets a session: `register` only creates the user and emails a 6-digit code; `POST /api/auth/verify-email` checks it and signs in. `login` of an unverified user answers 403 and emails a fresh code. `forgot-password` + `reset-password` set a new password with a code and revoke all refresh tokens. Codes live in `EmailCode` (SHA-256 hash only), managed by `apps/auth/src/email-codes/email-code.service.ts`: 15 minutes, 5 attempts, one new code per user and purpose a minute. `resend-verification` and `forgot-password` answer success whether or not the account exists; keep it that way.
- `auth` sends mail over SMTP (`nodemailer`, `apps/auth/src/mail`), configured by `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`. Without `SMTP_HOST` the emails are only logged, and in production (`NODE_ENV=production`) the service refuses to start. For local development run Mailpit from `docker-compose.dev.yml` (SMTP on `localhost:1025`, inbox at `http://localhost:8025`).
- App-wide HTTP setup of `apps/auth` (trusted proxies, cookie parser, global `ValidationPipe` with `whitelist` + `forbidNonWhitelisted`) lives in `apps/auth/src/configure-app.ts`, as in `api`. Its tests use the in-memory Prisma fake in `apps/auth/test/fake-prisma.ts` (see `src/email-flows.http.spec.ts`).
- JWT keys have no defaults: read them only via `getJwtPublicKey()` / `getJwtPrivateKey()` from `@repo/common-auth` and `getJwtRefreshSecret()` from `apps/auth/src/refresh-secret.ts`. They throw when a variable is unset or holds the wrong kind of key (e.g. a private key in `JWT_PUBLIC_KEY`), so a service fails at startup. PEM keys are stored on one line with `\n` for line breaks; generate a full set with `pnpm keys:generate`. Locally they live in `apps/<app>/.env` (see `apps/<app>/.env.example`); docker-compose takes them from the root `.env` (see `.env.example`), passes the private key and refresh secret only to `auth`, and refuses to start without them. CI sets no keys: unit tests and Swagger generation create throwaway key pairs. Real values belong only in the deployment environment (e.g. GitHub Environment secrets for a deploy job).
- HTTP-level tests of `api` boot the real `AppModule` with `PrismaService` overridden by an in-memory fake (see `src/profile-data/profile-data.http.spec.ts`), so they run without a database.
- Module resolution in NestJS apps MUST use `Node16` / `nodenext` with matching `module` settings in `tsconfig.json`.

### 3. API & Nginx Gateway Routing

- All client-side network requests MUST go through the Gateway (`http://localhost/api/...` or relative `/api/...`).
- NEVER hardcode backend ports (`3001`, `3002`) inside frontend application code.
- Nginx routes `/api/auth/*` to the `auth` service and `/api/*` to the `api` service. Its `client_max_body_size` (1 MB) must match `REQUEST_BODY_LIMIT` of `api`.
- `apps/api/nest-cli.json` copies `src/generated/client` into `dist` (as `auth` does): the generated Prisma client is JavaScript, which `tsc` does not emit.

---

## Command Reference

- Start development environment: `pnpm dev`
- Build all apps and packages: `pnpm build`
- Run all unit tests: `pnpm test` (builds dependencies first)
- Unit tests of one app: `pnpm --filter api test` (Jest, `*.spec.ts` next to the code, config in the app's `package.json` + `tsconfig.spec.json`)
- Unit tests of the API client: `pnpm --filter @repo/api-client test` (Vitest, `*.spec.ts` next to the code)
- Unit tests of the workplace app: `pnpm --filter workplace test` (Vitest, `*.spec.ts` next to the code)
- E2E tests (need a running database): `pnpm --filter api test:e2e`
- Generate JWT keys for `.env`: `pnpm keys:generate`
- Local mail catcher for verification and reset codes: `docker compose -f docker-compose.dev.yml up -d mailpit` (inbox at `http://localhost:8025`)
- Generate Prisma Client: `pnpm --filter api db:generate` / `pnpm --filter auth db:generate`
- Apply all migrations to the Postgres in each app's `DATABASE_URL`: `pnpm db:migrate` (`prisma migrate deploy` in every app that has migrations); see what is applied: `pnpm db:status`
- Local databases: `docker compose -f docker-compose.dev.yml up -d postgres` (creates `cvkeeper_api` and `cvkeeper_auth`), then `pnpm db:migrate`
- Prisma migrations live in `apps/<app>/migrations/`; without a database, write the SQL by hand and check it with `npx prisma migrate diff --from-schema <old schema> --to-schema schema.prisma --script` in the app folder
- Regenerate the API client after changing controllers or DTOs: `pnpm api:generate`
- Clean build artifacts: `rm -rf apps/*/dist packages/*/dist`
