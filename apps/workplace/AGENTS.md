# apps/workplace

The signed-in app (Vite + React, served under `/workplace`). Repository-wide rules are in the root `AGENTS.md`. This file
holds only what is easy to break without noticing; how a feature works is in the comments of its code.

## UI

- Profiles and resumes use Mantine and `@dnd-kit`; other pages use shadcn components from `@repo/ui`.
  Menus and other floating parts are always Mantine's: those of `@base-ui/react` bring a second library of the same kind
  into the main bundle.
- The colours, the font and the sign are those of the site: `@repo/ui` (`styles.css`, `logo.tsx`), and `theme.ts` gives them to
  Mantine. Change them there, in both, and use no colour of your own.
- The yellow of the highlighter (`bg-marker`) means "changed for you", as on the site: warnings beside such texts are orange.
- One filled button on a screen: the main action. What is selected is pale teal, never the grey of a disabled button.
- Every page must work on a 375 px phone. Mantine's breakpoints differ from Tailwind's: when one layout switches at a
  breakpoint, show and hide all its parts with the same system's classes.
- The upper part of a phone's screen is for the content: the menu row is hidden in the profile editor, and signing out is on
  the account page. Buttons people tap often are at least 40px tall there (`pointer-coarse:`).
- No text field below 16px on phones, or iOS Safari zooms the page in: no `size="xs"` or `"sm"` in Mantine, and `Input`
  of `@repo/ui` instead of a styled `<input>`.
- The version at the bottom (`v109`) is the number of the last merged pull request: CI reads it from the squash commit's
  title and passes it to the image as `VITE_APP_VERSION`. Other builds show `dev`.
- A `DndContext` gets `accessibility={useDragAccessibility(...)}` (`features/sortable`): the texts dnd-kit has for screen
  readers are in English only and name items by their ids.
- Take `Modal` and `Drawer` from `features/windows`, not from Mantine: Escape closes only the last opened window. ESLint checks it.
- Every page names its browser tab with `usePageTitle`.
- The list of profiles has three controls beside its title, and no more: `NewProfileMenu` for every way to add a profile,
  the button that starts a choice and `ListMenu` for the order. The only extra button is the reading of a PDF while it goes
  on or waits to be saved. Below are a search, once there are more than a few profiles, and in a company the employee whose
  profiles are shown.
- What is done with several profiles never starts with all of them: they are chosen in the list (`useProfileChoice`,
  `?choose=any`), and the bar offers the actions. A new action goes into `CHOICES` with the most it takes and whom it fits. It
  goes on in a window or on its own page with their ids in the state of the address; that page opened without ids leads back
  to the choice (`choicePath`), where its action comes first.
- Where an action makes sense for several items of a list, selection comes first (`features/lists`): `SelectButton` beside the
  search shows the boxes, a search or a filter keeps what is selected, and `SelectionBar` has the actions with how many of
  the selected each fits. The box over the list takes all that was found. Nothing is deleted for several items at once.
  A list that is there only to choose from has its boxes always, and `SelectFound` above it.
- Several resumes at once are shown in a `ResumeStrip`: a row that scrolls sideways and makes the pages of a resume only when
  they are near.
- A plain list section of the profile editor is an entry of `LIST_SECTIONS` (`sections/definitions.ts`), not a new file.
  Their order there is the way through the editor: what every resume needs comes first. The page orders them by its template.
- A new blank profile opens with the guide (`features/profile-guide`, `?guide=<step>`): the sections every resume needs, one
  at a time, then the finished page. A step opens with a blank entry, which `withoutBlankEntries` keeps out of what is saved
  and shown. It is only for profiles of one's own (`owns`), and "Show all sections" leaves it for the form.
- The menu of sections (`section-nav.tsx`) lists the sections the resume has, then those to add. Blank entries do not make
  a section (`hasSection`). It has the same rows on phones, in a panel from the bottom, with "+" always in sight there.
- What a page asks the api for again and again rests while the tab is hidden: `refetchInterval` of a query with
  `refetchOnWindowFocus: "always"` (`whileVisible`), or `useAsking` (`features/waiting`) where the state is no query. Only a print and a shared
  page must be asked for all the time, or they lose their place.
- Whatever goes on after its page is closed (the reading of files, edits for a vacancy) is a line of the menu on every other page,
  and tells there when it is over: `features/waiting-results`, `GET /api/waiting-results`. A new kind of such work goes
  there, and its text names the place where the result waits, never only "here". Edits are told about until a page has
  shown how they ended (`useSeen`).
