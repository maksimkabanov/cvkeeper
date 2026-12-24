# Roadmap

A working plan for cvkeeper: what comes next and why, the decisions already made and the questions still open. It is
updated as requirements change; every item below becomes one or more PRs of its own, each with a short plan agreed
before the work starts (see `AGENTS.md`).

Item numbers are permanent names, not the order. A finished item is removed and its number is not used again; how it works is
described in the `AGENTS.md` of its app.

This file holds the order and what applies to every item. The details of an item are in a file of its own in
[`roadmap/`](roadmap), named by its number. What concerns several items has a file too:
[Requests to a language model](roadmap/requests-to-a-language-model.md) and [Vector database](roadmap/vector-database.md).

## The plan

### Next

The first days after the post on LinkedIn (2026-12-22) belong to people: answer feedback, fix what breaks, write down
the numbers of item 20 every day. Then, in this order:

| Item | Why here |
| ---- | -------- |
| [20. Product analytics](roadmap/20-product-analytics.md) | Without it nobody knows how many visitors leave before the sign-up |
| [30. Trying it without an account](roadmap/30-trying-it-without-an-account.md) | If many visit and few sign up |
| [15. Monitoring](roadmap/15-monitoring.md) | Readable errors of the workplace, errors of `web` |
| [27. Tailoring to a vacancy](roadmap/27-tailoring-to-a-vacancy.md) | The next large feature, and what the paid plan promises |

The numbers may change the order:

| What we see | What comes first |
| ----------- | ---------------- |
| Many visitors, few accounts | Item 30 |
| Accounts without a profile | The first minutes in the app: the empty list, the PDF import |
| Profiles without a PDF | Printing and templates (items 22 and 3) |
| Requests for a paid plan | Items 27, 2 and 12 |
| Nobody comes back in two weeks | Talk to those who tried, before building anything |

### Later: when people ask for it

- [22. A print page of its own](roadmap/22-a-print-page-of-its-own.md)
- [3. Template presets](roadmap/03-template-presets.md)
- [2. Plans and limits](roadmap/02-plans-and-limits.md)
- [12. Payments](roadmap/12-payments.md), after item 2. A lawyer reviews the privacy policy and the terms before anything is sold.

### Companies: the first version

