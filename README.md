# cvkeeper

A resume builder where the pages you see are the pages you print. Live at **[cvkeeper.maxkab.com](https://cvkeeper.maxkab.com)**.

[![CI](https://github.com/maksimkabanov/cvkeeper/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/maksimkabanov/cvkeeper/actions/workflows/ci.yml)

Write about your experience once and send each employer a version that shows what they are looking for:

- **Start from what you have.** A PDF or a Word file is read into a profile, or a guide leads through a new one.
- **Edit on the page itself** or in a form, then pick a template and download a PDF.
- **Tailor it to a vacancy.** AI suggests edits, each with its evidence in your resume, and you accept or reject them one by
  one. What the resume lacks becomes a question to you, not an edit.
- **Get a cover letter** for the same vacancy, checked against your resume in the same way.
- **Keep everything in one place.** All you have done and know, with a level for each skill, ready to be picked for the next resume.
  Every vacancy is kept too, with its text and the resumes made for it, so none is pasted twice.
- **Share a link** that always shows the last saved version, without your phone number unless you show it.
  It may have a readable address.

The interface and the resumes come in English, Spanish and Russian.

| Profile editor | Template, settings and live preview |
| --- | --- |
| ![Profile editor showing the page of the resume](docs/images/editor.jpg) | ![Template and settings beside the page of the resume](docs/images/look.jpg) |

## For outsourcing companies

A company that bids for a contract keeps the resumes of its team together, finds who fits the requirements, compares people in a
table of skills, tailors up to 10 resumes at once and gives them one style, without names if needed. They go to the client as
PDFs or by one link.
Employees propose changes to their resumes and levels of their skills, managers accept them.

![The page for outsourcing companies: requirements of a client and the resumes of a team prepared for them](docs/images/companies.jpg)

Companies join [by request](https://cvkeeper.maxkab.com/business). What they get, who may do what and the planned prices:
[cvkeeper for companies](docs/companies.md).

## Highlights

- **[Own page-break algorithm](packages/resume-paginator/README.md).** The preview and the PDF run the same code, so a page
  ends in the same place on the screen and on paper. A heading never stays behind without its text:

  ![The same resume twice: a heading left alone at the end of a page, and moved to the next page with its text](docs/images/page-breaks.jpg)

- **[AI that has to show its evidence](docs/api.md#language-model).** Claude reads resume files, suggests edits and writes letters,
  always in a fixed JSON format. Code drops an edit or a sentence with a number or a technology the resume lacks, and the
  person decides on the rest.
- **[Isolated PDF rendering](apps/renderer/README.md).** Chromium runs in a service of its own, without a database and
  without network access while it prints.
- **[Job queue in PostgreSQL](docs/architecture.md#decisions-and-their-price).** Workers take jobs with `SKIP LOCKED` and a
  lease, so the job of a crashed worker is done again. A failed one is tried once more, then given back with a reason.
- **[Backups](deploy/README.md#off-site-backups).** The database is dumped daily. An optional service sends encrypted copies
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
    gateway -->|/api| api[api: NestJS, accounts included]
    gateway -->|/api/render| renderer[renderer: NestJS + Chromium]
    api --> apidb[(Postgres cvkeeper_api, with the job queue)]
    api -->|resume files, vacancies and letters from the queue| claude[Claude API]
    api -->|PDFs and shared pages| renderer
```

| App | What it does |
| --- | --- |
| [`web`](apps/web/README.md) | Public site in three languages, the pages for companies, the pages of shared resumes and offers |
| [`workplace`](apps/workplace/README.md) | The app behind sign-in: editor, templates, tailoring, letters, sharing, the workspace of a company |
| [`api`](apps/api/README.md) | Accounts and sign-in, profiles, companies, links to resumes, offers, everything that asks the model, and the job queue |
| [`renderer`](apps/renderer/README.md) | Resume data in, HTML pages or a PDF out |
| [`gateway`](apps/gateway/README.md) | The only entry point, routes by path |

| Package | What it does |
| --- | --- |
| [`resume-paginator`](packages/resume-paginator/README.md) | Splits a resume into A4 pages |
| [`common-auth`](packages/common-auth/README.md) | Token verification and rate limits of the two services |
| [`error-reporting`](packages/error-reporting/README.md) | Error reports without personal data |
| [`same-person`](packages/same-person/README.md) | Whether two names are of one person, in any alphabet, and names for addresses |
| [`api-client`](packages/api-client/README.md) | Typed client generated from OpenAPI |
| [`ui`](packages/ui/README.md) | Shared React components |
| [`i18n`](packages/i18n/README.md) | Translations for React and the server |

## Decisions and their price

| Decision | Why | Price |
| --- | --- | --- |
| Two backend services, after [three](docs/architecture.md#decisions-and-their-price) | Chromium, which opens what users wrote, is kept apart from the data and the keys; accounts share transactions with the rest | A hole in `api` reaches accounts and signing keys too |
| Queue in PostgreSQL, no broker | One server, little traffic, one thing less to run | Workers poll the table |
| Resume as one JSONB document | Always read and saved whole, in the JSON Resume standard | The search of people reads a copy of its own |
| Version check on every save | Two tabs never overwrite each other silently | The user settles a conflict |
| Next.js for the site, Vite for the app | Public pages need static HTML, the editor behind a login does not | Two frontends to build |

The reasoning, security and known limits are in [Architecture](docs/architecture.md).

## More

- [cvkeeper for companies](docs/companies.md)
- [Requests to a language model](docs/language-model.md)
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
