# cvkeeper

Keep your career data in one place and turn it into polished resumes.

A Turborepo monorepo managed with `pnpm`:

| Path                       | What it is                                                         |
| -------------------------- | ------------------------------------------------------------------ |
| `apps/web`                 | Public Next.js site with localized pages                           |
| `apps/workplace`           | Signed-in app (Vite + React) under `/workplace`                    |
| `apps/api`                 | NestJS core API: profiles, resumes, organizations (Prisma)         |
| `apps/auth`                | NestJS auth service: email codes, RS256 access tokens (Prisma)     |
| `apps/renderer`            | NestJS service that renders resumes to HTML and prints them to PDF |
| `apps/gateway`             | Nginx in front of all services                                     |
| `packages/api-client`      | Generated API client plus the token-refresh interceptor            |
| `packages/common-auth`     | Access-token verification for NestJS services                      |
| `packages/resume-paginator`| Lays a rendered resume out on A4 pages                             |
| `packages/i18n`, `packages/ui` | Shared translations and UI components                          |

## Getting started

```bash
pnpm install
docker compose -f docker-compose.dev.yml up -d postgres mailpit
pnpm keys:generate   # put the keys into apps/<app>/.env (see .env.example files)
pnpm db:migrate
pnpm dev             # site at http://localhost:8000
```

`pnpm build` and `pnpm test` build and test everything. The full command reference, architecture rules and conventions
live in [`AGENTS.md`](AGENTS.md); production deployment in [`deploy/README.md`](deploy/README.md).

Planned work is in [`docs/roadmap.md`](docs/roadmap.md).
