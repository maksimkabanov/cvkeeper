# Agent Guidelines & Repository Context

## Project Architecture Overview

This repository (`cvkeeper`) is a Turborepo monorepo managed with `pnpm`.

### Directory Structure:

- **`apps/`**:
  - `web`: Next.js frontend with URL-based i18n support.
  - `api`: NestJS Core API service with Prisma (Port 3002).
  - `auth`: NestJS Auth service with Prisma (Port 3001).
  - `gateway`: Local/Docker Nginx gateway configuration (Port 80/8000).
  - `workplace`: Additional frontend/microservice application.
- **`packages/`**:
  - `@repo/common-auth`: Shared auth logic, guards, strategies (bundled via `tsup` into `dist/`).
  - `@repo/api-client`: Auto-generated API client.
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
- The generated Prisma client and DTOs (`src/generated/**`) are committed to git, so builds and CI do not need a database.
- App-wide HTTP setup of `apps/api` (cookie parser, global `ValidationPipe` with `whitelist` + `forbidNonWhitelisted`) lives in `src/configure-app.ts` and is applied by both `main.ts` and tests. Put new global middleware/pipes there, not in `main.ts`.
- Protected `api` controllers use `@UseGuards(CommonJwtAuthGuard)` and `@CurrentUserId()` from `@repo/common-auth`; the JWT comes from the `access_token` cookie or a Bearer header.
- JWT secrets (`JWT_SECRET`, `JWT_REFRESH_SECRET`) have no defaults: read them only via `getJwtSecret()` / `getJwtRefreshSecret()` from `@repo/common-auth`, which throw when a variable is unset, so a service fails at startup instead of running with a guessable key. Both values must be identical for `auth` and `api`. Locally they live in `apps/<app>/.env` (see `apps/<app>/.env.example`); docker-compose takes them from the root `.env` (see `.env.example`) and refuses to start without them. CI uses placeholders because build and unit tests need no real keys; real values belong only in the deployment environment (e.g. GitHub Environment secrets for a deploy job).
- HTTP-level tests of `api` boot the real `AppModule` with `PrismaService` overridden by an in-memory fake (see `src/profile-data/profile-data.http.spec.ts`), so they run without a database.
- Module resolution in NestJS apps MUST use `Node16` / `nodenext` with matching `module` settings in `tsconfig.json`.

### 3. API & Nginx Gateway Routing

- All client-side network requests MUST go through the Gateway (`http://localhost/api/...` or relative `/api/...`).
- NEVER hardcode backend ports (`3001`, `3002`) inside frontend application code.
- Nginx routes `/api/auth/*` to the `auth` service and `/api/*` to the `api` service.

---

## Command Reference

- Start development environment: `pnpm dev`
- Build all apps and packages: `pnpm build`
- Run all unit tests: `pnpm test` (builds dependencies first)
- Unit tests of one app: `pnpm --filter api test` (Jest, `*.spec.ts` next to the code, config in the app's `package.json` + `tsconfig.spec.json`)
- E2E tests (need a running database): `pnpm --filter api test:e2e`
- Generate Prisma Client: `pnpm --filter api db:generate` / `pnpm --filter auth db:generate`
- Regenerate the API client after changing controllers or DTOs: `pnpm api:generate`
- Clean build artifacts: `rm -rf apps/*/dist packages/*/dist`