- What a page reads from the api goes through TanStack Query, not through `useEffect` with `useState`: a `queryOptions` beside
  the feature, shared by all who read the same thing (`features/skills/skills-query.ts`). The defaults are in
  `features/queries`. A change that answers with the new state puts it there with `putQueryData`, which drops an older answer
  on its way; `fetchAnew` asks again after a change. What starts a form or must not change under the user has `gcTime: 0`.
  Not for what the user is editing: the profile form, its drafts and its saving, and the edits for a vacancy (`profile-tailor.tsx`),
  keep a state of their own. What `modals` opens and the pages `AuthGuard` shows by itself (`join.tsx`, `invitation.tsx`) are outside the provider.
- What a button or a form sends goes through `useMutation`, not through a `busy` flag with `try`/`finally`: `isPending` for the
  button, `error` or `onError` for the text of a refusal, `onSuccess` for what follows. Two actions that must not run
  together are two mutations; a window that must stay open finds them by a `mutationKey` (`EMPLOYEE_CHANGE`). By hand only where there is no provider, and in the savings named above.
- A form of several fields is `useForm` of React Hook Form with `register`, not a `useState` for each: rules go into `validate`,
  a refusal of the api into `setError`, `root` for one that belongs to no field. `register` finds a field by the `name` in the
  page, so call it as password managers expect (`new-password`) and do not override `name`.
  A `NumberInput`, a select and our own fields go through `Controller`: `register` may miss the first value of a select. One field needs no form
  library, and the profile editor has a state of its own.
- Lists of api records use `useInfiniteList` and `LoadMore`; its key names all that `fetchPage` depends on.
  What is asked while the user types passes the `signal` of the query on: every method of the API client takes one last. Their items are summaries: load the whole record by id where
  it is needed, and after a change update the shown items with `update` instead of loading the list again.
- A record is chosen in a dropdown with `PagedSelect` (`features/lists`), which asks the server for pages and lets it search.
  Nothing new may count on having a whole list: names, counts and matches of records come from the api. A mark on a card
  is a field of its record (`isShared`, `editsReady`), never looked up in another list, and what it opens is asked for
  then. What changes while the list is open is shown with `markProfile`. "Select all" asks the api who all are
  (`useSelectAll`), it does not load the pages.
- Ordinary users must not notice that admin pages exist, and nothing they download may name an address or a text of them.
  All of it is in lazy chunks only an admin downloads (`useAuth().isAdmin`): the switch in the shell
  (`features/admin/admin-switch.tsx`), the routes with a menu of their own in place of the user's (`admin-routes.tsx`,
  `admin-shell.tsx`), each page, the texts (`features/admin/locales`, read with `useAdminT`) and `AdminService` of the API
  client. Import none of these from the rest of the app. For the others `/admin/...` acts as any unknown address
  (`routes.spec.tsx`). The server decides who sees the data; a 403 sends to the profiles. A new page goes into
  `ADMIN_SECTIONS` (`admin-sections.ts`); one where something waits for an answer also into `waiting.ts`.
- What both menus share is in `components/shell-frame.tsx`. What must outlive a change between them, such as a PDF being
  made, belongs in `App.tsx`, not in `WorkplaceShell`.
- Rare tools are given to single accounts by an admin (`useAuth().features`, "Admin" in `apps/api/src/auth/AGENTS.md`); being an admin
  gives none. Such a tool is a lazy module of its own with its own texts, and who was not given it downloads nothing of it.
- JSON of a profile (import, export, the editor behind `</>`, files of a company) is such a tool, as most people do not know the
  format: `features/profile-json`, reached only through `useJsonTools`, which is undefined for the others. Do not name JSON in
  what they see. Everybody has "Download my data" on the account page (`features/account/my-data.ts`), which the privacy
  policy and the terms promise. It reads whole records page by page from `src/my-data` of `api`, never one by one: a manager
  gets every profile of the company.
- Chunks are named by their hash alone (`vite.config.ts`): the main bundle lists them, and a name would tell what is inside.
- The feedback button (`features/feedback`) sits over the bottom right corner of every page: keep controls out of it (the
  sticky bar of `profile-replace.tsx` leaves it room). `feedbackPageOf` sends the page without ids and without anything
  typed: a new query parameter goes into `SHOWN` only when it names a part of the page.

