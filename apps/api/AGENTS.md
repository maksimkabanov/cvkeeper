# apps/api

NestJS core API with Prisma (port 3002), accounts and sign-in included. Repository-wide rules are in the root `AGENTS.md`. This file holds only what is
easy to break without noticing; how a feature works is in `docs/api.md` and the comments of the code.

## Adding an entity

Follow `src/profile-data`.

- It belongs to a user: `createdById` and an index `(createdById, updatedAt desc, id desc)`. What a company shares (item 6 of
  `docs/roadmap.md`) also has `organizationId`, empty for an individual, and is reached through a policy such as
  `ProfileAccess`.
- Routes live under `api/...` with `@UseGuards(CommonJwtAuthGuard)` and take the user from `@CurrentUserId()`. Every query
  filters by it; a record of another user gets 404.
- Creating a record that needs no other record of the user starts its transaction with `UsersService.lockActive`: it refuses
  (401) a deleted user, whose access token stays valid for up to 15 minutes.
- Add it to `UsersService.deleteUserData`, which runs in the transaction that deletes the account and must stay safe to repeat.
- What the user wrote themselves also goes into the file "Download my data": whole records page by page in `src/my-data`, in the
  order of their ids, so that an edit meanwhile neither hides nor repeats one.
- Lists are paged with `src/pagination/pagination.ts` and return summaries: select only the fields a list shows.
- `PrismaService` comes from the global `PrismaModule`: do not list it in `providers`.

Accounts, sign-in and plans are in `src/auth`, with an `AGENTS.md` of their own; it was a service until December 2026. The table of
accounts is `Account`; `User` is what the rest of `api` keeps of the same person, under the same id. Import from it only what
`src/auth/index.ts` exports.

## Texts of clients

`StorableTextPipe` (`src/storable-text.ts`) takes out of every body and query what Postgres refuses to store: NUL and halves
of emoji, but for fields named `...password`, which are only hashed. A text that comes another way (a model, the name of a file) goes through `storableText`.

## Limits

- What a user may do is asked of `Entitlements` (`src/entitlements`) only, never of a plan or a constant. A refusal is a
  `LimitReachedException`.
- What each plan allows is in `plans.ts`. A later plan of `INDIVIDUAL_PLANS` must allow nothing less than the one before:
  of several plans an account has the last one counts. `AccountPlansService` of `src/auth` alone decides who has
  which plan (`AccountPlan`, kept by `limitsId`), and `Entitlements` alone reads it for the limits; no job ends a plan, `heldPlans` looks at the clock. At the end nothing is deleted.
- `COMPANY_PLANS` are the same for companies, all whose people have the plan of the company. Its owner has the same `limitsId`, so
  plans of both kinds may stand under it: `heldPlans` reads one kind and leaves the other out.
- `COMPANY_PLANS.FREE` is what a company has without a plan or after its end. Its paid calls are one for each of its 5 employees,
  little more than a person has on Free: with more, anyone could make a company to get them.
- The names of people in the profiles of an individual have a limit too (`names`), once everybody may make a company
  (`COMPANIES_ENABLED=true`): resumes of
  many people belong to a company. It counts the different `basics.name` after a change (`withinNames`) and refuses only a new one,
  so an account above the limit goes on with its names. `assertMayPrintName` keeps prints of unsaved resumes to it.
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
- Every way to add a profile goes through `insert` of `ProfileDataService`, which checks the limits; only the copies for a client
  (`ChosenProfilesService.duplicate`) are made in SQL: a new column of a profile that a copy keeps goes into both. Every other way to change
  the `content` of an individual goes through `Entitlements.withinNames`, after `UsersService.lockActive`.
- `PATCH` checks `updatedAt`, writes and returns in one statement: never read the record back separately. Keep the column
  at `TIMESTAMP(3)`, as it is compared exactly. A client that sends `content` must send `updatedAt`.
- `look` (the template and its settings) belongs to the profile and is saved with it; links that follow it show it to readers.
  One look for many (`ChosenProfilesService`) leaves each its language. It is null until one is saved, a template the renderer does not know is refused, and a change of it alone is told to no employee.
