# Roadmap

A working plan for the next features of cvkeeper: what each one does, the decisions already made and the questions
still open. It is updated as requirements change; every item below becomes one or more PRs of its own, each with a short
plan agreed before the work starts (see `AGENTS.md`).

## Constraints that shape the plan

- **Production is a MacBook Air M2 with 8 GB of RAM** (passive cooling, 1 TB disk) running Docker Desktop. Containers
  get no GPU (Metal). The stack already holds Postgres, Chromium and five Node services, so there is no room for a local
  language model, and printing stays at 2 concurrent Chromium pages.
- **Postgres is the only stateful service.** No Redis or message broker: queues, counters and rate limits live in
  tables.
- **Deploys are rolling** (`deploy/deployer.sh`): for a few seconds two `api` containers run side by side. Background
  workers must be safe to run twice, and migrations must stay backward compatible.
- **`renderer` stays stateless and offline when printing.** It gets everything it needs from the request (or from
  `api` by content hash) and the printed page never reaches the network.
- **The gateway body limit is 1 MB.** Endpoints that take files get their own, larger limit.

## Order of work

Item numbers are permanent names, not the order: the stages below give the order. Individuals come first; the company
module starts once people use the product and 2–3 outsourcing companies have confirmed what they need.

| Stage | Item | Depends on |
| ----- | ---- | ---------- |
| **0. Ready for people** | [15. Off-site backups and monitoring](#15-off-site-backups-and-monitoring), the rest | — |
| | [18. Frontend modules and lazy loading](#18-frontend-modules-and-lazy-loading) | — |
| | [24. Profile cap](#24-profile-cap) | — |
| | [25. Feedback and account settings](#25-feedback-and-account-settings) | — |
| | [20. Product analytics](#20-product-analytics) | 14 |
| | [10. Reading a resume file](#10-reading-a-resume-file), first step: one PDF | 14 |
| **1. First people** | Invite 10–20 people and choose what comes next by what they do; talk to 2–3 outsourcing companies meanwhile | stage 0 |
| **2. When people ask for it** | [22. Printing straight from profile data](#22-printing-straight-from-profile-data), second step | — |
| | [3. Template presets and font choice](#3-template-presets) | — |
| | [2. Plans and limits](#2-plans-and-limits) | — |
| | [12. Payments](#12-payments) | 2 |
| **3. Companies: the base** | [6. Employees, company accounts, visibility, access policy, notifications](#6-employees-and-company-accounts) | 2, 18 |
| | [4. Job queue, file storage, Tasks screen](#4-job-queue-file-storage-and-tasks-screen) | 2, 6 |
| | [5. Printing through the queue (single, batch, ZIP)](#5-printing-through-the-queue) | 4, 6 |
| | [21. Anonymized company resumes](#21-anonymized-company-resumes) | 6 |
| **4. Companies: growth** | [11. Batch upload](#11-batch-upload) | 4, 6, 10 |
| | [7. Employee edits as revisions](#7-employee-revisions) | 6 |
| **5. On request** | [1. Nonce-based CSP in the renderer](#1-nonce-based-csp-in-the-renderer) | — |
| | [8. Custom Handlebars templates](#8-custom-templates) | 1, 3 |
| | [9. Font manager for companies](#9-font-manager) | 4, 8 |
| | [19. Resume variants](#19-resume-variants), postponed | 22 |
| **Done** | [14. Account deletion and legal pages](#14-account-deletion-and-legal-pages) | — |
| | [13. Find and replace across profiles](#13-find-and-replace-across-profiles) | — |
| | [16. Print limit per user](#16-print-limit-per-user) | — |
| | [17. Landing page that matches the product](#17-landing-page-that-matches-the-product) | — |
| | [23. Save conflicts](#23-save-conflicts) | — |

Ideas without a place in the order yet are under [Later ideas](#later-ideas).

## One app for every audience

Individuals, companies and, perhaps later, recruiters share one `workplace` and one `api`, split into modules inside:
the editor, templates, printing and sign-in are the same for all of them, and the server has no memory for more
services. Item 18 prepares the frontend for it.

- Features are switched by capabilities the server returns for an organization (`employees`, `batchPrint`, ...), not by
  checks of `type === COMPANY` across the code. `api` enforces them: hiding or lazy loading a page protects nothing.
- A new audience gets NestJS modules in `api`, not a service of its own.
- A separate app makes sense when a part gets a public portal, a team with its own releases or a very different
  interface. Recruiting (candidates, pipeline, consent to data processing) is the likeliest; nothing is planned for it.

---

## 1. Nonce-based CSP in the renderer

The preview document's CSP allows `script-src 'unsafe-inline'` because the paginator script is inlined. That is fine
for built-in templates but not once users write templates (item 8): a `<script>` in a template would run.

Needed only before item 8, so it waits for it.

- Generate a nonce per document; the paginator script gets it, the CSP becomes `script-src 'nonce-...'`.
- Tests: a document whose template holds an inline script or an `on*` handler does not run it (preview and print).

## 2. Plans and limits

Limits are enforced from the first feature that needs them; payments come later (item 12). Until then a plan is
assigned by hand. Work that lands before this item (file reading, presets) uses fixed limits, the same for everyone;
the file reading counter is the first metric of `UsageCounter`.

```
Plan:         code, audience (PERSONAL | COMPANY), limits Json
Subscription: orgId, planCode, status, periodStart, periodEnd
UsageCounter: orgId, metric, periodStart, value
```

- One service, `Entitlements.assert(orgId, metric, amount)`, used by every feature. A refusal is a structured error
  (`LIMIT_REACHED`, `metric`, `limit`) that the workplace turns into an upgrade prompt.
- **Stock limits** (profiles, presets, custom templates, fonts, employees, members, storage) are counted from the
  tables. **Flow limits** (prints, parses per month) use `UsageCounter`, incremented in the same transaction that
  creates the job and given back when the job fails.
- Hourly and daily caps on parsing stay as abuse protection on top of the monthly quota.

Starting limits (accepted as a first draft, to be tuned):

| Limit                         | Free   | Pro (personal) | Team        | Business     |
| ----------------------------- | ------ | -------------- | ----------- | ------------ |
| Profiles                      | 10     | 30             | 200         | 2000         |
| Presets / custom templates    | 2 / 0  | 10 / 3         | 20 / 10     | 50 / 30      |
| Custom font families          | —      | —              | 5           | 20           |
| Employees / members           | —      | —              | 50 / 5      | 500 / 25     |
| Prints per month              | 20     | 300            | 2000        | 20000        |
| Print batch size              | 1      | 20             | 50          | 100          |
| Parses per month              | 3      | 50             | 300         | 3000         |
| Storage                       | 100 MB | 1 GB           | 5 GB        | 20 GB        |

## 3. Template presets

A preset is a built-in template with saved settings. It references the built-in template (improvements to the
template reach it) and keeps its own settings.

```
UserTemplate: id, orgId, name, kind (PRESET | CUSTOM), baseTemplateId,
              settings Json          -- PRESET only
              hbs, css, fonts Json   -- CUSTOM only (item 8)
              viewModelVersion, createdById, createdAt, updatedAt
Resume:       + userTemplateId?      -- templateId stays for built-in templates
```

- Not urgent for individuals: the browser already remembers the last template and its settings.
- The font becomes a setting: any family of the `@fontsource` catalog, and for companies their own fonts (item 9).
- The renderer gets `{ templateId: base, settings }` as today, so presets need no renderer change beyond the font
  setting.

## 4. Job queue, file storage and Tasks screen

### Queue

A generic job table in the `api` database serves printing (item 5) and parsing (items 10–11).

```
Job:           id, orgId, createdById, type (PRINT | PARSE), status (QUEUED | RUNNING | DONE | FAILED | CANCELED),
               batchId?, payload Json, resultFileId?, error, attempts, lockedUntil,
               createdAt, startedAt, finishedAt
Batch:         id, orgId, type, status, total, done, failed, createdAt
OrgQueueState: orgId, type, lastServedAt
```

- **Fair share across organizations:** the next job comes from the organization served longest ago
  (`OrgQueueState.lastServedAt`), oldest job first within it, and an organization has at most one running job of a
  type at a time. A company with 100 queued prints does not delay one person's single print.
- Jobs are claimed with `SELECT ... FOR UPDATE SKIP LOCKED` and a lease (`lockedUntil`), so two `api` containers during
  a deploy share the work and a job left by a crashed worker is picked up again. Retries are capped (2).
- The worker runs inside `api` (or as a second process of its image) with the concurrency of the target: 2 for
  printing, 1 for parsing.

### File storage

Holds only print results (PDF, ZIP), uploaded files waiting to be parsed, and company fonts (item 9).

```
StoredFile: id, orgId, kind (PRINT_PDF | PRINT_ZIP | UPLOAD_PENDING | FONT), name, mime, size, sha256,
            storageKey, batchId?, createdById, createdAt, expiresAt?
```

- A `FileStorage` interface (`put`, `get`, `delete`) with a local-disk driver on a `files_data` volume shared by the old
  and new `api` containers; an S3-compatible driver can replace it later.
- Downloads go through `api` with an access check and are streamed; there are no direct links to the disk.
- Expiry: print results after 7 days; pending uploads are deleted right after parsing (success or failure) or after
  48 h if never parsed. A cleanup job removes expired files.
- Only fonts are backed up; results and pending uploads can be recreated.
- Storage counts against the plan's quota (item 2).

### Tasks screen

- One page in the workplace for print and upload batches: type, status, progress `done/total`, per-item errors, time,
  and a cancel button (queued jobs are dropped, a running one finishes).
- Batch statuses: `QUEUED → RUNNING → NEEDS_REVIEW (company uploads only) → DONE | PARTIAL | FAILED`.
- Progress by polling (every 2–3 s while a batch is active); SSE only if polling becomes a load problem.
- A counter of active tasks in the header.
- File manager: the organization's result files with download and delete, and storage used against the quota.

## 5. Printing through the queue

Every print, single or batch, goes through the queue. A print does not need a saved resume: the user picks a template
and the profiles to print.

```
POST /api/orgs/:orgId/print-batches
{ template: { builtin: id, settings } | { userTemplateId },
  profileIds: [...]            -- or resumeIds: [...], each with its own template
  language }
```

- It starts with built-in templates; `userTemplateId` comes with presets (item 3), which this item does not wait for.
- `api` builds the render request from the stored profile and template, so clients no longer send arbitrary content
  to the renderer. A job stores references (profile id, template id and version), not the data; the profile is read
  when the job runs.
- The renderer gets an internal print endpoint; the public `/api/render/pdf` is removed from the gateway once the
  workplace uses the queue.
- A single print waits for its job (long poll up to ~25 s), so it feels as it does today. A batch shows on the Tasks
  screen and ends as a ZIP of PDFs in the file manager.
- Limits: batch size and prints per month by plan (item 2); at most 200 queued jobs per organization.
- Only profiles the user may see can be printed (item 6).

## 6. Employees and company accounts

Applies to company organizations. An **employee** is a person the company keeps profiles of; they may have no account.
A **member** (`Membership`) is an employee whom the company has allowed to work in its workspace: to edit and print the
resumes of other employees. The owner is a member too.

**Personal and company data never mix.** Companies usually give an employee a work email, so an employee signs in with
an account of their own for that company. A personal account is never invited, linked or converted.

```
Employee:    id, orgId, fullName, email?, userId?, createdById, createdAt
ProfileData: + employeeId?
             + visibility (INTERNAL | SHARED_WITH_EMPLOYEE)     -- INTERNAL by default
             + employeeAccess (READ | EDIT)                     -- for a shared profile
Notification: id, userId, orgId?, type, payload Json, readAt?
auth User:   + companyOrgId?                                    -- set: the account belongs to that company
             + deactivatedAt?
```

- **A company account belongs to exactly one company.** It has no personal organization (today `GET /api/orgs` creates
  one for every user) and cannot leave the company or be turned into a personal account. Someone who also wants a
  personal account signs up with another email.
- **The owner has a company account too.** Signing up a company creates the company and its owner's account together; a
  personal account cannot create a company or work in one. So nobody chooses an organization at sign-in: the account
  decides it.
- **Working on other people's resumes is a permission,** not another kind of account. The company gives it to some of its
  employees and can take it back; the employee's account and own profiles stay as they are.
- **Recruiters (HR) are not part of this.** They are a separate audience with a process of their own, not tied to an
  outsourcing company, and may use personal accounts (see [One app for every audience](#one-app-for-every-audience)).
- **An invitation is a one-time link** sent to the employee's email. It does one of two things:
  - creates a new account for that email, with a password the employee chooses;
  - reactivates the deactivated account this same company already has for that email.
- **Warning before accepting.** The page names the company and the email and says that the account will belong to the
  company, that the company can delete it with everything in it, and that the employee should check that this is not
  their personal email. They confirm it explicitly; nothing is created before that.
- **The email is already taken** (by a personal account or by another company): the invitation is refused, and the
  company sees that the email is in use, not by whom. It can use another email or ask the employee to delete that
  account themselves (item 14). Both the sending and the accepting of an invitation check this. Verifying a company's
  domain could solve it later (see [Later ideas](#later-ideas)); it is too complex for now.
- **When an employee leaves,** the company either:
  - **deactivates** the account: sessions are revoked and sign-in is refused, the profiles stay, and a new invitation
    from the company brings the account back;
  - **deletes** it: the account and the employee's profiles are removed for good and the email is free again. The
    employee was warned of this when they joined.
- **Only the company deletes a company account:** "Delete account" (item 14) is not offered to the employee, who is told
  to ask the company. Deleting the company deletes its company accounts. The privacy policy and terms describe these
  accounts before the first invitation is sent.
- **What the employee sees:** the profiles the company shared with them; read-only, or editable with `EDIT` access
  (item 7). Without the permission above they see nothing else of the company.
- **One access policy** (`canSee` / `canEdit` for a profile and a membership) used by profiles, resumes, printing,
  tasks and files, instead of checks in each controller. Today every member sees all organization data; this changes
  it and lands before company batch uploads.
- **Notifications** start in-app (bell with a list). Email comes later: mail is in `auth` today and would move to a
  shared module.

- **Names in a company's list:** the employee's name leads, then the project, the job title and the profile's title. The
  rule is in the workplace already (`profileHeading`); company pages pass it `COMPANY`. The title is required today:
  fill it in by default there, as companies will hardly use it.

## 7. Employee revisions

The company always has its own version of a profile, and that is what it prints. Changes from the employee arrive as
proposals.

```
ProfileRevision: id, profileDataId, authorUserId, baseUpdatedAt, content Json,
                 status (PENDING | ACCEPTED | REJECTED), decidedById?, decidedAt?
```

- Finding that the company's version has changed builds on the check of item 23.
- With `EDIT` access the employee edits their working copy; saving creates a revision and notifies the company.
- A profile from the employee's personal account is never linked. They can export it there as JSON and import it into
  the company account themselves.
- **Review screen:** a diff by JSON Resume section, matching array items by meaning (company and start date), not by
  position. The company **accepts all or keeps its version**; there is no partial accept: if the company wants part of
  it, it talks to the employee directly. If the company's version changed after the revision's base, the diff shows all
  three (base, company, employee).

## 8. Custom templates

A copy of a built-in template's `template.hbs`, `style.css` and fonts that the user edits. It has no settings panel
(the resume language still applies: it sets the labels); it is only validated.

- **Editor:** CodeMirror with HBS and CSS tabs beside a live preview on the sample resume or a chosen profile; errors
  with line and column.
- **Validation** (a renderer endpoint), on save and as the user types:
  1. `Handlebars.parse` syntax errors.
  2. AST walk: no `{{{ }}}` or `{{& }}` (unescaped output would let resume data, e.g. from a parsed file, inject
     script into a colleague's preview), no unknown helpers or partials; prototype access stays off (test it).
  3. HTML check: no `<script>`, `on*` attributes, `<iframe>`, `<object>`, `<embed>`, `<link>`, `<meta>`, `<base>`,
     `<form>`, `javascript:` URLs; in CSS no `@import` and no external `url()`.
  4. A trial render of the sample resume: runtime errors and a cap on output size.
  5. Warnings that do not block saving: the root lacks `class="cv ..."`, no `data-pg-*` attributes (page breaks),
     tag separators hidden (ATS parsing).
  6. Limits: `hbs` and `css` up to 100 KB each; template count by plan.
- **Rendering:** `api` sends the template source with the render request (about 15 KB); the renderer keeps an LRU
  cache of compiled templates by SHA-256.
- **The view model becomes a public contract.** A template stores the `viewModelVersion` it was written for. Fields
  may be added freely; renaming or removing one needs a new version with an adapter for older templates. A custom
  template is a snapshot: later changes to its base template do not reach it.

## 9. Font manager

Companies upload their own fonts and use them in presets and custom templates.

- woff2, woff, ttf or otf, up to 2 MB a file; a family is a set of variants (400, 400-italic, 700, ...).
- On upload the font is parsed (`fontkit`) and broken files are refused; Chromium also runs web fonts through its
  sanitizer (OTS). The uploader confirms they hold a license for the font.
- Fonts are user data: their storage is backed up.
- **Reaching the renderer:** `api` sends font references `{ family, variant, sha256 }` with the render request. The
  renderer fetches missing files from an internal `api` endpoint and caches them on disk by hash. The preview loads
  them from `/api/render/fonts/u/:sha256`; printing answers them in-process like built-in fonts, so the printed page
  stays offline.

## 10. Reading a resume file

Turns an uploaded resume (PDF or DOCX) into JSON Resume for a new profile. It is built in two steps:

1. **One PDF, without the queue (stage 0).** An ordinary request to `api`: the file stays in memory and is never stored,
   one file is read at a time, and the result opens in the editor as a draft. A fixed monthly limit per organization and
   the hourly and daily caps apply from the start. The gateway's read timeout for this route must cover the model's
   answer. The privacy policy names the model provider before this step is released.
2. **Through the queue (with item 11).** Reading becomes a `PARSE` job, which batch uploads need. DOCX comes here at
   the earliest: how to turn it into something the model reads is still open.

The rules below hold for both steps unless they name the queue or stored files.

- **External model, not local:** the server has no memory to spare for one (see constraints). Claude Haiku 5.5 reads a
  PDF directly and answers in a fixed JSON schema (structured outputs); at roughly 3–6k input and 2–3k output tokens a
  resume costs about $0.002. The privacy policy must name the provider as a processor of uploaded resumes.
- A `ResumeExtractor` interface keeps the provider replaceable (for example by a local OpenAI-compatible server on
  other hardware).
- Step 2: a `PARSE` job in the queue with global concurrency 1. In both steps the result is checked with
  the api's JSON Resume validation.
- A single upload becomes a draft profile the user reviews in the editor before saving.
- **Upload limits** (defaults; per plan in item 2): a file is PDF or DOCX (checked by content, not extension), up to
  5 MB and 10 pages; one upload holds up to 20 files and 50 MB; pending files of an organization up to 200 MB. Files
  over a limit are refused at upload with a reason each. The upload endpoint gets its own body limit at the gateway;
  the global 1 MB stays.
- Step 2: the stored file is deleted right after parsing, whatever the result.
- Limits: parses per month by plan, plus hourly and daily caps per user.

## 11. Batch upload

Many files in one upload become one batch of `PARSE` jobs. What happens next depends on the organization:

- **Personal organization:** each parsed file becomes a new profile marked "imported, please review"; the batch ends
  `DONE` (or `PARTIAL`).
- **Company:** the batch goes to `NEEDS_REVIEW` and a matching screen opens:
  - suggestions: exact email match with `Employee.email` first, then a similar name (normalized, ru↔en
    transliteration);
  - per row: attach to employee X, create a new employee, or skip; if the employee already has a profile, add a new
    one or replace it;
  - visibility is chosen on confirm (`INTERNAL` by default);
  - profiles are created only on confirm, so parse errors leave nothing behind.
- Importing JSON Resume files needs no model and can ship earlier, without parse limits.

## 12. Payments

Open (international) market through a payment aggregator; the provider is not chosen yet. A merchant of record
(which also handles sales tax/VAT) fits a small team best. The plan model of item 2 should not depend on the
provider: the provider's webhooks only change `Subscription`.

## 13. Find and replace across profiles

**Done** (#52–#55).

Replace a word or phrase everywhere at once, for example `Microfrontends` with `Micro-Frontends`, instead of opening
every profile by hand.

- A resume has no text of its own: it shows a profile (`ProfileData.content`). So the replacement runs over the
  profiles of the organization, and every resume that shows them changes with them.
- It starts from the list of profiles and searches all of them. The page of saved resumes, out of the menu since item 22,
  can still narrow it to selected resumes. Two resumes may show the same profile, so the page names the resumes that were
  not selected but change too.
- The user enters the text to find and its replacement and sees every match first: the profile, the field, before and
  after. They can leave out single matches, and nothing is saved until they confirm.
- A place that already reads as the replacement is left alone: `React` to `React.js` does not make `React.js.js`.
- Only text is changed: names, summaries, highlights, keywords and the like. Links, emails, dates, the photo and the
  ids that connect projects to work entries stay as they are.
- The result passes the same validation as a normal save (length limits included). Either all chosen profiles are saved
  or none.
- A profile edited between the preview and the confirmation is not overwritten silently.
- Once item 6 lands, only profiles the user may edit are searched.

## 14. Account deletion and legal pages

The product stores personal data, so this comes before inviting people.

- **Delete account** in the workplace, confirmed with the password: removes the user and their tokens and codes in
  `auth`, and the personal organization with its profiles and resumes in `api`. The two databases share no transaction,
  so the deletion must be safe to repeat after a failure halfway, and a still valid access token must not create the
  personal organization again.
  **Done:** `auth` deletes the user and then has `api` delete the data, repeating until it confirms.
- Backups keep deleted data until they expire (up to 6 months today); the privacy policy says so.
- Privacy policy and terms on `web` in every site language, linked from the footer and the sign-up form. The policy
  names the processors: mail, hosting and, from item 10, the model provider.
  **Done:** `/privacy` and `/terms`; a lawyer has not reviewed the texts yet.

## 15. Off-site backups and monitoring

- The daily dumps lie in `deploy/backups/`, on the same disk as the database. Copy them, encrypted, to storage outside
  the server, and try a restore from that copy.
  **Built:** the `offsite` service copies them to Cloudflare R2 (EU) and reports to Healthchecks.io, which sends an email
  when a backup fails; `deploy/restore-check.sh` tries the restore. Done once both accounts are set up and that script
  has passed on the server (`deploy/README.md`, Off-site backups).
- Decided for the rest: UptimeRobot for the uptime check, Sentry (EU region) for errors.
- Report errors of the services and the workplace, without resume content in the reports.
  **Services built:** `api`, `auth` and `renderer` report to Sentry once `SENTRY_DSN` is set (`deploy/README.md`, Error
  reports). The workplace is next.
- An uptime check from outside the server that alerts when the site is down, and an alert when a backup fails.

## 16. Print limit per user

**Done.** The renderer prints 2 resumes at once and lets 16 wait, for all users together, so one account could take
every place.

- A user has one running print and up to 3 waiting, and others are served before their next one. A user gets at most 30
  PDFs an hour. Over a limit the answer is 429 and the workplace says when to try again.
- The counters are in the renderer's memory: it is stateless and has one instance. Item 5 replaces them with the queue's
  fair share, and the plans of item 2 the hourly number.

## 17. Landing page that matches the product

Done: the home, templates, about and FAQ pages describe only what works, with pictures printed by the real templates, a
"Create a resume" button that opens sign-up, `sitemap.xml`, `robots.txt`, Open Graph tags and `hreflang` links.

Items that change what the site may promise update it in the same PR (see `apps/web/AGENTS.md`): reading a PDF (10),
resume variants (19), template presets and fonts (3), plans and limits (2).

## 18. Frontend modules and lazy loading

The workplace loads all pages at once: about 1 MB of JavaScript (314 KB gzipped). Only the JSON editor is loaded lazily.

- Pages load through `React.lazy`.
- Code of one audience lives in its own folder (`features/company`, later perhaps `features/recruiting`); shared
  features stay outside. Audience folders do not import each other, enforced by an ESLint rule.
- A tab left open over a deploy asks for chunks the new image no longer has: handle `vite:preloadError` with one reload,
  without losing unsaved edits.
- The organization moves into the URL (`/workplace/o/:orgId/...`) instead of the personal organization every page
  assumes today. Old links redirect to the personal one.

## 19. Resume variants

**Postponed.** It builds on saved resumes, which item 22 took out of the menu: until then a copy of the profile serves
another role. Item 21 does not wait for it.

To aim a resume at another role, a user copies the profile today, and a new phone number has to be changed in every
copy. Instead a resume keeps its differences from the profile it shows.

- A resume may hide sections and entries and have its own label and summary. Everything else comes from the profile, so
  a change there reaches every variant.
- Entries are referred to by a stable id, not by position. Today not every entry has one.
- The preview, the PDF and the JSON export apply the differences in the same way.
- The resume editor shows what differs from the profile and can reset it.

## 20. Product analytics

Shows where people stop. It comes before the first people are invited: what they did earlier cannot be recovered.

- Five events are enough to start: sign-up, first profile, PDF import (once item 10 lands), first print, return after a
  week.
- Events only, never resume content; preferably without cookies, so no consent banner is needed.
- The tool must not need another heavy service on the server.

## 21. Anonymized company resumes

Outsourcing companies send clients resumes that do not reveal the person.

- An option of printing for company organizations only, so it needs no resume variants (item 19): initials or a code
  instead of the name, no photo, contacts or links, and client names replaced with a description ("a large bank").
- Names inside free text (summaries, highlights) cannot be found reliably: the user checks the preview before printing.
- The file name and the PDF metadata are anonymized too.
- The company's logo and contacts on the page.

## 22. Printing straight from profile data

A separate resume tool is more than individuals need now: a template is applied to the profile data and printed.

- **First step, done:** "Print" in the list of profiles and in the profile editor opens the templates, their settings, a
  live preview and the PDF. Nothing is saved on the server; the browser remembers the last template and settings.
- Saved resumes (pages, API and table) stay but are out of the menu, so nothing is lost and they can come back.
- **Second step:** an entry to printing of its own: choose whose profile to print in a select, then the template, then the
  PDF.

## 23. Save conflicts

**Done.** A profile open in two tabs or on two devices was saved by whoever came last, and the earlier changes were lost
without a word.

- A save names the version it started from (`updatedAt`). If the stored profile is newer, `api` answers 409 and changes
  nothing. The check and the write are one statement, so two saves at once cannot both pass.
- The editor keeps the unsaved text and lets the user load the stored version or overwrite it knowingly.
- The version is optional in the `PATCH`, so tabs opened before the release can still save; until they are reloaded
  they overwrite as before. Renaming from the list sends only the title and the project, no version.
- Saved resumes are out of the menu (item 22) and can follow later.

## 24. Profile cap

One account can create any number of profiles today.

- **10 profiles** per personal organization without a paid plan. It is a fixed number until plans (item 2) replace it.
- Creating, duplicating and importing all check it; the workplace says why a profile was not created.
- Profiles that already exist over the cap stay and can be edited.

## 25. Feedback and account settings

- **Feedback:** the contact email is only on the site. The workplace gets a visible way to write to us; a `mailto:` link
  is enough to start. It never attaches resume data by itself.
- **Password change** on the account page, confirmed with the current password; other sessions are signed out. Today the
  only way is "Forgot password".
- **The interface language** moves from the menu to the same page.

## Later ideas

Not planned yet; each needs its own decision before it gets a number.

- **Individuals:** tailoring to a vacancy (missing keywords and suggested edits from its text), translating a profile
  between ru, en and es, a public link to a resume that can be revoked, tracking which resume went to which company,
  export to DOCX, sign-in with Google.
- **Companies:** search for people by skills and years of experience, reminders to update an old profile.
- **Verified company domain:** a company proves it owns a domain (for example with a DNS record) and may then claim
  emails of that domain already used by other accounts. To decide: what happens to the personal data in such an account,
  and how its holder is warned.

---

## Open questions

- Payment provider (item 12).
- Final plan limits (item 2): the table above is a starting point.
- How to read DOCX files (item 10): convert them to PDF, extract the text, or refuse them.
- Which analytics tool to use (item 20).
- How overrides of a variant behave when the profile entry they refer to changes or is deleted (item 19).
