# apps/api

NestJS core API with Prisma (port 3002), accounts and sign-in included. Repository-wide rules are in the root `AGENTS.md`. This file holds only what is
easy to break without noticing; how a feature works is in `docs/api.md` and the comments of the code.

## Adding an entity

Follow `src/profile-data`.

- It belongs to a user: `createdById` and an index `(createdById, updatedAt desc, id desc)`. What a company shares
  also has `organizationId`, empty for an individual, and is reached through a policy such as `ProfileAccess`.
- Routes live under `api/...` with `@UseGuards(CommonJwtAuthGuard)` and take the user from `@CurrentUserId()`. Every query
  filters by it; a record of another user gets 404.
- Creating a record that needs no other record of the user starts its transaction with `UsersService.lockActive`: it refuses
  (401) a deleted user, whose access token stays valid for up to 15 minutes.
- Add it to `UsersService.deleteUserData`, which runs in the transaction that deletes the account and must stay safe to repeat.
- What the user wrote themselves also goes into the file "Download my data": whole records page by page in `src/my-data`, in the
  order of their ids, so that an edit meanwhile neither hides nor repeats one.
- Lists are paged with `src/pagination/pagination.ts` and return summaries: select only the fields a list shows.
- `PrismaService` comes from the global `PrismaModule`: do not list it in `providers`.

Accounts, sign-in and plans are in `src/auth`, with an `AGENTS.md` of their own. The table of
accounts is `Account`; `User` is what the rest of `api` keeps of the same person, under the same id. Import from it only what
`src/auth/index.ts` exports.

## Texts of clients

`StorableTextPipe` (`src/storable-text.ts`) takes out of every body and query what Postgres refuses to store: NUL and halves
of emoji, but for fields named `...password`, which are only hashed. A text that comes another way (a model, the name of a file) goes through `storableText`.

## Limits

- What a user may do is asked of `Entitlements` (`src/entitlements`) only, never of a plan or a constant. A refusal is a
  `LimitReachedException`.
- What each plan allows is in `plans.ts`. A later plan of `INDIVIDUAL_PLANS` must allow nothing less than the one
  before. `AccountPlansService` of `src/auth` alone decides who has which plan; no job ends one, `heldPlans` looks at
  the clock, and nothing is deleted at the end.
- `COMPANY_PLANS` are the same for companies. A company has the `limitsId` of its owner, so plans of both kinds may
  stand under it: `heldPlans` reads one kind. `COMPANY_PLANS.FREE` gives one paid call for each of 5 employees: with
  more, anyone could make a company to get them.
- The names of people in the profiles of an individual have a limit too (`names`), once `COMPANIES_ENABLED=true`:
  `withinNames` counts the different `basics.name` after a change and refuses only a new one.
- Check a limit in the transaction that uses it, after `UsersService.lockActive`.
- `spend` counts a use of a limit over time; call `giveBack` when what it paid for fails.
- An account costs one email, so a paid call to an outside service also needs a cap of the whole service:
  `spendServiceWide` counts it under `SERVICE_LIMITS_ID`, whoever makes the call (`SERVICE_READS` of `ParseQueue`).
- A limit over time is counted under the token's `limitsId` (`@CurrentAccount()`), not the user id: a new account of the
  email of a deleted one shares it. `deleteUserData` keeps the usage counters for that reason.

## Profiles

- `ProfileData.content` is JSON Resume v1.0.0; unknown fields get 400. The only additions are `work[].id`,
  `projects[].workId` and `work[].keywords`: do not add others.
- Whose profiles a user may read and change is asked of `ProfileAccess` (`src/access`) only: every query of `ProfileData` for a
  user takes its filter from there, in Prisma or in SQL. A new way to a profile gets a line in
  `test/profile-access.e2e-spec.ts`, which tries each as its owner and as a stranger.