- `project` is the user's own note: never part of the resume, never copied to a duplicate. In a company it names the client.
- `isMain` is a mark of the managers of a company, never copied. It is no change of the profile: `updatedAt` stays. Grouped by
  `project`, the main ones are a group of their own (`MAIN_KEY`).
- A new text field of the document goes into one of the lists of `replace-text.ts`, or into the unsearched fields of
  `replace-text.spec.ts`.
- The list is sorted and grouped by `profile-order.ts`. The workplace does the same in the browser for a list it has whole
  (`model/arrange.ts`): change both together, with the e2e test (`profile-list.e2e-spec.ts`) that checks the pages against Postgres.
  Alphabetical order uses the collation `natural_order`, which matches `Intl.Collator("en", { numeric: true })`.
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
- `GET` adds what the profiles name. A skill taken off the list keeps its row (`removedAt`) while a profile names it, so read
  the list with `removedAt: null`; so does a group, which also
  remembers its `formerNames`: resumes go on naming it so. All profiles of the account count, whoever they are of.
- A link that shows levels sends them to the renderer apart from the document (`levels-in-links.ts`), and its row gets a new
  `updatedAt` when one changes, as pages and PDFs of links are kept by it. The user's own previews and prints get them from the workplace.
- That list is only for individuals. In a company a level belongs to the `Employee` (`employee-skills.service.ts`): a manager
  sets it, an employee with an account proposes one (`proposedLevel`), which counts nowhere before a manager decides. A decision names
  the proposal the manager has seen (409 when it is another one by now). `EmployeeSkill` has a row only for a skill with either; the others are read
  from the profiles. An employee is told only of skills in the profiles shared with them, also when others have a level.

## My experience

- `src/experience`: all a person has done, one `Experience` for each individual. It is no `ProfileData` on purpose, so no list, limit,
  link, print or search of profiles can meet it. Resumes take copies of its entries, made in the workplace.
- Its document (`ExperienceContentDto`) is JSON Resume without `basics` and `skills`: whose history it is, is known, and
  skills are in the list, which also reads the `keywords` of the history. Never add a name or contacts: it is to be sent to a model.
- Its entries have the limits of a profile, so whatever it holds fits into a resume.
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
- A profile given to another employee is `INTERNAL` again unless the same request says otherwise.
  A `visibility` comes with the `employeeId` it is for, or another manager's choice could be shared by mistake.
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
- `base` is a copy, as a profile keeps no earlier versions. It and an accepted text are emptied by the decision, so
  a profile takes at most three times its size.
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

- Every way to change the `content` of a profile of a company, or to share it, calls `tellEmployees` under `lockCompany`, in the
  same transaction unless that would hold the lock for long (find and replace). They are told of the profiles they see and of
  no other, and not of a change of the title or the `project` alone.
- `src/notifications`: `notify` replaces what was told of the same kind about the same profile, so the table needs no
  clean-up. A new kind goes into `NotificationType` one release before anything writes it: the containers of the previous
  release, which run during a deploy, fail to read a kind they do not know. A row holds no text and no name. The list leaves out what the user may no longer see (`ProfileAccess.readable`).

## Search of people

- `src/people`: managers of a company find its people by technologies, a job title, a language and any text. Postgres picks the profiles
  (`people-query.ts`), the code counts the years and judges the level. A technology is matched by one regular expression that Postgres and
  JavaScript must read the same (`skillPattern`); spellings of one name go into `SPELLINGS`.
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
- With `onNamedResumes` the brand stands above the resumes that name the person too (`brandOfNamed`). The workplace adds it to
  previews and prints by itself (`namedBrand` of `useCompany`), as these take the whole request from it.

## Look of a company

- `Organization.look` (`company-look.service.ts`) is copied into a new profile that comes without a look (`insert`), however it is
  made. Profiles there are change only when the owner applies it; a change of it alone reaches nobody.
- The language of a look given this way or to many profiles is only a start: the one chosen before, else that of the text
  (`languageOfText`), else that of the look.

## Offers to clients

- `src/offers`: a company offers people for a project on one page. An offer belongs to the company and stays when its maker leaves.
- `OfferPerson.content` is a copy of the profile, renewed only when a manager asks for it: never read `ProfileData.content` for what a
  client sees. Deleting the profile takes the person out of all offers.