## Preferences

- What the user chose for the look of the app (the arrangement of the profile list, the last template and print settings,
  the language) is kept by the api, not in `localStorage`, so it is the same on every device: `features/preferences`.
  `AuthGuard` loads it next to `/me` before any page opens, so a page reads it with `preferenceOf` at once, without a
  request of its own.
- A new preference is a part of `Preferences` and of the api's `UpdatePreferencesDto`. Check what is read back value by
  value (`parsePrintChoice`): the renderer and the api reject unknown ones.

## Audiences

- Code only for companies lives in `features/company`, later perhaps recruiters in `features/recruiting`; what they share
  stays outside of both. They do not import each other: ESLint checks it (`AUDIENCES` of `eslint.config.js`).
- Whether companies are on, and the company of the user, comes from `useCompany`: until it answers `enabled`, nothing in the
  interface may mention them. What only an owner is told (such as that deleting the account deletes the company) depends
  on its `role`; the pages for employees and their profiles are for who `manages`. The status is loaded
  once, by `CompanyProvider`, so read it with `useCompany`. The app never has all employees: one is
  asked for by id (`useEmployee`), whether there are any with `useHasEmployees`, their numbers with `useEmployeeCounts`. After a change call
  `useEmployeesChanged`. Whom a file or a resume may be of is found
  with `useAlike`: while `isCompared` is false, nobody may be taken for a new employee. The answer may be
  missing or out of date: before what cannot be undone, `reload` it and wait for `done`.
- An employee without the permission to manage reads the profiles the company shares with them: whatever adds or changes a profile,
  or opens a link to one, is offered only with `mayEdit` of `useCompany`, and its pages go under `EditorRoutes`.
- The exception is the editor (`profiles/:id`, under `KnownRole`): with `employeeAccess` `EDIT` the employee changes a copy of
  their own there (`features/company/working-copy.ts`) and proposes it. The profile itself never changes from it, so nothing
  in the editor may print, share or save elsewhere what the company has not accepted: hide such an action when `proposes`.
- The same editor under `profiles/offered/:id` (`offers`) edits a new profile the employee offers the company
  (`features/company/offered-profiles.ts`). What only a profile of the company can do is offered there with `owns`.
- An employee opens `profiles/:id/tailor` of a profile they may propose changes of when the owner offers it: the api says so
  with `enabled`. There the result is saved only as an offered profile, and nothing offers them a plan (`mayEdit`).
- A manager decides on the review page (`profiles/:id/review`) about the two versions on the screen: after a 409 show the
  latest ones, never resend. What accepting would undo of the company's later changes is marked (`undoes` of `revision-diff.ts`).
- While such a page (also `profiles/offered/:id/review`) is open, `useReviewHold` keeps the employee from changing what is on
  it, and their editor is `inert` with `underReview`. A page nobody touches lets go. The changes and the whole resume, with the
  changes marked on it (`revision-marks.ts`), are in `ReviewPanes`: compare and render the same `comparedResume`, as the marks count its entries.
- The bell (`notification-bell.tsx`) is only for accounts of a company. A new kind of notification needs a text in
  `company.bell.types` and an address in `targetOf`.
- Levels of skills of employees (`features/company/skill-levels`) are one window for managers, who set and approve them, and for
  employees, who propose them. A decision sends the proposal that is on the screen; after a 409 show the list anew.
- Over the list of employees stand only "Find by skills", "Add employee" and `OtherWaysMenu`, where a new way to add goes, and one
  row with the search. A setting for all employees is a line beside their number that opens a window.
- An employee comes with the `status` of their account; its emails and the invitation are told only to the owner. `/api/auth` makes, stops and
  deletes accounts. An employee with an account is deleted through `/api/auth`.
- Several employees are invited one request after another (`inviteAll`), which stops at a limit of the day; those left stay
  "Not invited", so the button of the list goes on with them. Nobody is invited by adding alone: the owner ticks it. A manager
  who is not the owner sees only who has an account (`noAccount`).
- An invitation of a company (`pages/join.tsx`) opens outside of the app also for who is signed in, and accepting it starts
  the app anew, as the account changes. Its code is after `#`: never put it into a request's address. What it warns
  of is promised by the privacy policy and the terms: change them together.
- Whose resume a profile of a company is (`employee`) leads its name in every list, before the title: name a profile with
  `ProfileHeading` or `profileHeading`. Whatever
  copies a profile keeps its `employeeId`.