- Every way to add a profile goes through `insert` of `ProfileDataService`, which checks the limits; only the copies
  for a client (`ChosenProfilesService.duplicate`) are made in SQL: a new column that a copy keeps goes into both.
  Every other way to change the `content` of an individual goes through `Entitlements.withinNames`, after
  `UsersService.lockActive`.
- `PATCH` checks `updatedAt`, writes and returns in one statement: never read the record back separately. Keep the column
  at `TIMESTAMP(3)`, as it is compared exactly. A client that sends `content` must send `updatedAt`.
- `look` (the template and its settings) belongs to the profile; links that follow it show it to readers. A template
  the renderer does not know is refused.
- `project` is the user's own note: never part of the resume, never copied to a duplicate. In a company it names the client.
- `isMain` is a mark of the managers of a company, never copied, and no change of the profile: `updatedAt` stays.
- A new text field of the document goes into one of the lists of `replace-text.ts`, or into the unsearched fields of
  `replace-text.spec.ts`.
- The list is sorted and grouped by `profile-order.ts` as in the browser (`model/arrange.ts` of the workplace): change
  both together, with `profile-list.e2e-spec.ts`.
- Every `content #>> ...` unpacks the whole document again. A query of many profiles picks its rows first, by columns, and reads the
  documents of these only, each once (`summaryQuery`).
- Keep the parameters of `summaryQuery` in their order: the fake of the HTTP test reads them by position.

## Photos

- `src/photos`: `basics.image` holds the address of a row of `Photo` (`/api/photos/<id>`), so copies of a document share one photo.
  Read a photo inside of a document (`data:`) too: it is how a new one comes, and what cannot be decoded stays so.
- Whatever writes a document that came from a client writes what `storePhoto` returns, in the same transaction and after
  `lockCompany` (and `lockActive` when it `bringsPhoto`): it takes a photo out of the document, refuses one of somebody else and keeps `UnusedPhotos` from it.
- Whoever cannot ask the api for a photo gets the document through `withPhoto`: the renderer and files. Call it after what cuts the
  document (`withoutHidden`, `anonymize`), so that a hidden photo is not even read.
- A photo belongs to the company of who uploads it, or to an individual, whose photos go to the company they make.
- `UnusedPhotos` deletes a photo that no document has named for `UNUSED_PHOTO_KEPT_MS`. A new column with documents that have
  `basics` goes into its `DOCUMENTS`, or their photos are deleted.

## Skills of a person

- `src/skills`: a level belongs to the person (`PersonSkill`), never to the document of a profile, which would show it to a
  client by mistake and differ between profiles. A skill of a document is found in the list by `skillKey`, never by its text.
- `GET` adds what the profiles name. A skill taken off the list keeps its row (`removedAt`), so read the list with
  `removedAt: null`; so does a group, which also remembers its `formerNames`.
- A link that shows levels sends them to the renderer apart from the document (`levels-in-links.ts`), and its row gets a new
  `updatedAt` when one changes, as pages and PDFs of links are kept by it. The user's own previews and prints get them from the workplace.
- That list is only for individuals. In a company a level belongs to the `Employee` (`employee-skills.service.ts`): an
  employee only proposes one (`proposedLevel`), which counts nowhere before a manager decides. A decision names the
  proposal the manager has seen (else 409). An employee is told only of skills in the profiles shared with them.

## My experience

- `src/experience`: all a person has done, one `Experience` for each individual. It is no `ProfileData` on purpose, so no list, limit,
  link, print or search of profiles can meet it. Resumes take copies of its entries, made in the workplace.
- Its document (`ExperienceContentDto`) is JSON Resume without `basics` and `skills`: whose history it is, is known, and
  skills are in the list, which also reads the `keywords` of the history. Never add a name or contacts: it is to be sent to a model.
- Only an individual changes it. Who has joined a company still reads it, or they could not take their data out.

## Companies