- Pages and PDFs of a person are kept by `OfferPerson.version`: raise it in every change of what the resume shows.
- `clientName` is a note of the company: no answer to a reader may hold it. Texts about a person are stored as written, and may
  name them: cut them with `anonymize` before a reader gets them.
- Ask `whoAnswers` and `UsersService.blockedAmong` on each request of a reader: an admin may have stopped the owner or the maker.
- Copies take room, so a company has a limit of offers (`offers`), an offer one of people, and all copies of a company
  `OFFER_RESUMES_MAX_BYTES`.
- Whoever changes an offer holds `lockCompany`.
- Clients get an offer only through `OpenOffers`, on each request: closed, over, blocked and empty ones are the same 404, a draft is
  for managers of the company. Pages and PDFs go the way of shared resumes (`OpenResume`): both have the same queues and
  limits, and what is made is counted to the owner of the company, as its other managers may leave.
- "Download all" is a ZIP written while it is sent (`archiveOf`): never store one. `SharedPrintQueue.cleanUp` deletes the PDFs of offers that
  are over and of earlier versions.

## Settings of a template

- `ResumeSettingsDto` has the same rules as the renderer's `RenderSettingsDto`: change both together.
- Templates live in the renderer only. A link asks it whether the `templateId` exists before storing it; preferences
  store any id of the right form.

## Links to resumes

- `src/resume-links`: `ResumeLinksService` is for the owner, `SharedResumesService` for readers. Managers of a company answer for the
  links to all its profiles together: take the filter from `ProfileAccess.links`. The routes under
  `/api/shared-resumes/:code` and `/api/shared-offers/:code` work without an account, as only the counts of the site do besides
  them, so they are limited by IP address.
- `isShared` of the profile list and `POST /api/resume-links/of-profiles` answer about links without a list of them. The list is
  paged and searched here: no client may need all links at once.
- A link may have a name (`handles.ts`): `/r/<handle>/<name>`, where the handle is of the user, or of the company, and never
  changes. The routes for readers take `<handle>~<name>` in the place of the code (`linkAt`). A name can be guessed and
  the code cannot, so only the owner gives one, and nothing a reader gets may tell the code to who has the name.
  The handle of a deleted owner is kept as a hash without an owner (`retired-handles.ts` of `src/auth`), so that old
  addresses never open the resumes of a namesake.
- What a link looks like is asked of `lookOf` only: a link with `followsProfile` has the look of its profile, others one of their
  own. A change of `templateId` or `settings` that says nothing of `followsProfile` makes it false, as a tab opened before that
  field existed sends.
- Readers get the profile as it was last saved, so every way to change `ProfileData.content` or `look` changes what they see: the
  workplace must warn the owner before it. What the owner hides is cut from it by `withoutHidden` before the renderer sees
  it: a new part goes into `HIDEABLE_PARTS` and there.
- The answer is JSON with the document inside, not HTML: opened by its address, a page of a stranger would run on our origin.
- `SharedPages` and `SharedCards` keep made pages, preview texts and pictures in memory by the versions (`updatedAt`) of the link and its profile. A closed link must
  stop working at once: read the link on every request and after every wait before answering with its page, and let no
  browser or proxy keep the answer (`no-store`). The privacy policy names `PAGE_KEPT_MS`.
- A page that is not made yet waits in `PageQueue`, so strangers cannot take the renderer away from users
  (`PAGES_AT_ONCE`). The line is in the table `PageTicket`, not in `Job`, as readers have no account: a ticket of the
  reader's tab holds the place over a reload and a deploy. The process that has the request of the reader makes the page,
  so nobody waits for a reader who is away, and one who does not come back within `AWAY_MS` loses the place. Every wait
  must end below the 60 s of the gateway. The SQL is tested in `test/page-queue.e2e-spec.ts`.
- Readers may download a PDF: `SharedPrintQueue` prints a version of a link once for all of them, one at a time in all
  containers. The job goes with its link (foreign key), a PDF of an earlier version within a minute (`cleanUp`), others
  after `SHARED_PDF_KEPT_MS`, which the privacy policy names. The limit `sharedPrints` is only against owners who change a
  profile to have it printed again and again: it is counted by owner, failures too, and the reader gets a 403 with
  `PDF_LIMIT_REACHED` and no numbers.