- The search of people (`features/company/people`) keeps what was asked in the address of its page, so "back" from a profile leads to the
  same people. A new part of the search goes through `readSearch` and `writeSearch`, which drop what the api would refuse.
  Only the profile that fits best of each person can be chosen for an offer.
- The table that compares employees (`features/company/comparison`) keeps who and what in its address (`comparisonAddress`), by ids and never
  by names. A level nobody has set is said in words, never shown as a low one, and a proposed one stands apart from the approved.
- Many resumes of a company (`features/company/uploads`) are one list for all its managers, kept by the api: another manager
  may decide on a file at any time (404: load the list again). Files go one request each, so a refused one stops no other
  (`sender.ts`). Whose resume it is, is only suggested (`@repo/same-person`, names in Latin and Cyrillic letters): with
  several candidates nobody is, and nothing is saved before the manager confirms. The email of a resume never becomes the
  work email of an employee.
- An employee is made of a profile that has none in `features/company/from-profiles`. There the email of the resume is put into the
  field, as the manager sees it before anything is saved. Who is alike is offered first, and the link is saved at once: the
  editor goes on with the new version only when the api says that it has missed no other (`before`).
  For many profiles (`/employees/from-profiles`) every person is a row (`rowsOf`): with several employees who are alike none is suggested and the
  row is not ticked, and an email somebody has already is refused in the row, as the api would link the profiles to them.
- The import of employees (`features/company/import`) reads the CSV file in the browser and sends only the people the manager
  ticked, all in one request. The api leaves out known emails alone, so what is only alike (`similar`) must be shown and is
  never ticked for the manager.
- Offers to clients (`features/company/offers`) hold copies of profiles: a change of a profile reaches the client only by
  `renewResume`, which the page offers when `profileChanged`. Each change answers with the whole offer (`useOffer`), and
  they are sent one after another. The page of the client is of the site: a draft is previewed there under `#draft`.
- A new offer starts with the look the user chose last: it shows several profiles, so it follows none of them.
- The one exception is `company` of `GET /api/plan`: it is true only for an account that has a company, so its texts show
  even while companies are off. The limits are the company's then too, and hiding that would offer plans that do not help.

- Anonymous resumes (`use-anonymous-resume.ts`) are cut by the api only, the same for the pages, the PDF and readers of a link:
  never cut one in the browser. Until the answer is there show nothing instead, and print only what is `latest`. Wherever
  one is shown or shared, `CheckNames` tells the user to look for names left in the texts. Its file is named by
  `anonymousPdfName`: the title of a profile may name the person.

## Errors

- Errors of rendering reach `onCaughtError` / `onUncaughtError` of the root (`main.tsx`), the rest the `window`
  listeners of `installErrorReports`; both report through `reportError` of `features/error-reports`. Failed requests are
  not reported here: the services report theirs. The exception is a print (`printFailureOf`): one that got no answer, or
  one from the gateway, is reported as `print`.
- A part of a page that may fail on its own (the preview, the JSON editor) sits in a `SectionErrorBoundary`, so the rest
  of the page and its unsaved edits stay.
- Every page is lazy (`routes.tsx`), so that the sign-in form does not wait for them: do not import a page elsewhere. It is
  `lazy(() => loadPage(() => import(...)))` (`features/lazy-pages`): a tab left open over a deploy asks for
  a file that is gone, and `loadPage` reloads the app once. A lazy part of a page handles its own failure, without a reload.
- The Content-Security-Policy of the app is in `nginx.conf`, so `pnpm dev` has none. What the app loads from a new place
  (a site, a worker, an inline script) goes into it; the browser tests fail on any violation.

## Limits and plans

- A refusal for a limit that a paid plan raises (`profiles`, `parses`, `prints`, `employees`, `managers`) opens the plans with `usePlanOffer`
  (`features/plans`), with the reason. Limits that protect the service (attempts a day, all files of the day, prints an
  hour) stay plain messages: no plan lifts them.
- The limit of different names (`names`) is no limit of a plan: `useNameLimit` (`features/name-limit`) tells that a personal
  account is for one person and leads to company accounts. Whatever saves the content of a profile or prints it handles
  `nameLimitOf`, and keeps what the user has typed.