- `src/companies`, off unless `COMPANIES_ENABLED` is `true` (staging) or `invited`. `invited` lets only
  an account with a plan of a company make one (`CompaniesService.mayCreate`); companies that exist work as ever. While it is
  off, `CompaniesGuard` answers 404: put it on every route for companies but `GET /api/company`, which tells the workplace
  whether the account has or may make one. The flag guards only the routes and the limit of names: who sees a profile depends on
  the rows (`membershipOf`).
- An account belongs to one company for good (`User.organizationId`), an individual to none. Only an account with a row in
  `OrganizationManager` works on the profiles of the company, and only the owner
  gives it (`EmployeesService.setManager`). The others read what is shared with them: profiles of their own `Employee` with
  `visibility` `SHARED_WITH_EMPLOYEE`.
- People of a company share its limits: `Entitlements` counts their uses under the `limitsId` of the owner
  (`Organization.limitsId`), so a new company does not start them anew. Its plan is kept there too (Limits).
- `ProfileAccess.readable` lets in more people than `editable`: a route that changes a profile, or uses the limits of the
  company for it, asks `editable`.
- A profile given to another employee is `INTERNAL` again unless the same request says otherwise: a `visibility` comes
  with the `employeeId` it is for.
- An employee sees a shared profile whole, with its title, but never its `project`, a note of the company that may name a client,
  nor its `isMain` (`hidesNotes`): an answer with a profile must empty both for them.
- Inside a transaction pass it to `membershipOf` and `ProfileAccess`: a second connection for each request would use up the pool.
- An `Employee` is a person the company keeps profiles of. `Employee.userId` is their account, which `src/auth` makes and
  stops. In the same transaction it calls `company-accounts.ts`: `openEmployeeAccount` connects it, `stopEmployeeAccount` ends what
  its access token still allows and takes the permission to manage away. An employee with an account is deleted only with it, by `src/auth`.
- `ProfileData.employeeId` is empty while nobody is
  chosen, and deleting an employee deletes their profiles with the links to these. Before writing an `employeeId` check, in the
  same transaction, that the employee is of the company of the user (`assertEmployee`).
- `EmployeesService.assignProfiles` gives profiles to people only while they have no employee: what another manager has chosen in
  the meantime stays. A new employee with a known email is that employee.
- Whoever deletes or connects rows of a company takes `lockCompany` before touching any of them and reads the membership again
  after it: otherwise it deadlocks with the deletion of the owner.
- Deleting the owner deletes the company with its profiles and marks all its users deleted at once, or an access token would turn
  them into individuals. Who locks several users locks them before the company. Deleting an employee deletes the profiles of them;
  what they made of others as a manager stays with the company.

## Revisions of employees

- `src/revisions`: an employee with `employeeAccess` `EDIT` never changes `ProfileData`; what they save is the one
  `ProfileRevision` of the profile, and only `decide` puts it into the profile, whole. Nothing that prints or shows a profile
  may read a revision.
- A decision names the versions the manager has seen, of the revision and of the profile. Take `lockCompany`, then the row of the
  profile, then its revision and notifications: whoever deletes a profile locks these in the same order.
- A profile given to another employee loses the revision and the notifications.
- While a manager reviews a revision or a sent draft, the employee cannot change or take it back (409 `UNDER_REVIEW`):
  `src/reviews/review-lease.ts`. It is a lease of a few minutes that the page renews, never a lock without an end, and it holds
  back only the employee: several managers may read at once (then none of them lets go for the others), and a decision does not ask for it. Whatever an employee does to
  either calls `assertNotHeld` under `lockCompany`, and every new text or decision sets `NO_LEASE`.

## Profiles employees offer

- `src/profile-drafts`: an employee may start up to `DRAFTS_MAX` new profiles and send them to the company. They live in
  `ProfileDraft`, never in `ProfileData`, so that no list, search, link, offer or limit of the company meets one before a manager
  accepts it. Accepted, it is an ordinary profile, made through `createIn` with its limits, and the draft is gone.
