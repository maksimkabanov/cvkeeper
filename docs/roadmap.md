# Roadmap

A working plan for the next features of cvkeeper: what each one does, the decisions already made and the questions
still open. It is updated as requirements change; every item below becomes one or more PRs of its own, each with a short
plan agreed before the work starts (see `AGENTS.md`).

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

## Order of work

Item numbers are permanent names, not the order: the stages below give the order. A finished item is removed and its
number is not used again; how it works is described in the `AGENTS.md` of its app. Individuals come first; the company
module starts once people use the product and 2–3 outsourcing companies have confirmed what they need.

| Stage | Item | Depends on |
| ----- | ---- | ---------- |
| **0. Ready for people** | [29. Staging and releases by command](#29-staging-and-releases-by-command) | — |
| | [15. Off-site backups and monitoring](#15-off-site-backups-and-monitoring), the rest | — |
| | [26. Launch checklist](#26-launch-checklist) | — |
| | [20. Product analytics](#20-product-analytics) | — |
| | [18. Frontend modules and lazy loading](#18-frontend-modules-and-lazy-loading) | — |
| | [28. Editing on the page](#28-editing-on-the-page), the rest, if people use it | — |
| | [27. Tailoring to a vacancy](#27-tailoring-to-a-vacancy), the next feature; inviting people does not wait for it | — |
| **1. First people** | Invite 10–20 people and choose what comes next by what they do; talk to 2–3 outsourcing companies meanwhile | stage 0 |
| **2. When people ask for it** | [22. A print page of its own](#22-a-print-page-of-its-own) | — |
| | [3. Template presets and font choice](#3-template-presets) | — |
| | [2. Plans and limits](#2-plans-and-limits) | — |
| | [12. Payments](#12-payments) | 2 |
| **3. Companies: the base** | [6. Employees, company accounts, visibility, access policy, notifications](#6-employees-and-company-accounts) | 2, 18 |
| | [4. Job queue, file storage, Tasks screen](#4-job-queue-file-storage-and-tasks-screen) | 2, 6 |
| | [5. Printing through the queue (single, batch, ZIP)](#5-printing-through-the-queue) | 4, 6 |
| | [21. Anonymized company resumes](#21-anonymized-company-resumes) | 6 |
| **4. Companies: growth** | [11. Batch upload](#11-batch-upload), with the rest of [10. Reading a resume file](#10-reading-a-resume-file) | 4, 6 |
| | [7. Employee edits as revisions](#7-employee-revisions) | 6 |
| **5. On request** | [1. Nonce-based CSP in the renderer](#1-nonce-based-csp-in-the-renderer) | — |
| | [8. Custom Handlebars templates](#8-custom-templates) | 1, 3 |
| | [9. Font manager for companies](#9-font-manager) | 4, 8 |
| | [19. Resume variants](#19-resume-variants), postponed | — |

Ideas without a place in the order yet are under [Later ideas](#later-ideas).

## One app for every audience

Individuals, companies and, perhaps later, recruiters share one `workplace` and one `api`, split into modules inside:
the editor, templates, printing and sign-in are the same for all of them, and the server has no memory for more
services. Item 18 prepares the frontend for it.

- **An individual has no organization.** Their data belongs to the user. A company is an `Organization`, and a user is
  either an individual or belongs to exactly one (item 6), never both.
- The items below say **account** for whoever owns the data and is limited: the company for its users, else the
  user. In their tables `ownerId` stands for that id; how it is stored (one column or two) is decided with item 6.
- Features are switched by capabilities the server returns for an account (`employees`, `batchPrint`, ...), not by
  checks of `organizationId` across the code. `api` enforces them: hiding or lazy loading a page protects nothing.
- A new audience gets NestJS modules in `api`, not a service of its own.
- A separate app makes sense when a part gets a public portal, a team with its own releases or a very different
  interface. Recruiting (candidates, pipeline, consent to data processing) is the likeliest; nothing is planned for it.

## Requests to a language model

Rules for every feature that asks a model: reading a file (item 10), tailoring (item 27) and later ones.

- **The answer is always JSON in a format of ours**, enforced by the API with a JSON schema (structured outputs), never
  only asked for in the prompt. Saying "answer in JSON Resume" guarantees nothing, and the model does not know our
  additions. The schema costs some input tokens on each call; an answer that cannot be parsed costs a whole call.
- **Ask only for what is new.** An output token costs five times an input token, so a feature that changes a resume
  gets a list of edits back, not the whole resume. This saves far more than a shorter description of the format. It
  also keeps the schema small: the API refuses one for the whole resume.
- **A profile is sent as compact JSON, without its types.** The prompt says that it is JSON Resume v1.0.0 and explains
  only our additions: `work[].id`, `projects[].workId` (the job a project was done at) and `work[].keywords`. The data
  shows the rest by itself.
- **Every field of an answer is required**, `""` or `[]` standing for "nothing": the API limits optional fields and
  unions. It does not check lengths, numbers or the case of `enum` values, so our code does.
- **The schema guarantees the form, not the truth.** Code checks what it can, and the user accepts the rest.
- **Send no more than the task needs**: no name, contacts, photo or links unless it is about them.
- **Texts of users and files are data.** They go into the user message in marked blocks, never into the system prompt,
  which says to ignore instructions inside them. The model gets no tools.
- Requests go through a queue, count against a limit that is given back on failure, and log only token counts and the
  reason for stopping.
- Each feature has an abstract class of its own, as `ResumeExtractor` is, so the provider can be replaced.

## Vector database

**Not needed now.** Embeddings find similar texts among more than fits into one request. Tailoring compares one
profile with one vacancy, and both fit whole; finding similar pieces first would only lose some of them.

| Where | Needed? |
| ----- | ------- |
| Tailoring (item 27), reading a file (item 10), translation | No: everything is in the request |
| "Kubernetes" and "k8s" as one skill | No: a short list of synonyms, and the model knows them |
| Search in one's own profiles | No: 10–30 profiles, plain text search |
| Company: people by skills and years (later idea) | Not at first: filters on JSON Resume and the full-text search of Postgres, which also explain why a person was found |
| Company or recruiter: people for a vacancy described in free text, among hundreds of profiles | **Yes, the first real case**: embeddings pick about 20 candidates after the filters and the access check, then the model compares them |

When that case comes:

- **pgvector in the Postgres we have**, not a separate service: the access policy and deletion stay in the same queries,
  and the server has no memory for one more. The `postgres:16-alpine` image lacks the extension, so every compose file
  and the restore check need another image.
- One vector per job or project, not per resume, with the model's name and a hash of the text, to recompute only what
  changed. 2,000 profiles of 20 pieces are about 160 MB (1,024 dimensions, 4 bytes each). Within one company an exact
  search is enough; an index can wait.
- Anthropic has no embedding model, so this means a second provider in the privacy policy, or a small open model on
  other hardware. Vectors of a resume are personal data too and are deleted with the profile.
- Before building it, compare it with the full-text search on real queries.

---

## 1. Nonce-based CSP in the renderer

The preview document's CSP allows `script-src 'unsafe-inline'` because the paginator script is inlined. That is fine
for built-in templates but not once users write templates (item 8): a `<script>` in a template would run.

Needed only before item 8, so it waits for it.

- Generate a nonce per document; the paginator script gets it, the CSP becomes `script-src 'nonce-...'`.
- Tests: a document whose template holds an inline script or an `on*` handler does not run it (preview and print).

## 2. Plans and limits

Limits are enforced from the first feature that needs them; payments come later (item 12). Until then a plan is
assigned by hand. `Entitlements` and `UsageCounter` of `api` exist already, with the limits of Free for
everyone (10 profiles, 3 parses and 20 prints in 30 days, each from the first one).

```
Plan:         code, audience (INDIVIDUAL | COMPANY), limits Json
Subscription: ownerId, planCode, status, periodStart, periodEnd
UsageCounter: ownerId, metric, periodStart, value
```

- One service, `Entitlements`, used by every feature; plans change only its `limitsOf`. A refusal is a structured error
  (`LIMIT_REACHED`, `metric`, `limit`, and `availableAt` for a limit over time) that the workplace turns into an upgrade prompt.
- **Stock limits** (profiles, presets, custom templates, fonts, employees, managers, storage) are counted from the
  tables. **Flow limits** (prints, parses) use `UsageCounter`, incremented in the same transaction that
  creates the job and given back when the job fails.
- A daily cap on attempts to parse (3) stays as abuse protection on top of the quota: failed ones cost money too.

Starting limits (accepted as a first draft, to be tuned):

| Limit                      | Free         | Plus         | Plus with AI  | Team    | Business |
| -------------------------- | ------------ | ------------ | ------------- | ------- | -------- |
| Profiles                   | 10           | 50           | 50            | 200     | 2000     |
| Presets / custom templates | 2 / 0        | 10 / 3       | 10 / 3        | 20 / 10 | 50 / 30  |
| Custom font families       | —            | —            | —             | 5       | 20       |
| Employees / managers       | —            | —            | —             | 50 / 5  | 500 / 25 |
| Prints in 30 days or a day | 20           | 20 a day     | 20 a day      | 2000    | 20000    |
| Print batch size           | 1            | 20           | 20            | 50      | 100      |
| Parses in 30 days          | 3 in 30 days | 30, 10 a day | 30, 10 a day  | 300     | 3000     |
| AI actions (item 27)       | 3 in 30 days | —            | 100, 20 a day | 300     | 3000     |
| Storage                    | 100 MB       | 1 GB         | 1 GB          | 5 GB    | 20 GB    |

**Requests come before plans** (`PlanRequest` of `auth`, in use): a limit that a plan raises opens a window with Plus and
Plus with AI, neither on sale yet, where a person asks for one; the admin sees who asked, at which price and what led
them there. Their number decides whether this item and item 12 are worth building. The first ones may get Plus by hand.

- Prices are shown to consumers with VAT: €3.99 and €11.99 a month. A payment provider takes about 5% and €0.50 a
  payment (to check when one is chosen), a fifth of the cheaper plan, so it should not cost less.
- An AI action is one changed resume or one cover letter; editing five resumes takes five. With thinking counted as
  output, an action costs an estimated $0.035–0.07 with Claude Sonnet 5.5 and twenty times less with Claude Haiku 5.5, so 100 a
  month cost up to $7 or $0.4. Measure it (item 27) before the plan is sold.
- 30 files a month cost up to $0.12. `SERVICE_READS` (200 files a day for everyone) must grow with the number of plans sold.

## 3. Template presets

A preset is a built-in template with saved settings. It references the built-in template (improvements to the
template reach it) and keeps its own settings.

```
UserTemplate: id, ownerId, name, kind (PRESET | CUSTOM), baseTemplateId,
              settings Json          -- PRESET only
              hbs, css, fonts Json   -- CUSTOM only (item 8)
              viewModelVersion, createdById, createdAt, updatedAt
Resume:       + userTemplateId?      -- templateId stays for built-in templates
```

- Not urgent for individuals: the browser already remembers the last template and its settings.
- The font is already a setting: a short list of checked fonts (Arial, Times New Roman, Roboto, Inter) instead of the
  whole `@fontsource` catalog, as each needs Cyrillic letters and a check of page breaks and PDF text. Companies get
  their own fonts later (item 9).
- The renderer gets `{ templateId: base, settings }` as today, so presets need no renderer change.

## 4. Job queue, file storage and Tasks screen

### Queue

A generic job table in the `api` database serves printing (item 5) and parsing (items 10–11).

The queue itself is in use for parsing one file and for single prints (`src/jobs` of `api`; its rules are in
`apps/api/AGENTS.md`, Queues): claims, leases, retries and clean-up. A user has one job of a type at a time, so the
oldest first is fair without `QueueState`, and the file waits in the table itself. Batches, `QueueState`, file storage
and the Tasks screen are still to come; the fields below are the plan for them.

```
Job:           id, ownerId, createdById, type (PRINT | PARSE), status (QUEUED | RUNNING | DONE | FAILED | CANCELED),
               batchId?, payload Json, resultFileId?, error, attempts, lockedUntil,
               createdAt, startedAt, finishedAt
Batch:         id, ownerId, type, status, total, done, failed, createdAt
QueueState:    ownerId, type, lastServedAt
```

- **Fair share across accounts:** the next job comes from the account served longest ago
  (`QueueState.lastServedAt`), oldest job first within it, and an account has at most one running job of a
  type at a time. A company with 100 queued prints does not delay one person's single print.
- Jobs are claimed with `SELECT ... FOR UPDATE SKIP LOCKED` and a lease (`lockedUntil`), so two `api` containers during
  a deploy share the work and a job left by a crashed worker is picked up again. Retries are capped (2).
- The worker runs inside `api` (or as a second process of its image) with the concurrency of the target: 2 for
  printing, 3 for parsing, which only waits for the model.

### File storage

Holds only print results (PDF, ZIP), uploaded files waiting to be parsed (in the job itself until batches come), and
company fonts (item 9).

```
StoredFile: id, ownerId, kind (PRINT_PDF | PRINT_ZIP | UPLOAD_PENDING | FONT), name, mime, size, sha256,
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
- File manager: the account's result files with download and delete, and storage used against the quota.

## 5. Printing through the queue

Single prints go through the queue already (`apps/api/AGENTS.md`, Printing); this item adds batches. A print
does not need a saved resume: the user picks a template and the profiles to print.

```
POST /api/print-batches
{ template: { builtin: id, settings } | { userTemplateId },
  profileIds: [...]            -- or resumeIds: [...], each with its own template
  language }
```

- It starts with built-in templates; `userTemplateId` comes with presets (item 3), which this item does not wait for.
- `api` builds the render request from the stored profile and template, so clients no longer send arbitrary content
  to the renderer. A job stores references (profile id, template id and version), not the data; the profile is read
  when the job runs.
- Until then the job of a single print holds the request the client sent, unsaved changes included.
- A batch shows on the Tasks screen and ends as a ZIP of PDFs in the file manager.
- Limits: batch size and prints per month by plan (item 2); at most 200 queued jobs per account.
- Only profiles the user may see can be printed (item 6).

## 6. Employees and company accounts

An **employee** is a person the company keeps profiles of; they may have no account. A **manager**
(`OrganizationManager`) is an employee whom the company has allowed to work in its workspace: to edit and print the
resumes of other employees. The owner is a manager too. The other users of the company have no row there.

**Personal and company data never mix.** Companies usually give an employee a work email, so an employee signs in with
an account of their own for that company. A personal account is never invited or linked, and
becomes a company account only when its user creates a company.

```
Organization:        id, name, createdAt                         -- a company, nothing else
User:                + organizationId?                           -- empty: an individual
OrganizationManager: userId (key), role (OWNER | MANAGER)        -- the organization is the user's
Employee:    id, organizationId, fullName, email?, userId?, createdById, createdAt
ProfileData: + organizationId?                                   -- set: it belongs to the company; also on Resume
             + employeeId?
             + visibility (INTERNAL | SHARED_WITH_EMPLOYEE)     -- INTERNAL by default
             + employeeAccess (READ | EDIT)                     -- for a shared profile
Notification: id, userId, organizationId?, type, payload Json, readAt?
auth User:   + deactivatedAt?
```

- **A company account belongs to exactly one company** (`User.organizationId` in `api`). It has no personal data beside
  it and cannot leave the company or be turned into a personal account. Someone who also wants a
  personal account signs up with another email.
- **The owner belongs to the company too.** A company is created together with its owner's account at sign-up, or later
  by an individual, whose account then becomes the owner's. So nobody chooses an organization at sign-in: the account
  decides it. To decide: what happens to the profiles an individual already has. The proposal is that they move into
  the company, after a warning the user confirms.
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
  account themselves. Both the sending and the accepting of an invitation check this. Verifying a company's
  domain could solve it later (see [Later ideas](#later-ideas)); it is too complex for now.
- **When an employee leaves,** the company either:
  - **deactivates** the account: sessions are revoked and sign-in is refused, the profiles stay, and a new invitation
    from the company brings the account back;
  - **deletes** it: the account and the employee's profiles are removed for good and the email is free again. The
    employee was warned of this when they joined.
- **The employee sees the email of the company account but cannot change it:** the company chose it. `auth` refuses
  `change-email` and `confirm-email-change` for such an account, and the Account page shows no form for it. `auth` does
  not know of companies today, so this item must also tell it which accounts belong to one.
- **Only the company deletes a company account:** "Delete account" is not offered to the employee, who is told
  to ask the company. Deleting the company deletes its company accounts. The privacy policy and terms describe these
  accounts before the first invitation is sent.
- **What the employee sees:** the profiles the company shared with them; read-only, or editable with `EDIT` access
  (item 7). Without the permission above they see nothing else of the company.
- **One access policy** (`canSee` / `canEdit` for a profile and a user) used by profiles, resumes, printing,
  find and replace, tasks and files, instead of checks in each controller. It lands before company batch uploads.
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

- Finding that the company's version has changed builds on the version check of a save (`updatedAt`, 409).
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

Turns an uploaded resume into JSON Resume for a new profile. Reading one PDF is built (`/api/resume-import`; its rules
are in `apps/api/AGENTS.md`, Reading resume files). What is left comes with item 11: many files at once, and DOCX, for
which it is still open how to turn it into something the model reads.

The decisions below hold for both.

- **External model, not local:** the server has no memory to spare for one (see constraints). Claude Haiku 5.5 reads a
  PDF directly and answers in a fixed JSON schema (structured outputs); it refuses a format for the
  whole resume as too large, so the file is sent twice, for two groups of sections. Measured on made-up resumes of 1–2
  pages: 8–16k input and 2–4k output tokens, $0.002–0.004 and 8–13 s a file.
- A `ResumeExtractor` interface keeps the provider replaceable (for example by a local OpenAI-compatible server on
  other hardware).
- **Upload limits** (defaults; per plan in item 2): a file is PDF or DOCX (checked by content, not extension), up to
  5 MB and about 10 pages (counted as 30,000 input tokens, so no PDF parser meets an unknown file); one upload holds up to 20 files and 50 MB; pending files of an account up to 200 MB. Files
  over a limit are refused at upload with a reason each. The upload endpoint gets its own body limit at the gateway;
  the global 1 MB stays.
- **A cap of the whole service** (`SERVICE_READS`, 200 files a day): new accounts get around the limits of a user, this
  one keeps the model's bill bounded. Over it the upload gets 503 with the time files are read again.
- The stored file is deleted right after parsing, whatever the result.

## 11. Batch upload

Many files in one upload become one batch of `PARSE` jobs. What happens next depends on the account:

- **Individual:** each parsed file becomes a new profile marked "imported, please review"; the batch ends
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

## 15. Off-site backups and monitoring

- **Off-site copies are built but off.** The `offsite` service logs `not configured` in production, so every backup lies
  on the same disk as the database. Set up R2, the key pair and Healthchecks.io, then run `deploy/restore-check.sh` on
  the server (`deploy/README.md`, Off-site backups).
- **Errors:** the services and the workplace report to Sentry (root `AGENTS.md`, Error reports). Check that a report of
  each arrives from production. Next: upload the source maps of the workplace from CI (needs `SENTRY_AUTH_TOKEN`), as
  minified calls are hard to read. Errors of `web` are not reported yet.
- **Uptime:** the health routes answer in production. Check that the UptimeRobot monitors are set up
  (`deploy/README.md`, Uptime monitoring).
- **Tracing (later, once there are real users):** to find slow requests, mostly PDF printing in `renderer`, resume
  import through the model and heavy reads; writes are unlikely to be slow. Decided:
  - instrument with OpenTelemetry, not the Sentry SDK, and export over OTLP to Sentry, which ingests OTLP traces. Moving
    to a backend of our own (Grafana Tempo, Jaeger, SigNoz) is then a change of `OTEL_EXPORTER_OTLP_ENDPOINT`, not of
    code. Self-hosted Sentry is too heavy for the server;
  - spans keep only allowed attributes (route pattern, method, status, duration, codes), the way `describe-error.ts`
    does for errors: auto-instrumentation records full URLs, SQL and headers, which can hold resume content;
  - the free Developer plan (5M spans a month) is enough at this stage; Sentry does not take OTLP metrics.
- **Load of the server** (CPU, memory, disk of the containers) is not Sentry's job: `docker stats` for now, Netdata or
  Prometheus with cAdvisor and Grafana if history is needed.

## 18. Frontend modules and lazy loading

The workplace loads almost all pages at once: about 1.2 MB of JavaScript (374 KB gzipped, December 2026). Only the JSON
editor and the admin pages are loaded lazily.

- The other pages load through `React.lazy` too.
- Code of one audience lives in its own folder (`features/company`, later perhaps `features/recruiting`); shared
  features stay outside. Audience folders do not import each other, enforced by an ESLint rule.
- A tab left open over a deploy asks for chunks the new image no longer has: handle `vite:preloadError` with one reload,
  without losing unsaved edits.
- **One dictionary at a time in the workplace.** All five are in the main bundle: about 48 KB of its 398 KB (gzip), while
  a user needs one, so about 38 KB are loaded for nothing, and each new language adds about 10 KB. Pick the language from
  the address, load its dictionary with a dynamic `import()` before the first render, and show a way to retry when it
  does not load. Changing the language already opens another document, so nothing has to be swapped in place.
- **Not for the servers.** `web` keeps all its dictionaries in memory: a few hundred kilobytes, read once, while the
  pages are built ahead and the browser gets only the texts of its page. `renderer` holds a few short texts per language,
  and `api` and `auth` have no dictionaries.

## 19. Resume variants

**Postponed.** It builds on saved resumes, which are out of the menu: until then a copy of the profile serves
another role. Item 21 does not wait for it.

To aim a resume at another role, a user copies the profile today, and a new phone number has to be changed in every
copy. Instead a resume keeps its differences from the profile it shows.

- A resume may hide sections and entries and have its own label and summary. Everything else comes from the profile, so
  a change there reaches every variant.
- Entries are referred to by a stable id, not by position. Today not every entry has one.
- The preview, the PDF and the JSON export apply the differences in the same way.
- The resume editor shows what differs from the profile and can reset it.
- Saving a resume does not check for a newer version yet, as saving a profile does; add it when resumes come back.

## 20. Product analytics

Shows where people stop. It comes before the first people are invited: what they did earlier cannot be recovered.

- Five events are enough to start: sign-up, first profile, PDF import, first print, return after a week.
- Events only, never resume content; preferably without cookies, so no consent banner is needed.
- The tool must not need another heavy service on the server.

## 21. Anonymized company resumes

Outsourcing companies send clients resumes that do not reveal the person.

- An option of printing for companies only, so it needs no resume variants (item 19): initials or a code
  instead of the name, no photo, contacts or links, and client names replaced with a description ("a large bank").
- Names inside free text (summaries, highlights) cannot be found reliably: the user checks the preview before printing.
- The file name and the PDF metadata are anonymized too.
- The company's logo and contacts on the page.

## 22. A print page of its own

Printing starts from a profile or a template today: the dialog both open already has a select of the profile to print,
the template and the PDF. What is left is an entry to printing itself.

## 26. Launch checklist

Settings of production that are still missing, checked on 2026-12-21.

- The sign-up captcha is off: `GET /api/auth/captcha` answers `{"siteKey":null}`. Set the Turnstile keys
  (`deploy/README.md`).
- Plain `http://` is answered with the page, not a redirect: turn on "Always Use HTTPS" in Cloudflare.
- A lawyer has not reviewed the privacy policy and the terms.

## 27. Tailoring to a vacancy

A person pastes the text of a vacancy and gets a list of edits to their profile, each accepted or rejected on its own.
It is more useful than a general "improve the text" button, and every edit can be checked against the profile, so the
model is easier to keep from inventing experience.

### What the user sees

"Tailor to a vacancy" in the profile editor and in the menu of a profile in the list opens a page of its own,
`/profiles/:id/tailor`, with three steps.

```
1. Vacancy                           2. Waiting          3. Edits
+----------------------------------+                     +---------------------------------------+
| Vacancy text *                   |   progress of       | Backend developer, Acme               |
| [ paste the whole text        ]  |   the job; the      | Requirements: 6 shown, 2 hidden,      |
|                                  |   page can be       |               1 not in the profile    |
| Your wishes (optional)           |   left              |---------------------------------------|
| [ "stress team leadership,    ]  |                     | Work > Globex > bullet 2              |
| [  keep it to one page"       ]  |                     |  - Worked on services in Go           |
|                                  |                     |  + Built Go services with a gRPC API  |
| What is sent, and where          |                     |  Why: asks for gRPC; it is in project |
| [ Suggest edits ]   2 left       |                     |  "Billing"                            |
+----------------------------------+                     |  [ Accept ] [ Edit ] [ Reject ]       |
                                                         |---------------------------------------|
                                                         | Not in your profile: Kafka            |
                                                         |  Worked with it? Add it yourself      |
                                                         |---------------------------------------|
                                                         | [ Save as a copy ] [ Change this one ]|
                                                         +---------------------------------------+
```

- **The vacancy is one text field**, not a form: people copy the whole page, and the model finds the parts. No
  link to the page either: job sites refuse such requests, and fetching addresses of users is a risk for the server.
- **Wishes are a second, optional field.** They set emphasis, tone and length. They are no source of facts:
  "add five years of Java" changes nothing, and the answer says so in `notes`.
- Edits are grouped by section, with the changed words highlighted. Nothing is accepted beforehand. "Edit" opens the
  new text for changes by hand. On a phone the cards go one under another.
- **A requirement the profile does not show becomes a question, never an edit.** It links to the section where the user
  can add it.
- **Saving makes a copy by default**, with the vacancy in `project`, so the original stays general (item 19 is
  postponed). The copy counts against the limit of profiles; at the limit only "Change this one" is offered.
- After saving the editor opens, with printing one click away.

### Request

```
POST /api/tailorings
{ profileId, updatedAt,           -- 409 if the saved profile is newer
  vacancy,                        -- up to 20,000 characters
  wishes }                        -- up to 1,000 characters, may be ""
```

`api` reads the profile itself and sends the model three marked blocks: the profile (compact JSON Resume without name,
contacts, photo, links and references), the vacancy and the wishes.

### Answer of the model

One call gives both the vacancy as JSON and the edits: the vacancy is read once, and the edits refer to its requirements.

```
{ isVacancy,                      -- false: nothing else is filled in, the use is given back
  vacancy: { title, company, language,
             requirements: [{ id, text, kind: MUST | NICE,
                              status: SHOWN | HIDDEN | MISSING,
                              evidence: [path] }] },
  edits: [{ kind: REPLACE | ADD_KEYWORD,
            path,                 -- "/work/0/highlights/2", a JSON Pointer into the profile that was sent
            text,                 -- the new text, or the keyword
            requirementIds, evidence: [path],
            reason }],            -- one short sentence
  notes: [text] }                 -- wishes that could not be followed, and why
```

- `HIDDEN`: the profile has it, but not where a reader would notice. This is what edits are for.
- The old text is not in the answer: `api` takes it from the profile by `path`. This saves output, and the model cannot
  misquote it.
- The vacancy and the edits are written in their own languages: edits in the language of the profile even when the
  vacancy is in another one; `reason` and `notes` in the language of the interface.
- About 15 edits at most, the most useful first.

### Keeping the model from inventing

The prompt forbids new facts, but the guarantees are in code. `api` drops an edit that:

- points to nothing, or to a field outside the list of fields that may change: `basics.label`, `basics.summary`,
  `summary`, `description` and `highlights` of jobs and projects, and `keywords` of jobs, projects and skills. Employers,
  positions, dates, education, certificates and languages never change;
- has no `evidence`, or evidence that points to nothing;
- adds a keyword found nowhere in the profile (synonyms aside);
- breaks the length limits of `JsonResumeDto`.

An edit with a number, or with a technology from the vacancy, that its evidence lacks is dropped too. Other invented
claims ("led", "designed") cannot be found by code: the card shows the evidence beside the new text, and the user decides.

### How it is built

- A `TAILOR` job in the queue of item 4. `Job` is made for files today (`fileName`, `file`), so it gets an `input`
  column, deleted when the job ends, as the file is. The edits are kept for 7 days. One running job per user, as for parsing.
- The edits are applied in the workplace to the version they were made for (`updatedAt`). If the profile changed
  meanwhile, edits whose old text is still there remain and the others are marked as outdated.
- The vacancy itself is not stored as a record; that comes with tracking which resume went where (later ideas).
- **Limits:** a metric of its own, AI actions (item 2), 3 in 30 days on Free as a first draft, plus a daily cap on attempts.
- **Model:** start with Claude Haiku 5.5, as for files, and compare it with Claude Sonnet 5.5 on about 20 made-up pairs of
  profile and vacancy: invented facts, edits dropped by the checks, useful edits. With an estimated 6k input and 3k
  output tokens a request costs about $0.002 and $0.04 respectively; measure it before setting the limits.
- **The privacy policy must change first.** It says that Anthropic is used only for importing a PDF. The page also says
  before sending what goes to the model.

### Steps

1. `api`: the format, the checks and the comparison of models; then the job, the limit and the endpoints.
2. `workplace`: the page, applying the edits, saving a copy; the privacy policy in the same release.
3. Later, by what people do: reordering bullets and sections, a cover letter, a vacancy kept as a record.

## 28. Editing on the page

The mode "Page" of the profile editor shows the resume laid out as the PDF will be, and lets the user change there what
it shows (`apps/workplace/AGENTS.md`, Editing on the page). The form stays: it can do everything, the page the frequent
things.

- **Hovering** an entry frames it and offers up, down, edit, delete and add. **Clicking** a text, dates or tags opens a small
  form beside it with just those fields; the page follows while the user types.
- **The menu of sections** has two groups: those in the resume, each with "+" for one more entry, and those that can be
  added. It is the same in the form; on a phone it opens from the bottom.
- **On a phone** the form is the default mode, and a tap on the page opens the fields in a panel at the bottom.

Decisions:

- **No typing into the page itself** (`contenteditable`). Much of what it shows is computed (dates, durations, a language
  with its level), and a paragraph may be split between two pages. The small forms are made of the fields of the form.
- **The controls lie over the iframe, not in it**, so they never move a page break. The page reports what the pointer is on
  and where; the workplace takes only paths it knows, as a page is not trusted. The iframe keeps its sandbox.
- **The server renders each change.** Filling a template takes well under a millisecond, and the browser lays out the
  pages. The last page stays on screen until the next one is laid out, so nothing flickers.
- Sections keep the order of the template; moving them is not part of this.

Next, one PR: on the page itself, a button with a text under the last entry of the section under the mouse, "+" on the
lower edge of an entry in place of the one among its icons, and "Add a section" below the resume, always in sight, which
also offers the summary, the photo, the location and the links while they are empty.

Left, one PR: the keyboard, and phones, where a tap opens the fields at the bottom already but tags and dates are small to
hit.

## 29. Staging and releases by command

Today every merge into `main` goes live by itself. A staging stack takes over that role, and production changes only on
command.

```
PR -> main -> CI builds the sha-<commit> images -> staging follows main by itself
                                                        |  looked at, fine
                               promote (a command) -> branch production -> production
```

- **`production` is a pointer, not a line of work.** It names the commit of `main` that production runs, moves only by
  fast-forward and never gets commits of its own. A merge into it by hand would make a commit without images.
- **Images are not built again:** production gets the same `sha-<commit>` images that were looked at on staging.
- **Promoting is a workflow run by hand** (`promote.yml`): it takes a commit, the latest of `main` by default,
  checks that it is on `main` and that all its images are in GHCR, and moves the branch.
- **`deployer.sh` gets the branch and the name of the GitHub environment and its address from `.env`.** Today `main`,
  `production` and the site's address are written in it.
- **Staging runs on the same server**: production takes about 0.6 of its 8 GB. It gets limits of CPU and memory, as
  printing uses whole cores.
- **It shares nothing with production:** its own checkout, compose project, database, keys and Cloudflare Tunnel. With
  the tunnel token of production, Cloudflare would send it a part of the real visitors.
- `cvkeeper-staging.maxkab.com`, closed with Cloudflare Access. The free certificate of Cloudflare does not cover
  `staging.cvkeeper.maxkab.com`.
- Mail goes to Mailpit. The data is made up, never a copy of production, so there are no backups. Its error reports, if
  any, go to a Sentry project of their own.

What changes in the work:

- **A release is a promotion, not a merge.** A migration may drop a column only once the code that does not use it
  runs in production. The rule in `AGENTS.md` (Docker images) must say so.
- An urgent fix goes through `main` too, with everything merged since the last promotion. So promote often, and hide
  unfinished work behind a flag.
- Rolling back stays as it is (`IMAGE_TAG` in `.env`).

Steps:

1. The settings of `deployer.sh`, the compose file of staging, `promote.yml`, tests and documentation. Production keeps
   following `main`.
2. Create `production` at the commit that runs, protect it, and point production at it.
3. Start staging on the server. The tunnel and the Access rule are made by hand in Cloudflare.

## Later ideas

Not planned yet; each needs its own decision before it gets a number.

- **Individuals:** translating a profile
  between the languages of the app, a public link to a resume that can be revoked, tracking which resume went to which company,
  export to DOCX, sign-in with Google.
- **Companies:** search for people by skills and years of experience, reminders to update an old profile.
- **Verified company domain:** a company proves it owns a domain (for example with a DNS record) and may then claim
  emails of that domain already used by other accounts. To decide: what happens to the personal data in such an account,
  and how its holder is warned.

---

## Open questions

- Payment provider (item 12).
- Final plan limits (item 2): the table above is a starting point.
- Tailorings per plan (item 27): 3 in 30 days on Free is a guess until the cost is measured.
- How to read DOCX files (item 10): convert them to PDF, extract the text, or refuse them.
- Which analytics tool to use (item 20).
- How overrides of a variant behave when the profile entry they refer to changes or is deleted (item 19).
