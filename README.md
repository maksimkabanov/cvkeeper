# cvkeeper

A resume builder where the pages you see are the pages you print. Live at **[cvkeeper.maxkab.com](https://cvkeeper.maxkab.com)**.

[![CI](https://github.com/maksimkabanov/cvkeeper/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/maksimkabanov/cvkeeper/actions/workflows/ci.yml)

Write about your experience once, pick a template and download a PDF, or send a link that always shows the last saved
version. An existing resume can be imported from PDF. The interface and the resumes come in five languages.

| Profile editor | Template, settings and live preview |
| --- | --- |
| ![Profile editor showing the page of the resume](docs/images/editor.jpg) | ![Template and settings beside the page of the resume](docs/images/look.jpg) |

## Highlights

- **[Own page-break algorithm](packages/resume-paginator/README.md).** The preview and the PDF run the same code, so a page
  ends in the same place on the screen and on paper.
- **[PDF import with the Claude API](apps/api/README.md).** The model answers in a fixed JSON format, and the user checks
  the result.
- **[Isolated PDF rendering](apps/renderer/README.md).** Chromium runs in a service of its own, without a database and
  without network access while it prints.
- **[Deploys without downtime](deploy/README.md#how-a-change-reaches-production).** A green `main` goes to staging by itself and
  to people by a command, one container at a time.

## Stack

| Area | Technologies |
| --- | --- |
| Frontend | TypeScript, React, Next.js, Vite, Tailwind CSS, Mantine |
| Backend | Node.js, NestJS, Prisma, PostgreSQL, Playwright, Claude API |
| Delivery | Docker, Nginx, GitHub Actions, Cloudflare Tunnel, Sentry |
| Repository | pnpm workspaces, Turborepo, Jest, Vitest |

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
    api -->|PDFs and shared pages| renderer
    auth -.->|delete user data, retried until confirmed| api
```

| App | What it does |
| --- | --- |
| [`web`](apps/web/README.md) | Public site in five languages and the page of a shared resume |
| [`workplace`](apps/workplace/README.md) | The app behind sign-in: editor, templates, printing, sharing |
| [`api`](apps/api/README.md) | Profiles, links to resumes, PDF import and the job queue |
| [`auth`](apps/auth/README.md) | Accounts, email codes and tokens |
| [`renderer`](apps/renderer/README.md) | Resume data in, HTML pages or a PDF out |
| [`gateway`](apps/gateway/README.md) | The only entry point, routes by path |

| Package | What it does |
| --- | --- |
| [`resume-paginator`](packages/resume-paginator/README.md) | Splits a resume into A4 pages |
| [`common-auth`](packages/common-auth/README.md) | Token verification and rate limits for the services |
| [`error-reporting`](packages/error-reporting/README.md) | Error reports without personal data |
| [`api-client`](packages/api-client/README.md) | Typed client generated from OpenAPI |
| [`ui`](packages/ui/README.md) | Shared React components |
| [`i18n`](packages/i18n/README.md) | Translations for React and the server |

## Decisions and their price

| Decision | Why | Price |
| --- | --- | --- |
| Three backend services | Signing keys and Chromium are kept apart from the rest | No shared transaction between `auth` and `api` |
| Queue in PostgreSQL, no broker | One server, little traffic, one thing less to run | Workers poll the table |
| Resume as one JSONB document | Always read and saved whole, in the JSON Resume standard | Search across resumes needs its own indexes |
| Version check on every save | Two tabs never overwrite each other silently | The user settles a conflict |

The reasoning, security and known limits are in [Architecture](docs/architecture.md).

## More

- [Run it locally](docs/development.md)
- [Make a change by hand](CONTRIBUTING.md)
- [Production and operations](deploy/README.md)
- [Roadmap](docs/roadmap.md)

The project is developed with Claude Code. The [rules it follows](AGENTS.md), the
[definition of done](CLAUDE.md) and a [hook](.claude/hooks/guard.mjs) that blocks pushes to `main`
and reading of secrets are part of the repository.

## License

Copyright © 2026 Maksim Kabanov. All rights reserved. The code is public to be read; there is no license to use, copy or
distribute it.