- Whose drafts an account sees is asked of `visibleDrafts` only: managers see those sent, and the interface tells the employee
  that nobody sees the others.

## Notifications

- Every way to change the `content` of a profile of a company, or to share it, calls `tellEmployees` under
  `lockCompany`. They are told of the profiles they see and of no other, and not of a change of the title or the
  `project` alone.
- A new kind goes into `NotificationType` one release before anything writes it: the containers of the previous
  release fail to read a kind they do not know. A row holds no text and no name, and the list leaves out what the user
  may no longer see (`ProfileAccess.readable`).

## Search of people

- A technology is matched by one regular expression that Postgres and JavaScript must read the same (`skillPattern`);
  spellings of one name go into `SPELLINGS`.
- It reads all documents of the company, so a file never belongs inside of one. What is no text of a person, as the address of
  the photo, is cut in the query, or a search for any text would find it.
- Years come from entries with a start that name the technology in `keywords`, counted as the renderer counts the experience of a
  resume (`totalMonths`): change both together.

- A level is asked for each skill apart and compared with the approved one of the employee, never with a proposed one. Who has none is
  told apart (`withoutLevel`), as at first most have none; so is a profile without an employee.
- The comparison (`ComparisonService`) takes ids of employees and reads all their profiles in one query by the index of `employeeId`, never
  those of the whole company. Its years are of all profiles of a person together, in the search of the one profile that fits best.

## Anonymous resumes

- `src/anonymous-resumes`: for managers of a company, resumes that do not name the person. `anonymize` is the only place that
  cuts them, for what a manager previews and prints (`POST /api/company/anonymous-resume`) and for readers of a link
  (`OpenLinks.request`), always before the renderer, a queue or a cache sees them.
- It lists the sections it shows, so a new section is hidden until it is added; a new field of a shown entry that names a person,
  a client or an address must be cut there. `anonymize.spec.ts` has every field of the document.
- A company nobody has described (`ClientName`) is left out, not shown: a link shows the profile as saved later. Of
  certificates, education and interests only described names are replaced, of skills and `keywords` none: they name vendors. A
  name in a text is found only as it is written in its own field, so the interface must tell the user to look at the result.
- The logo is a `data:` URL in `OrganizationBrand`, at most `LOGO_MAX_LENGTH`: with a resume it must fit the renderer's
  limit of a body. Read it only where it is shown.
- Pages and PDFs of a link are kept by its version: whatever changes what resumes of a company show calls
  `renewResumes` in the same transaction.

## Look of a company

- `Organization.look` (`company-look.service.ts`) is copied into a new profile that comes without a look (`insert`), however it is
  made. Profiles there are change only when the owner applies it; a change of it alone reaches nobody.

## Settings of a template

- `ResumeSettingsDto` has the same rules as the renderer's `RenderSettingsDto`: change both together.
- Templates live in the renderer only. A link asks it whether the `templateId` exists before storing it; preferences
  store any id of the right form.

## Counts of the site

- `src/site-counts` holds totals by day (UTC): visits by source and openings of the sign-up form. The privacy policy says
  exactly this: no row, column or log may tell about a visitor, a resume or a page. A new event or source goes into the
  lists of `site-events.ts`, which also bound the rows of a day, and into the policy when it tells something new.
- The browser decides what a visit is and names its source (`@repo/api-client/site-counts`), so that no address of
  a page or of a referrer is sent. Pages are kept by caches: a count on the server would miss them.

## Printing

- Every print goes through the queue: `PrintQueue` counts it (`prints`) and holds it in the table `Job`, `PrintWorker` asks
  the renderer with `RENDERER_KEY`, never with the token of the user, which may run out first. A print that gives no PDF
  is given back. The renderer validates the request: do not repeat its DTO here.