- `SharedPreviewsService` gives messengers the texts (`link-preview.ts`) and the picture of a link preview: of links open to
  anyone only, even to a signed-in reader, never contacts, and nothing the page does not show. Messengers keep what they
  got, so the address of the picture names the version. The privacy policy lists what a preview holds.
- An admin blocks a user (`User.sharingBlockedAt`), not a link. Every way to show a shared resume must ask `OpenLinks` on
  each request, and a reader gets the same 404 as for a closed link. The block is also kept under the `limitsId`: ask
  `UsersService.isSharingBlocked`, not the user's row, whether the owner may share.

## Counts of the site

- `src/site-counts` holds totals by day (UTC): visits by source and openings of the sign-up form. The privacy policy says
  exactly this: no row, column or log may tell about a visitor, a resume or a page. A new event or source goes into the
  lists of `site-events.ts`, which also bound the rows of a day, and into the policy when it tells something new.
- The browser decides what a visit is and names its source (`@repo/api-client/site-counts`), so that no address of
  a page or of a referrer is sent. Pages are kept by caches: a count on the server would miss them.
- `src/product-steps` answers the page of the admin in `src/auth` with totals only: how many of the given accounts took a step.
- Visits are not people: nothing recognizes who comes again. Say so wherever the numbers are shown.

## Printing

- Every print goes through the queue: `PrintQueue` counts it (`prints`) and holds it in the table `Job`, `PrintWorker` asks
  the renderer with `RENDERER_KEY`, never with the token of the user, which may run out first. A print that gives no PDF
  is given back. The renderer validates the request: do not repeat its DTO here.
- A waiting print belongs to an open page: `PrintsService.wait` keeps it (`Job.keptUntil`), and after `AWAY_MS` without a
  request it is given up and given back. A new way to wait must call `PrintQueue.keep` too. A running print always ends.
  `secondsLeft` counts the queue: ask it once for an answer, not in a loop.
- A user has at most `USER_PRINTS_MAX` prints that wait or run; there is no limit for all users together.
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

## Reading resume files

- A file goes through the queue: `ParseQueue` holds the state, `ParseWorker` reads (see Queues).
- Owners take turns (`ParseQueue.claim`): a person has one file, a company many (`Job.organizationId`), and whoever was served
  longest ago is next, with at most `OWNER_READS` files at once. Files of a company are not the import of who sent them:
  every query of the latter says `organizationId: null`. They stay when the sender's account is deleted.
- A busy model (`ModelBusyError`: 429, 5xx, no connection) costs a file no attempt: `ParseQueue.postpone` puts it back for
  as long as the API asks. The client of the model does not retry by itself, as that would use up `READ_TIMEOUT_MS`.
- The file is deleted when the job ends. The privacy policy promises it and the 7 days of a draft (`RESULT_KEPT_MS`).
- `src/resume-import` logs nothing of a file, its name or its text. Only `ResumeExtractor` knows the model's provider.
- Without `ANTHROPIC_API_KEY` the feature is off; the server gets the key only once the privacy policy names Anthropic.
- `EXTRACTION_PARTS` have only fields of `JsonResumeDto`, all required (the API limits optional ones). After changing
  them, read a file with the real API: it refuses a format that is too large, and no test shows it. The model's
  values are not validated here: the client repairs them as it does for an imported document, and saving validates.
- The model takes no DOCX, so `docx/docx-text.ts` takes the text out and only that is sent, with the addresses of links and
  the layout told by a few marks (`DOCX_NOTE`). The file is a stranger's: what is unpacked, the entries, the nesting and the
  length of the text are bounded, and nothing in it is opened or loaded. Errors of the reading are not passed on, as they may
  quote the file. No LibreOffice: the server has no memory for it.
- A file is known by its content (`kindOf`), at the upload and again in the worker, as `Job` does not store the kind.
- Of a PDF the model reads the page, not the links under it, and loses a hyphen where a narrow column breaks an address (the PDF of a
  LinkedIn profile). `withLinksOfFile` puts it back from the links the file keeps uncompressed.
- `RESUME_FILE_MAX_BYTES` has its counterparts in both gateway configs. `READ_TIMEOUT_MS` must stay below `LEASE_SECONDS`
  and `stop_grace_period` of `deploy/docker-compose.yml`.

## Many files of a company

