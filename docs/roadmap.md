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

The first days after the post on LinkedIn (2026-12-22) belong to people: answer feedback, fix what breaks, look at
the steps of new users on the admin pages. Then, in this order:

| Item | Why here |
| ---- | -------- |
| [30. Trying it without an account](roadmap/30-trying-it-without-an-account.md) | If many visit and few sign up |
| [15. Monitoring](roadmap/15-monitoring.md) | Readable errors of the workplace, errors of `web` |
| [27. Tailoring to a vacancy](roadmap/27-tailoring-to-a-vacancy.md) | The next large feature, and what the paid plan promises |
| [36. Accounts without orders](roadmap/36-accounts-without-orders.md) | Started: accounts are a module of `api` now, but still talk to it as another service |

The steps of new users (admin pages) may change the order:

| What we see | What comes first |
| ----------- | ---------------- |
| Many visitors, few accounts | Item 30 |
| Accounts without a profile | The first minutes in the app: the empty list, the PDF import |
| Profiles without a PDF | Templates (item 3) |
| Requests for a paid plan | Items 27 and 12 |
| Nobody comes back in two weeks | Talk to those who tried, before building anything |

### Later: when people ask for it

- [3. Template presets](roadmap/03-template-presets.md)
- [12. Payments](roadmap/12-payments.md). A lawyer reviews the privacy policy and the terms before anything is sold.
- [35. Skills and facts of a person](roadmap/35-skills-and-facts-of-a-person.md): a level for each technology, a table to compare
  the people of a company, and facts tailoring can use. Its first two steps are what companies need, the third is for everyone.

### Companies: the first version

Decided on 2026-12-24: companies start right after plans. What the first version needs is built: the company, its employees
and managers, invitations, shared profiles and proposed changes, anonymous resumes, the search of people, offers to
clients, plans, and the upload of many resumes, which was the last part. It stays behind a flag
(see [Companies are built in `main`, behind a flag](#companies-are-built-in-main-behind-a-flag)). Still to decide:

- the sizes and prices of the plans; the site shows the estimates as planned ([item 6](roadmap/06-employees-and-company-accounts.md)).

How it opens (decided on 2026-12-26):

1. The first 2–3 companies come by an invitation to a plan, given for a month: it lets its holder make a company while
   everybody else sees nothing of companies (`COMPANIES_ENABLED=invited`).
2. Tailoring several resumes to one vacancy at once ([item 27](roadmap/27-tailoring-to-a-vacancy.md)): done.
3. Others ask for a plan on the site (`/business`, decided on 2026-12-26): an admin sees the requests, answers by email and
   gives a link to a plan.
4. Everybody: a company without a plan stays free, with small limits.

[Tailoring to a vacancy](roadmap/27-tailoring-to-a-vacancy.md) works for profiles of companies too. After the first
version: clearer suggestions for uploaded resumes and notifications by email (item 6), the Tasks screen (item 4)
and DOCX files ([item 10](roadmap/10-reading-a-resume-file.md)).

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
  Until then recruiters keep resumes in a company account, not in a personal one (item 6).

### Companies are built in `main`, behind a flag

No long-lived branch and no stand of their own. Companies change what individuals use too (who owns a profile, access,
limits, printing), so a second `main` would mean constant conflicts, two histories of migrations and one huge release.

- **One environment variable of `api`**, `COMPANIES_ENABLED`, is on in staging and off in
  production, and off when it is not set. `invited` opens companies only to those with a plan for one. While it is off, no account gets the capabilities of companies, `api` refuses
  their routes, and the workplace shows nothing of them.
- **Migrations reach production before the feature does,** so they only add tables and columns.
- **A flag does not hide a change of shared code,** such as who owns a profile. It goes in a PR of its own, with tests that
  nothing changed for individuals.
- The flag is removed once companies are open to everyone.

## Later ideas

Not planned yet; each needs its own decision before it gets a number.

- **Individuals:** many resume files at once, as companies have it; translating a profile
  between the languages of the app, tracking which resume went to which company,
  export to DOCX, sign-in with Google.
- **Links to resumes**, when people ask: an expiry date, a count of views without IP addresses, a note on whom a link is
  for, a password, letting search engines in, an address of one's own.
- **Companies:** reminders to update an old profile, one template with its settings for all resumes of a company.
- **Synchronization with an HR service** (BambooHR, Personio, HiBob or another), when a company asks for it: ask the first
  companies where they keep their list of employees, and start with one service. The import from CSV (item 6) serves the
  rest. To decide: how the keys to the service are kept, and what happens to the profiles and the account of somebody who
  left; they are never deleted automatically.
- **Offers to clients** (`apps/api/AGENTS.md`): an answer of the client on the page (interested, wants an interview, no), a
  notice that an offer was opened, a set of people suggested from the text of the request (item 27 and the search of people), one
  PDF instead of a ZIP, the plans of companies in the window where the limit of offers is reached.
- **Search of people** (`apps/api/AGENTS.md`): who is free and from when, which nothing stores for an employee today, so ask
  companies first how they keep it; people for a vacancy by its meaning (see [Vector database](roadmap/vector-database.md)).
- **Verified company domain:** a company proves it owns a domain (for example with a DNS record) and may then claim
  emails of that domain already used by other accounts. To decide: what happens to the personal data in such an account,
  and how its holder is warned.

---

## Open questions

- Payment provider (item 12).
- Prices and limits of the plans (item 12): the first ones are in use, to be tuned by what people do.
- Tailorings per plan (item 27): 3 in 30 days on Free is a guess until the cost is measured.
- How to read DOCX files (item 10): convert them to PDF, extract the text, or refuse them.
- Whether people may try the editor without an account (item 30).
- How overrides of a variant behave when the profile entry they refer to changes or is deleted (item 19).