- A waiting print belongs to an open page: `PrintsService.wait` keeps it (`Job.keptUntil`), and after `AWAY_MS` without a
  request it is given up and given back. A new way to wait must call `PrintQueue.keep` too. A running print always ends.
  `secondsLeft` counts the queue: ask it once for an answer, not in a loop.
- The same resume of a user is one print while its PDF is kept (`contentHashOf`), not counted again. Whatever else the PDF comes
  to depend on goes into the hash; raise `PRINT_VERSION` when a template or the renderer changes how the same request looks.
- The request is deleted when the print ends and the PDF after `PDF_KEPT_MS`: the privacy policy promises both.
- `PRINT_TIMEOUT_MS` must stay below `LEASE_SECONDS` of `PrintQueue` and `stop_grace_period` of
  `deploy/docker-compose.yml`, `JOB_WAIT_MS` below the 60 s the gateway waits for the api.
- A failed print must reach Sentry (`packages/error-reporting/AGENTS.md`): report where the cause is known, once.

## Queues

- `src/jobs` holds what the queues share: `JobQueue` (retries, leases, giving a use back, clean-up) and `QueueWorker`.
  A new kind of job extends both, gets its own `claim`, and `main.ts` starts its worker, not a module hook, so tests have
  no work in the background. Two containers run the workers at once during a deploy.
- A request that waits for a job looks it up after `QueueWorker.untilJobEnds`, which ends with the next job of this process
  or after a pause, as the other container may run the job.
- On a deploy all workers stop taking jobs first (`onModuleDestroy`) and only then finish the running ones
  (`beforeApplicationShutdown`), as Nest awaits these hooks module by module.
- Every change of a running job checks `attempts`, which tells its runs apart: without it a late worker overwrites the
  result of the next one or gives the use back twice. After a change of a queue run the e2e tests.
- A file is stored in `Job` only after `makeRoom` (`job-files.ts`), which keeps the files under a limit for all and one for
  an owner by deleting finished PDFs, those of users before those of readers, each kind by its last use. So a PDF may be gone before its time: add
  a new kind to `UNUSED` only when it can be made again, and call `keepUsed` when telling somebody that it is there.
  Nobody is refused for want of room.
- `Job` stays out of the backups (`deploy/docker-compose.yml`), which the privacy policy promises.

## DTOs and Swagger

After changing a DTO or a controller run `pnpm api:generate`: the workplace reads its limits from the result.

- The document is public (`/docs/core/`), and the workplace downloads it: descriptions must not mention an admin.
- Nested request DTOs need `@ValidateNested()` + `@Type(() => Dto)`, or their fields are not checked.
- Write a lazy Swagger type as `type: () => Dto` inline: any other function name breaks `pnpm api:generate`.
- Do not use the generated `*_relations.ts` as response types: circular relations break it too.
- Type a JSON column in a response with a DTO of its own (as `ResumeLinkDto.settings`): the generated one says `object`.
- `prisma generate` does not delete the DTO files of removed models: delete them by hand.

## Tests

A package that comes only as ES modules works in Node 22, but not in Jest: name it and those it imports in
`transformIgnorePatterns` of `package.json` and `test/jest-e2e.json`.

HTTP tests boot the real `AppModule` with an in-memory `PrismaService` (`src/profile-data/profile-data.http.spec.ts`), so
they need no database. `test/*.e2e-spec.ts` need one, and delete every job in it.

What a service does with the database is tested through these two, not by the calls it makes to a mocked Prisma. What only
Postgres can show (SQL, locks, keys, the order of a list) goes into `test/`.

## Parts with rules of their own

Read the file before changing the part from another folder:

- `src/auth/AGENTS.md`: accounts, sign-in, plans, admin pages.
- `src/resume-links/AGENTS.md`: links to resumes, offers to clients. Every way to change `ProfileData.content` or `look` changes what
  readers see, and a new part of a resume may have to be hidden there.
- `src/resume-import/AGENTS.md`: reading files, uploads of a company.
- `src/tailoring/AGENTS.md`: everything that asks a language model.