- Links are deleted with a save only by `closeLinks` of the `PATCH`: a request of its own would lose them for a save that is refused.
- The account page (`AccountPlan`) shows the plan, its end and what is left, as `GET /api/plan` answers; the numbers of the
  limits come from there, never from the code. The window with the plans offers none the user already has (`hasPlan`),
  and the page names the requests that wait (`openRequests`).
- The limits of a company (`company` of `GET /api/plan`) are raised only by plans of companies, whose prices are without VAT:
  never show plans of the other kind, nor any while it is not known whose limits they are. An employee who only reads is offered none.
- An invitation to a plan (`pages/invitation.tsx`) opens at its own address also for a visitor, before the forms, which lead
  back to it by `state.from`. It lists what the plan gives today (`invitationFeatures`), not what is promised for the day
  it is sold.
- `NewPlanProvider` tells once about a plan given by an admin or by an invitation (`newPlans` of `/api/auth/me`), when the app
  opens or right after accepting. It shows only a plan that already counts in the api (`newPlanToShow`).
- What plans of companies allow, for who has none yet, is in `features/plans/model/company-plans.ts`: the numbers of
  `COMPANY_PLANS` of the api, changed together with them.
- What is left of `prints` is shown only when it runs low (`allowanceLevel`), so it does not put people off trying; of
  `parses`, which are few, always.

## Languages, icons and link previews

- `linkPreview` of `src/locales/*.json` equals `meta.home` of `apps/web/locales/*.json`: change both together.
- One dictionary is downloaded at a time (`src/locales/load-dictionary.ts`): import `src/locales/*.json` statically only in
  specs and the Vite config, or everyone gets it with the main file. `setLocale` loads the texts, then changes the
  language, so it is a promise that may fail or take long: `chooseLanguage` keeps a choice before that, `LanguagePicker`
  offers another try without a reload (it would lose what is typed into the form), and `StartFailedPage`, with texts of its
  own (`start-failed.json`), does when the app opens.
- A new language also needs an entry in `PAGES` of `localized-pages.ts` and in the `map` of `nginx.conf`.
- Addresses of the app name no language, so a shared link opens in the language of its reader: that of the account, and
  before the sign-in that of the site's link, then of the browser (`src/language.ts`). The site links to
  `/ru/workplace/...`: `openInterface` takes the language out of the address and keeps it in `sessionStorage`, only for
  a reload of the form. There is no cookie with a language.
- The account gets the language a person picked, here or on the sign-in form. One without a language gets that of the form
  with the first sign-in (`loadPreferences`). The language of a link must never replace the one an account has.
- A link to the home page is `homeAddress(locale)`: the site does not know the account, so the address names the
  language when it is not the one the site would show by itself.
- The language changes in place, without a reload: a text kept in state, not made while rendering, stays in the old one.
- `applyLanguage` sets `Accept-Language` of every axios request to the language of the interface: `api` writes its
  emails in it.
- Icons are files of `apps/web`. After changing one, raise `ICONS_VERSION` in `localized-pages.ts`.

## Forms and saving

- A page with a form calls `useUnsavedChanges(dirty)`; do not add a question of your own to a button that navigates. After
  a save that navigates, mark the page saved inside `flushSync` first. An action that drops the page without a
  navigation (signing out) checks `mayLeave`.
- Unsaved changes of a profile are kept in the tab (`useDraft`, `sessionStorage`) and come back after a reload; they go
  when the editor is left. The privacy policy says so: change both together.
- Saving a profile sends the `updatedAt` it was loaded with. Never resend without it to get past a 409.
- A profile form stays editable while a save runs: the answer must not replace what was typed meanwhile.
- Password managers (`AuthCard` of `@repo/ui` and the forms of `/account`): a form with a password has the account's email
  before it, visible, with `autoComplete="username"`. Every field has a `name` and the exact `autoComplete`
  (`current-password`, `new-password`, `one-time-code`). Each step or mode of a form has its own `key`. While a request
  runs, fields are `readOnly`, never `disabled`.
- Signing in, signing up and resetting a password have addresses (`AUTH_PATHS` of `features/account/auth-pages.ts`): link to
  them. A page opened without a session shows the sign-in at its own address, never by a redirect, and opens there
  afterwards; a move to another form carries that address in `state.from`. Only a shared resume or an offer (`/r/<code>`, `/o/<code>`, pages of the
  site) comes to a form after `#` and goes on in `state.resume`: `sharedResumeOf` takes no other address, and nothing else
  may lead out of the app.
