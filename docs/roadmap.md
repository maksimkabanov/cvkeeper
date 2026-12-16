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

| #  | Item                                                                      | Depends on |
| -- | ------------------------------------------------------------------------- | ---------- |
| 1  | [Nonce-based CSP in the renderer](#1-nonce-based-csp-in-the-renderer)    | —          |
| 2  | [Plans and limits (no payments)](#2-plans-and-limits)                     | —          |
| 3  | [Template presets and font choice](#3-template-presets)                   | 2          |
| 4  | [Job queue, file storage, Tasks screen](#4-job-queue-file-storage-and-tasks-screen) | 2 |
| 5  | [Printing through the queue (single, batch, ZIP)](#5-printing-through-the-queue) | 3, 4 |
| 6  | [Employees, visibility, access policy, invitations, notifications](#6-employees-and-profile-visibility) | 2 |
| 7  | [Employee edits as revisions; linked external profiles](#7-employee-revisions-and-linked-profiles) | 6 |
| 8  | [Custom Handlebars templates](#8-custom-templates)                        | 1, 3       |
| 9  | [Font manager for companies](#9-font-manager)                             | 4, 8       |
| 10 | [Reading a resume file with a model](#10-reading-a-resume-file)           | 2, 4       |
| 11 | [Batch upload (personal: profiles; company: matching)](#11-batch-upload) | 6, 10      |
| 12 | [Payments](#12-payments)                                                  | 2          |
| 13 | [Find and replace across profiles](#13-find-and-replace-across-profiles)  | —          |

Items 6–7 and 8–9 do not depend on each other and can swap places. Item 13 depends on nothing and can be built at any
point.

---

## 1. Nonce-based CSP in the renderer

The preview document's CSP allows `script-src 'unsafe-inline'` because the paginator script is inlined. That is fine
for built-in templates but not once users write templates (item 8): a `<script>` in a template would run.

- Generate a nonce per document; the paginator script gets it, the CSP becomes `script-src 'nonce-...'`.
- Tests: a document whose template holds an inline script or an `on*` handler does not run it (preview and print).

## 2. Plans and limits

Limits are enforced from the first feature that needs them; payments come later (item 12). Until then a plan is
assigned by hand.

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
| Profiles                      | 3      | 30             | 200         | 2000         |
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

- `api` builds the render request from the stored profile and template, so clients no longer send arbitrary content
  to the renderer. A job stores references (profile id, template id and version), not the data; the profile is read
  when the job runs.
- The renderer gets an internal print endpoint; the public `/api/render/pdf` is removed from the gateway once the
  workplace uses the queue.
- A single print waits for its job (long poll up to ~25 s), so it feels as it does today. A batch shows on the Tasks
  screen and ends as a ZIP of PDFs in the file manager.
- Limits: batch size and prints per month by plan (item 2); at most 200 queued jobs per organization.
- Only profiles the user may see can be printed (item 6).

## 6. Employees and profile visibility

Applies to company organizations. An **employee** is a person the company keeps profiles of; they may have no account.
A **member** (`Membership`) is someone who works in the company's workspace.

```
Employee:    id, orgId, fullName, email?, userId?, createdById, createdAt
ProfileData: + employeeId?
             + visibility (INTERNAL | SHARED_WITH_EMPLOYEE)     -- INTERNAL by default
ProfileShare: profileDataId, employeeId, origin (COMPANY_CREATED | EXTERNAL_INVITE),
              access (READ | EDIT), sourceProfileId?             -- EXTERNAL_INVITE: the employee's own profile
Notification: id, userId, orgId?, type, payload Json, readAt?
```

- **Linking an employee to an account** only through an invitation: the employee signs in and the invitation is
  accepted when the email in their access token matches. A matching email alone never links, so no company can attach
  itself to someone.
- **What the employee sees:** a "From companies" section in their own workspace with the profiles shared with them;
  read-only, or editable with `EDIT` access (item 7). They do not become members of the company.
- **One access policy** (`canSee` / `canEdit` for a profile and a membership) used by profiles, resumes, printing,
  tasks and files, instead of checks in each controller. Today every member sees all organization data; this changes
  it and lands before company batch uploads.
- **Choosing an organization:** a user who belongs to a company picks at sign-in which organization to enter, the
  personal one or a company. Their personal profiles stay private in the personal organization.
- **Notifications** start in-app (bell with a list). Email comes later: mail is in `auth` today and would move to a
  shared module.
- **Removing an employee:**
  - profiles the company created for them (internal or shared) are deleted;
  - a linked external profile (`EXTERNAL_INVITE`) is only unlinked: the company's copy is deleted, the employee's own
    profile is not touched and they are not warned.

## 7. Employee revisions and linked profiles

The company always has its own version of a profile, and that is what it prints. Changes from the employee arrive as
proposals.

```
ProfileRevision: id, profileDataId, authorUserId, baseUpdatedAt, content Json,
                 status (PENDING | ACCEPTED | REJECTED), decidedById?, decidedAt?
```

- **Company-created profile with `EDIT` access:** the employee edits their working copy; saving creates a revision and
  notifies the company.
- **Linked external profile:** when the employee accepts the invitation, the company gets a copy of their profile.
  Later changes to the employee's own profile arrive as revisions the same way. The company never changes the
  employee's own profile.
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

Turns an uploaded resume (PDF or DOCX) into JSON Resume for a new profile.

- **External model, not local:** the server has no memory to spare for one (see constraints). Claude Haiku 5.5 reads a
  PDF directly and answers in a fixed JSON schema (structured outputs); at roughly 3–6k input and 2–3k output tokens a
  resume costs about $0.002. The privacy policy must name the provider as a processor of uploaded resumes.
- A `ResumeExtractor` interface keeps the provider replaceable (for example by a local OpenAI-compatible server on
  other hardware).
- A `PARSE` job in the queue with global concurrency 1. The result is checked with the api's JSON Resume validation.
- A single upload becomes a draft profile the user reviews in the editor before saving.
- **Upload limits** (defaults; per plan in item 2): a file is PDF or DOCX (checked by content, not extension), up to
  5 MB and 10 pages; one upload holds up to 20 files and 50 MB; pending files of an organization up to 200 MB. Files
  over a limit are refused at upload with a reason each. The upload endpoint gets its own body limit at the gateway;
  the global 1 MB stays.
- The uploaded file is deleted right after parsing, whatever the result.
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

Replace a word or phrase everywhere at once, for example `Microfrontends` with `Micro-Frontends`, instead of opening
every profile by hand.

- A resume has no text of its own: it shows a profile (`ProfileData.content`). So the replacement runs over the
  profiles of the organization, and every resume that shows them changes with them.
- It starts from the list of resumes: the user selects some of them, or searches everything when none is selected
  (profiles without a resume included). Two resumes may show the same profile, so the page names the resumes that were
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

---

## Open questions

- Removing an employee who had `EDIT` access to a company-created profile: warn them before the profile is deleted
  and let them copy it, or delete silently?
- Payment provider (item 12).
- Final plan limits (item 2): the table above is a starting point.
- Find and replace (item 13), proposed defaults: ignore case and match whole words, with a switch for each; keep one
  when a keyword list already holds the replacement; no undo beyond the preview; leave titles of profiles and resumes
  alone.