Decided on 2026-12-24: companies start as soon as plans (item 2) are in `main`. The work goes there in small PRs and stays
switched off in production until it is ready
(see [Companies are built in `main`, behind a flag](#companies-are-built-in-main-behind-a-flag)).

| Order | Item | What of it |
| ----- | ---- | ---------- |
| 1 | [6. Employees and company accounts](roadmap/06-employees-and-company-accounts.md) | The access policy first, changing nothing for individuals; then the company, employees, invitations and managers |
| 2 | [21. Anonymized company resumes](roadmap/21-anonymized-company-resumes.md) | All: one style, logo, nothing that names the person |
| 3 | [7. Employee revisions](roadmap/07-employee-revisions.md) | All: a client never gets a change nobody approved |
| 4 | [4. File storage](roadmap/04-job-queue-file-storage-and-tasks-screen.md) | Only the limit of space |
| 5 | [33. Offers to clients](roadmap/33-offers-to-clients.md) | A page with several resumes, opened or downloaded together |
| 6 | [34. Search by skills](roadmap/34-search-by-skills.md) | People for a project |
| 7 | [11. Batch upload](roadmap/11-batch-upload.md) | The first resumes of a company; PDF and JSON |

[Tailoring to a vacancy](roadmap/27-tailoring-to-a-vacancy.md) works for profiles of companies from item 6 on. After the first
version: the Tasks screen (item 4), [5. Printing through the queue](roadmap/05-printing-through-the-queue.md) in batches, and
DOCX files ([item 10](roadmap/10-reading-a-resume-file.md)).

### On request

- [1. Nonce-based CSP in the renderer](roadmap/01-nonce-based-csp-in-the-renderer.md)
- [8. Custom templates](roadmap/08-custom-templates.md), after items 1 and 3
- [9. Font manager](roadmap/09-font-manager.md), after items 4 and 8
- [19. Resume variants](roadmap/19-resume-variants.md), postponed

Ideas without a number are under [Later ideas](#later-ideas).

## Constraints that shape the plan

- **Production is a Contabo Cloud VPS** (Ubuntu 24.04, x86: 4 vCPU, 8 GB of RAM, 2 GB of swap, 100 GB of disk), no
  GPU. The stack already holds Postgres, Chromium and five Node services, so there is no room for a local language
  model, and printing stays at 2 concurrent Chromium pages.
- **Postgres is the only stateful service.** No Redis or message broker: queues, counters and rate limits live in
  tables.
- **Deploys are rolling** (`deploy/deployer.sh`): for a few seconds two `api` containers run side by side. Background
  workers must be safe to run twice, and migrations must stay backward compatible.
- **`renderer` stays stateless and offline when printing.** It gets everything it needs from the request (or from
  `api` by content hash) and the printed page never reaches the network.
- **The gateway body limit is 1 MB.** Endpoints that take files get their own, larger limit.

## One app for every audience

Individuals, companies and, perhaps later, recruiters share one `workplace` and one `api`, split into modules inside:
the editor, templates, printing and sign-in are the same for all of them, and the server has no memory for more
services. The frontend is ready for it (`apps/workplace/AGENTS.md`, Audiences).

- **An individual has no organization.** Their data belongs to the user. A company is an `Organization`, and a user is
  either an individual or belongs to exactly one (item 6), never both.
- The items say **account** for whoever owns the data and is limited: the company for its users, else the
  user. In their tables `ownerId` stands for that id; how it is stored (one column or two) is decided with item 6.
- Features are switched by capabilities the server returns for an account (`employees`, `batchPrint`, ...), not by
  checks of `organizationId` across the code. `api` enforces them: hiding or lazy loading a page protects nothing.
- A new audience gets NestJS modules in `api`, not a service of its own.
- A separate app makes sense when a part gets a public portal, a team with its own releases or a very different
  interface. Recruiting (candidates, pipeline, consent to data processing) is the likeliest; nothing is planned for it.

### Companies are built in `main`, behind a flag

No long-lived branch and no stand of their own. Companies change what individuals use too (who owns a profile, access,
limits, printing), so a second `main` would mean constant conflicts, two histories of migrations and one huge release.

- **One environment variable of `api`** (for example `COMPANIES_ENABLED`) is on in staging and off in
  production, and off when it is not set. While it is off, no account gets the capabilities of companies, `api` refuses
  their routes, and the workplace shows nothing of them.
- **Migrations reach production before the feature does,** so they only add tables and columns.
- **A flag does not hide a change of shared code,** such as who owns a profile. It goes in a PR of its own, with tests that
  nothing changed for individuals.
- **To decide:** how to open it to the first 2–3 companies before everyone else.
- The flag is removed once companies are open to everyone.

## Later ideas

Not planned yet; each needs its own decision before it gets a number.

- **Individuals:** translating a profile
  between the languages of the app, tracking which resume went to which company,
  export to DOCX, sign-in with Google.
- **Links to resumes**, when people ask: an expiry date, a count of views without IP addresses, a note on whom a link is
  for, a password, letting search engines in, an address of one's own.
- **Companies:** reminders to update an old profile.
- **Verified company domain:** a company proves it owns a domain (for example with a DNS record) and may then claim
  emails of that domain already used by other accounts. To decide: what happens to the personal data in such an account,
  and how its holder is warned.

---

## Open questions

- Payment provider (item 12).
- Final plan limits (item 2): the table there is a starting point.
- Tailorings per plan (item 27): 3 in 30 days on Free is a guess until the cost is measured.
- How to read DOCX files (item 10): convert them to PDF, extract the text, or refuse them.
- Whether people may try the editor without an account (item 30).
- How overrides of a variant behave when the profile entry they refer to changes or is deleted (item 19).