- "Continue with Google" (`features/account/google-sign-in.ts`) leaves the app for a page of `api`, which brings the person back to
  `/login?google=<outcome>`; `AuthGuard` then goes on with the place kept in the tab. The button shows only when `api` has a key, and
  never inside other apps, where Google refuses to sign in. Over a lost session it opens a new tab, as the page under it has
  unsaved changes.
- An account may have no password (`useAuth().noPassword`): a form that asks for the current one must first lead to `SetPasswordForm`.
- Only an answer means that nobody is signed in (`loadAccount`, `isSessionUnknown`): any other failure is an outage, and a
  sign-in form would tell a signed-in user that their session is gone.
- A session that ends over an open page is the business of `AuthGuard` alone (`onSessionLost`): it asks to sign in over the
  page, which stays with its unsaved changes. A page does nothing about a 401 of its own.
- `Captcha` of `@repo/ui` is mounted only in the sign-up form and, on the site, in the request of a company once somebody
  starts to fill it in: the privacy policy says Cloudflare's script loads nowhere else.

## Profiles

- Rows of a list have lasting keys (`followKeys`): an item is known by being the same object or text. Do not remount the form
  (`restartForm`) for a change of one entry, only when the whole document is replaced.
- Give a new field `fieldMark(path)` (`tagsMark` for tags): a refused save opens its card and puts the cursor in it (`target` of
  `ResumeFormProvider`). A field that finishes its text when it is left needs nothing more: `finishTyping` runs before a save.
- Remove an entry of a list only with `useRemoveEntry`: it offers "Undo" in both modes of the editor. Whatever replaces the whole
  document changes `replaced` of `ResumeFormProvider`, or an old "Undo" would put an entry into the new one.
- Limits and formats of a document come from the API's OpenAPI document (`pnpm api:generate`): do not copy them here. Only
  what OpenAPI cannot express goes into `EXTRA_FORMATS` (`model/validate.ts`).
- The list is sorted and grouped in the browser once it is loaded to its end; with more pages left, the api does it
  (`useArrangedProfiles`). Both give the same order: change `model/arrange.ts` and the api's `profile-order.ts` together.
- The title, the `project` and the job title are separate parts: never join them into the title. Titles may repeat.
- The title and the `project` are the user's private notes: they must not get into a PDF or its file name.
- Change the link between projects and work (`projects[].workId` = `work[].id`) only through `model/employer-projects.ts`:
  the API rejects repeated ids and links to nothing.
- Import never rejects a file for its values: `model/repair.ts` fixes or leaves them out and reports every change. Names
  other tools give to a field go into `ALIASES` (`model/aliases.ts`).
- `heic-to/csp` (never plain `heic-to`, which needs `unsafe-eval`) and `profile-json/json-editor.tsx` are large: import them only
  dynamically (types aside), or they land in the main bundle.

## My experience

`features/experience`, `pages/experience.tsx`, item 39 of `docs/roadmap.md`; the skills are its second tab.

- The history is edited with the form of a profile (`ResumeFormProvider`, `SectionNav` with `sections`), but it is no profile: it has no
  page, look, title or links. `EXPERIENCE_SECTIONS` (`model/sections.ts`) leaves out `basics` and `skills`, which the api refuses there.
- Entries go from one document into another only through `model/pick.ts`: `offersOf` tells what is missing, `addPicked` copies what was
  chosen, keeps projects at their job and says what found no room. The same entry is known by its name and date (`IDENTITY`): a new
  section needs a line there.
- "From my experience" of the editor (`from-experience.tsx`) copies into the resume and never back, and ticks nothing. It is for resumes
  of one's own (`owns`) in personal accounts (`useHasSkills`).
- New entries may be ticked beforehand. What is missing in an entry that is there never is: it often says the same in other words.

## Tailoring to a vacancy

`features/tailoring` and `pages/profile-tailor.tsx`, item 27 of `docs/roadmap.md`.

- The api only suggests: `applyEdits` changes the document in the browser, and it is saved as any other change. Nothing is
  accepted beforehand.
- The edits belong to the version `profileUpdatedAt`. After a later save a text is known by what it replaces, while a keyword
  is outdated, as its list may be of another entry (`isOutdated`).
- What the profile lacks (`MISSING`) the person may add in their own words (`model/answers.ts`), without the model: a point of a job
  or a project, or a keyword of a skill. A place is known by what its entry says, so an answer never lands in another one.
  The model may word them once for each vacancy (`model/wording.ts`): its text is offered beside the person's, never put in by itself.
