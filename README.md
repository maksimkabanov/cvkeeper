# cvkeeper

A resume builder where the pages you see are the pages you print. Live at **[cvkeeper.maxkab.com](https://cvkeeper.maxkab.com)**.

[![CI](https://github.com/maksimkabanov/cvkeeper/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/maksimkabanov/cvkeeper/actions/workflows/ci.yml)

Write about your experience once, pick a template and download a PDF, or send a link that always shows the last saved
version. For every job, make a copy that shows what this company is looking for. An existing resume can be imported from PDF. The interface and the resumes come in three languages.

| Profile editor | Template, settings and live preview |
| --- | --- |
| ![Profile editor showing the page of the resume](docs/images/editor.jpg) | ![Template and settings beside the page of the resume](docs/images/look.jpg) |

## For companies

A company that offers its people to clients keeps their resumes together, finds who fits a project, tailors up to 10
resumes to a request at once and sends the client one link, without names if needed. Employees propose changes to their
resumes, managers accept them.

![The page for companies with an example of what a client opens](docs/images/companies.jpg)

Companies join [by request](https://cvkeeper.maxkab.com/business). What they get, who may do what and the planned prices:
[cvkeeper for companies](docs/companies.md).

## Highlights

- **[Own page-break algorithm](packages/resume-paginator/README.md).** The preview and the PDF run the same code, so a page
  ends in the same place on the screen and on paper. A heading never stays behind without its text:

  ![The same resume twice: a heading left alone at the end of a page, and moved to the next page with its text](docs/images/page-breaks.jpg)

- **[PDF import with the Claude API](apps/api/README.md).** The model answers in a fixed JSON format, and the user checks
  the result.
- **[Isolated PDF rendering](apps/renderer/README.md).** Chromium runs in a service of its own, without a database and
  without network access while it prints.
- **[Job queue in PostgreSQL](docs/architecture.md#decisions-and-their-price).** Workers take jobs with `SKIP LOCKED` and a
  lease, so the job of a crashed worker is done again. A failed one is tried once more, then given back with a reason.
- **[Backups](deploy/README.md#off-site-backups).** The databases are dumped daily. An optional service sends encrypted copies
  to S3 storage, and a script checks that they can be restored.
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
| [`web`](apps/web/README.md) | Public site in three languages, the page for companies, the pages of shared resumes and offers |
| [`workplace`](apps/workplace/README.md) | The app behind sign-in: editor, templates, printing, sharing |
| [`api`](apps/api/README.md) | Profiles, companies, links to resumes, offers, PDF import and the job queue |
| [`auth`](apps/auth/README.md) | Accounts, email codes, tokens, plans and requests for them |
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
| Next.js for the site, Vite for the app | Public pages need static HTML, the editor behind a login does not | Two frontends to build |

The reasoning, security and known limits are in [Architecture](docs/architecture.md).

## More

- [cvkeeper for companies](docs/companies.md)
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