- `src/resume-uploads`: each file is a request and a `PARSE` job of its own with the `organizationId`; there is no record of a
  batch. JSON is stored as read at once and costs nothing. All managers of the company work on one list.
- A profile is made only by `UploadsService.confirm`, in one transaction with taking the job away and adding the employee, so a
  refusal changes nothing and two managers cannot use one file twice.
- Nothing deletes these files for room, so they are limited: by number and size for a company, by size for all of them.
  `COMPANY_SERVICE_READS` leaves a part of the readings of a day to people.

## Asking a language model

The rules and their reasons are in `docs/roadmap/requests-to-a-language-model.md`.

- The answer is JSON enforced by a schema (`output_config.format`), all fields required, and holds only what is new:
  never a whole resume that `api` already has. Check in code what the schema cannot.
- Describe a profile to the model as JSON Resume v1.0.0 plus our additions (see Profiles); do not send its types.
- Texts of users and files go into the user message as data, never into the system prompt.
- Wrap every call of the API in `tellingUnpaid` (`src/language-model`) and end its job with `failUnpaid` on `UnpaidModelError`: the
  owner gets a report that names the reason, and nobody loses an attempt while the model is not paid for.
- `src/tailoring`: `profileForModel` lists the sections a model may see, so a new field with personal data must be cut
  there. An edit reaches the user only through `checkAnswer`: a new kind of edit needs its checks there first.
  After changing the prompt, the schema or the model run `pnpm --filter api compare:tailoring` (the real, paid API) and read
  the edits it writes to a file: no test shows a worse answer.
- A vacancy goes through the queue: `TailorQueue` holds the state, `TailorWorker` asks the model (see Queues). The profile and the wishes
  (`Job.input`) are deleted when the job ends, the edits after `RESULT_KEPT_MS`, with their profile, or when the next ones
  for it are asked for. `src/tailoring` logs nothing of a vacancy, a profile or an edit.
- A manager of a company asks for up to `TAILORINGS_MAX` profiles at once (`/api/company/tailorings`): one job and one AI action for
  each, all or none, up to `COMPANY_SERVICE_TAILORINGS` of the day. `claimOldest` lets users take turns, so many jobs of one user
  hold up nobody.
- An employee tailors a profile they may propose changes of (`ProfileAccess.tailorable`) when the owner offers it
  (`Organization.employeeTailorings`) and the company has a paid plan: ask `Entitlements.mayTailor`. A use counts in three
  counters, of the company, of all its employees (at most half) and of the employee, so `Job.shareOfId` must be stored with
  whatever is paid by `spend`, or a failure gives only the first back. The profile never changes: the workplace saves the result
  as a draft (`src/profile-drafts`). Managers see how often it was used, never a vacancy.
- `WordingQueue` words what a person says about requirements their profile lacks: one job for each tailoring (`Job.tailoringId`),
  paid by it, so it spends only the cap of the service, and `aiAttempts` when asked for again after a failure. A text reaches
  the user only through `checkWording`.
- `LetterQueue` writes cover letters, each one AI action, for who may edit the profile (no employees). `checkLetter` drops a sentence
  about the person with a number or a name of the vacancy that its evidence lacks (a name may be anywhere in
  the entry of the evidence), and those after it that `followsOn` marks as unclear without it. Here the notes (`wishes`) are a source of facts
  too, for the sentences the model marks with `fromNotes`. The name is added by `api` and never sent. Several letters stay
  with a profile for `LETTER_KEPT_MS`, which the privacy policy names.
- `src/vacancies`: `keepVacancy` stores a vacancy in the transaction that ends its job as done, once for each user and text, until
  the user deletes it; the privacy policy says so. Only its user reads it: never show one to a manager or to another employee.
  Take the jobs before the vacancies, as the end of a job locks both in this order.
- Every other paid use of a model spends `aiActions`, `aiAttempts` and a cap of the whole service (`SERVICE_TAILORINGS`), in the
  transaction that adds the job. `TAILOR_TIMEOUT_MS` must stay below `LEASE_SECONDS` of `TailorQueue` and
  `stop_grace_period` of `deploy/docker-compose.yml`.
- Without `ANTHROPIC_API_KEY` tailoring is off. The workplace follows `enabled` of the status, never a value of its build.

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