- Every way to the page asks `useTailoringEnabled` first; the page itself leads to the editor while it is switched off.
- A manager of a company sends one vacancy for many profiles on `/profiles/tailor` (`features/company/tailoring`): the profiles are chosen in the list, then the same form,
  then a list that leads to the page of each profile, where its edits are decided.
- Cover letters (`pages/profile-letter.tsx`) use the same form. What the page shows of the form, the wait and the letters is decided by
  `shownOf`. Copying saves the text too, so what was sent is what is found later. For who may edit (`mayEdit`) only.
- Both forms start with the vacancy sent last (`useLastVacancy`), never over a text that is typed or edits that are there.
- The page of vacancies (`pages/vacancies.tsx`, `features/vacancies`) fills itself: the api keeps what was sent. It opens both forms
  with the id of a vacancy in the state of the address (`forVacancy`), whose text goes before the one sent last. Whatever saves edits
  into a profile tells the api so (`rememberSaved`), or the page does not name that profile.
- The form says what is sent to the model: change that text with `profileForModel` of `api` and the privacy policy.

## Templates, resumes and printing

- Templates, their names and settings come only from the renderer's catalog (`GET /api/render/templates`): do not
  hard-code them.
- `resolveSettings` (`features/resumes/model/settings.ts`) must keep the same precedence as the renderer.
- Print only with `usePrints` (`PrintsProvider`): it waits for the print, tells how long (`@repo/api-client/wait-notice`)
  and remembers it in `sessionStorage`, so a reload goes on with it. It repeats only requests that count nothing: never
  repeat `POST /api/prints/jobs`, which may count a PDF of the user's limit.
- A PDF the api still has is free (`isPrintReady`): never refuse a download in the page because nothing is left. Before one of the
  last PDFs is spent the user is asked (`model/spending.ts`).
- Several PDFs (`printAll`) are printed one after another by the page and zipped in it (`downloads/model/zip.ts`): the api knows no
  batch, so its limits and queue hold for each. The page must stay open, which it asks for.
- Give files to the user only with `useSaveFile` (`features/downloads`): browsers inside apps, such as the one of LinkedIn,
  ignore a `blob:` download without an error, so there it opens a window with the share menu or the address of the PDF.
- An Excel file is made by `xlsx` (`features/downloads/model`), which writes every text as a text. Never write a formula there: names and
  skills come from users.
- On narrow screens the print dialog starts with the pages. The template and settings are behind `LookButton`, always in
  sight at the bottom, and open in `LookDrawer` over the lower half: put nothing more above the pages. The page editor
  uses the same drawer.
- The preview iframe loads `public/preview-frame.html` and is sent the document once: with `srcDoc` it would inherit the
  Content-Security-Policy of the app, and a second time might give the resume to another site. Links of the resume open in
  a new tab: the policy of the app lets no other site into a frame.
- The preview iframe has `allow-scripts` and what links in new tabs need, never `allow-same-origin`, and a new `key` for
  every document, or "back" breaks. The next document is laid out behind the shown one, transparent but as tall: browsers
  put off the work of a frame out of view.

- The look (template, settings, language) belongs to the profile and is saved with it by "Save" (`useProfileLook`). The
  preference `print` is only the last choice, which a profile without a look starts with. An employee who proposes changes sees the
  look of the company and cannot change it; an offered profile has none to save.
- "Download PDF" prints what is on the screen, saved or not, without a dialog. `PrintDialog` in the editor is only for managers
  of a company, for resumes without names; elsewhere for employees who only read. The list downloads a saved profile with its own
  look (`useSavedPdf`). Templates have no page of their own: `CompareTemplates` shows the user's resume in all of them where one is chosen.

- `basics.image` may be the address of a photo (`/api/photos/<id>`), which an `<img>` shows as it is. The renderer and other programs
  cannot ask for it: send them the document through `withPhotoItself` (`features/profile-data/photo-itself.ts`).

## Links to resumes

- Nothing here has all links of the user, and nothing may count on it: `links-queries.ts` (`features/resume-links`) reads pages of
  those found or of one profile, the cards of the list have `isShared`, and a warning asks about the profiles concerned.
  Show a change of a link with `useLinkChanges`; a page opened later asks anew by itself.
- What a link does not hide is still not always shown: `photoProblem` (`features/resumes/model/photo-problem.ts`) tells when the look
  leaves the photo out or it is a link to another site. Say so wherever a switch or a preview promises a photo.
- Neither a user stopped from sharing (403 with `SHARING_BLOCKED`) nor one at the limit of links is led to the offer of
  plans: no plan in it raises that limit.
- A named link (`link-name.tsx`) has the address `linkAddress` makes; what the api will make of a typed name is shown with the same
  `addressName` (`@repo/same-person`). Give no link a name by itself: a name can be guessed, a code cannot.
- Readers see the saved profile: where a form has unsaved changes, pass `unsaved` to `share`.
- A link shows the look saved with its profile (`followsProfile`) unless one is chosen for it (`LinkLookDialog`), which changes neither
  the profile nor the preference `print`. Links made before looks were saved have their own. The window of the links is in the main bundle, so that dialog is imported only dynamically.
- The windows of links stand between the print dialog (200) and the lists that open from fields (300): above 300 a field
  would open its list behind the window.
- Whatever changes the content of a saved profile asks first when the preference `warnAboutReaders` is on and
  `sharedProfiles` finds one that `opens`, as the editor and find and replace do. Without an answer of the api it gives `undefined`:
  ask then too, with the texts of `share.unknown`, never go on as if nothing was shared. With "signedOut" just stop: the
  sign-in is over the page. A change of the look alone concerns only
  links that follow the profile. The title and the `project` are not shown to readers,
  so changing only them asks nothing.

## Editing on the page

The mode "Page" of the profile editor (`features/page-editor`, `?view=page`), which a profile opens with. One that says no more
than whose it is (`hasSubstance`) opens with the guide, as a blank page has nothing to click, or with the form where there is no
guide. An address with only a `section` opens the form too.

- No typing into the page itself (`contenteditable`): much of what it shows is computed (dates, durations, a language
  with its level), and a paragraph may be split between two pages.
- The order of sections (`sectionOrder`) is part of the look, so who may not choose the look (`arrangesSections`) does not move
  them. The page marks no headings: `headingsOf` works them out. `isInOrder` refuses a move on a page from before the last one.
- The page says once, when laid out, where its elements are and what they show (`marks`); pointing and clicking are worked
  out in `EditOverlay`, over the iframe. Put no controls into the page: they would move its page breaks.
- A line of the page is about 8px high on a phone, so a finger gets what is nearest to it (`markNear`), a mouse only what
  it is on (`markAt`).
- The keyboard and screen readers have a button over every entry and heading (`EntryStops`), which the mouse goes through. The form it
  opens keeps Tab inside and gives the focus back to its entry. What a new action on the page does must be in that form too.
- The page is not trusted: `targetOf` turns a mark into fields the editor knows, or into nothing.
- Send the document **as it is**, never through `cleanResume`: the paths count blank items of a list too.
- The page may be a moment older than the document: `samePlace` refuses a click whose lists have changed or
  were reordered since.
- Entries are added, moved and removed through `useEntryActions` and `profile-data/model/entries.ts`, which keep the projects of a
  company among themselves. The buttons over the entry under the mouse are in its form too, as touch has no hover.
- Dragging (`PageDrag`, `model/drop.ts`) is for the mouse only and moves nothing on the page: a line shows the place. Bullets
  and tags have no handle (`dragsByItself`): a press that moves drags them, one that does not is a click. Whatever can be
  dragged needs arrows or a form too, for fingers and the keyboard.
- Nothing may need a hover to be added: "+" on the edge of an entry and the button under a section are for the mouse; on
  phones the form has "add another", and "Add a section" stands below the resume (`missingParts`) on every screen.
- The toolbar has two rows on phones: scroll clear of it with `toolbarHeight()`, not a number.
- A form opened from another one leads back to it: `Editing.from` (`model/editing.ts`). What a form opens goes through
  `actions.inForm`, what the page opens through `actions`. On phones "back" of the browser does the same (`useBackSteps`).
- A new entry that is left blank goes away when its form closes. After any change of a list the open forms find their
  entries again with `followed`, which knows an entry by being the same object (`followEntry`):
  change a list without copying its entries.
- Most templates do not show a blank entry, so its form stands at a place given by us until the page has it.
- The small forms are made of the fields of the form (`ItemFields`). A new field of a section goes into its definition, and
  both modes have it.
