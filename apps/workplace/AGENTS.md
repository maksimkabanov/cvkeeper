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
- The upper part of a phone's screen is for the content. Buttons people tap often are at least 40px tall there
  (`pointer-coarse:`).
- No text field below 16px on phones, or iOS Safari zooms the page in: no `size="xs"` or `"sm"` in Mantine, and `Input`
  of `@repo/ui` instead of a styled `<input>`.
- A `DndContext` gets `accessibility={useDragAccessibility(...)}` (`features/sortable`): the texts of dnd-kit are in
  English only.
- Take `Modal` and `Drawer` from `features/windows`, not from Mantine (ESLint checks it).
- Every page names its browser tab with `usePageTitle`.
- The list of profiles has three controls beside its title, and no more: `NewProfileMenu` for every way to add a
  profile, the button that starts a choice and `ListMenu` for the order.
- What is done with several profiles never starts with all of them: they are chosen in the list (`useProfileChoice`),
  and the bar offers the actions. A new action goes into `CHOICES` with the most it takes and whom it fits; its page
  opened without ids leads back to the choice (`choicePath`).
- The same in other lists (`features/lists`): `SelectButton` shows the boxes, a search or a filter keeps what is
  selected, and `SelectionBar` has the actions with how many of the selected each fits. Nothing is deleted for several
  items at once.
- A plain list section of the profile editor is an entry of `LIST_SECTIONS` (`sections/definitions.ts`), not a new
  file. Their order there is the way through the editor; the page orders them by its template.
- A new blank profile opens with the guide (`features/profile-guide`), only for profiles of one's own (`owns`). A step
  opens with a blank entry, which `withoutBlankEntries` keeps out of what is saved and shown.
- What a page asks the api for again and again rests while the tab is hidden: `whileVisible` for a query, else
  `useAsking` (`features/waiting`). Only a print and a shared page are asked for all the time, or they lose their
  place.
- Whatever goes on after its page is closed (the reading of files, edits for a vacancy) is a line of the menu on every
  other page: `features/waiting-results`. A new kind of such work goes there, and its text names the place where the
  result waits, never only "here".
- What a page reads from the api goes through TanStack Query, not through `useEffect` with `useState`: a
  `queryOptions` beside the feature, shared by all who read the same thing. A change that answers with the new state
  puts it there with `putQueryData`; `fetchAnew` asks again. What starts a form or must not change under the user has
  `gcTime: 0`. The profile form, its drafts and saving, and the edits for a vacancy keep a state of their own. What
  `modals` opens and the pages `AuthGuard` shows by itself are outside the provider.
- What a button or a form sends goes through `useMutation`, not through a `busy` flag with `try`/`finally`. Two
  actions that must not run together are two mutations; a window that must stay open finds them by a `mutationKey`.
- A form of several fields is `useForm` of React Hook Form with `register`, not a `useState` for each: a refusal of
  the api goes into `setError`. `register` finds a field by its `name`, so call it as password managers expect. A
  `NumberInput`, a select and our own fields go through `Controller`: `register` may miss the first value of a select.
- Lists of api records use `useInfiniteList` and `LoadMore`; the key names all that `fetchPage` depends on. What is
  asked while the user types passes the `signal` of the query on. Items are summaries: load the whole record by id,
  and after a change update the shown items with `update`.
- **Nothing may count on having a whole list:** names, counts, matches and "select all" (`useSelectAll`) come from the
  api. A record is chosen with `PagedSelect`; a mark on a card is a field of its record (`isShared`, `editsReady`),
  changed with `markProfile`, never looked up in another list.
- Ordinary users must not notice that admin pages exist, and nothing they download may name an address or a text of
  them: routes, menu, pages, texts (`useAdminT`) and `AdminService` are in lazy chunks only an admin downloads. Import
  none of these from the rest of the app. A new page goes into `ADMIN_SECTIONS`; one where something waits for an
  answer also into `waiting.ts`.
- What both menus share is in `components/shell-frame.tsx`. What must outlive a change between them, such as a PDF being
  made, belongs in `App.tsx`, not in `WorkplaceShell`.
- Rare tools are given to single accounts by an admin (`useAuth().features`, "Admin" in `apps/api/src/auth/AGENTS.md`); being an admin
  gives none. Such a tool is a lazy module of its own with its own texts, and who was not given it downloads nothing of it.
- JSON of a profile is such a tool (`features/profile-json`), reached only through `useJsonTools`: do not name JSON in
  what the others see. Everybody has "Download my data" on the account page, which the privacy policy and the terms
  promise.
- Chunks are named by their hash alone (`vite.config.ts`): the main bundle lists them, and a name would tell what is inside.
- The feedback button sits over the bottom right corner of every page: keep controls out of it. `feedbackPageOf` sends
  the page without ids and without anything typed: a new query parameter goes into `SHOWN` only when it names a part
  of the page.

## Preferences

- What the user chose for the look of the app is kept by the api, not in `localStorage`: `features/preferences`,
  loaded before any page opens (`preferenceOf`).
- A new preference is a part of `Preferences` and of the api's `UpdatePreferencesDto`. Check what is read back value by
  value (`parsePrintChoice`): the renderer and the api reject unknown ones.

## Audiences

- Code only for companies lives in `features/company`, later perhaps recruiters in `features/recruiting`; what they share
  stays outside of both. They do not import each other: ESLint checks it (`AUDIENCES` of `eslint.config.js`).
- Whether companies are on, and the company of the user, comes from `useCompany`: until it answers `enabled`, nothing
  in the interface may mention them. What only an owner is told depends on its `role`; the pages for employees are for
  who `manages`. The answer may be missing or out of date: before what cannot be undone, `reload` it and wait for
  `done`. An employee is asked for by id (`useEmployee`), their numbers with `useEmployeeCounts`; after a change call
  `useEmployeesChanged`. While `isCompared` of `useAlike` is false, nobody may be taken for a new employee.
- An employee without the permission to manage reads the profiles the company shares with them: whatever adds or changes a profile,
  or opens a link to one, is offered only with `mayEdit` of `useCompany`, and its pages go under `EditorRoutes`.
- Whose resume a profile of a company is (`employee`) leads its name in every list, before the title: name a profile with
  `ProfileHeading` or `profileHeading`. Whatever
  copies a profile keeps its `employeeId`.
- The one exception is `company` of `GET /api/plan`: it is true only for an account that has a company, so its texts show
  even while companies are off. The limits are the company's then too, and hiding that would offer plans that do not help.
- Anonymous resumes (`use-anonymous-resume.ts`) are cut by the api only, the same for the pages, the PDF and readers of a link:
  never cut one in the browser. Until the answer is there show nothing instead, and print only what is `latest`. Wherever
  one is shown or shared, `CheckNames` tells the user to look for names left in the texts. Its file is named by
  `anonymousPdfName`: the title of a profile may name the person.
- The rest is in `src/features/company/AGENTS.md`: read it before changing what only companies have.

## Errors

- Errors in the browser are reported through `reportError` of `features/error-reports`. Failed requests are not: the
  services report theirs. The exception is a print (`printFailureOf`) that got no answer, or one from the gateway.
- A part of a page that may fail on its own (the preview) sits in a `SectionErrorBoundary`, so the rest
  of the page and its unsaved edits stay.
- Every page is lazy (`routes.tsx`), so that the sign-in form does not wait for them: do not import a page elsewhere. It is
  `lazy(() => loadPage(() => import(...)))` (`features/lazy-pages`): a tab left open over a deploy asks for
  a file that is gone, and `loadPage` reloads the app once. A lazy part of a page handles its own failure, without a reload.
- The Content-Security-Policy of the app is in `nginx.conf`, so `pnpm dev` has none. What the app loads from a new place
  (a site, a worker, an inline script) goes into it; the browser tests fail on any violation.

## Limits and plans

- A refusal for a limit that a paid plan raises (`profiles`, `parses`, `prints`, `employees`, `managers`) opens the plans with `usePlanOffer`
  (`features/plans`), with the reason. The form of a vacancy shows its refusal before anything is sent, so `aiActions` has a button
  beside it instead (`MoreUses`). Limits that protect the service (attempts a day, all files of the day, prints an
  hour) stay plain messages: no plan lifts them.
- The limit of different names (`names`) is no limit of a plan: `useNameLimit` (`features/name-limit`) tells that a personal
  account is for one person and leads to company accounts. Whatever saves the content of a profile or prints it handles
  `nameLimitOf`, and keeps what the user has typed.
- Links are deleted with a save only by `closeLinks` of the `PATCH`: a request of its own would lose them for a save that is refused.
- The numbers of the limits come from `GET /api/plan`, never from the code. The window with the plans offers none the
  user already has (`hasPlan`).
- The limits of a company (`company` of `GET /api/plan`) are raised only by plans of companies, whose prices are without VAT:
  never show plans of the other kind, nor any while it is not known whose limits they are. An employee who only reads is offered none.
- The api says which plan a person may ask for to get a month for free (`freeMonth` of an offer): show that offer only while it does.
- An invitation to a plan (`pages/invitation.tsx`) opens at its own address also for a visitor. It lists what the plan
  gives today (`invitationFeatures`), not what is promised for the day it is sold.
- What plans of companies allow, for who has none yet, is in `features/plans/model/company-plans.ts`: the numbers of
  `COMPANY_PLANS` of the api, changed together with them.
- What is left of `prints` is shown only when it runs low, so it does not put people off trying.

## Languages, icons and link previews

- `linkPreview` of `src/locales/*.json` equals `meta.home` of `apps/web/locales/*.json`: change both together.
- One dictionary is downloaded at a time: import `src/locales/*.json` statically only in specs and the Vite config.
  `setLocale` is a promise that may fail or take long.
- A new language also needs an entry in `PAGES` of `localized-pages.ts` and in the `map` of `nginx.conf`.
- Addresses of the app name no language, so a shared link opens in the language of its reader: that of the account,
  before the sign-in that of the site's link, then of the browser (`src/language.ts`). There is no cookie with a
  language.
- The account gets the language a person picked, here or on the sign-in form. One without a language gets that of the form
  with the first sign-in (`loadPreferences`). The language of a link must never replace the one an account has.
- A link to the home page is `homeAddress(locale)`: the site does not know the account, so the address names the
  language when it is not the one the site would show by itself.
- The language changes in place, without a reload: a text kept in state, not made while rendering, stays in the old one.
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
- Signing in, signing up and resetting a password have addresses (`AUTH_PATHS`). A page opened without a session shows
  the sign-in at its own address, never by a redirect. Only a shared resume or an offer comes to a form after `#` and
  goes on in `state.resume`: `sharedResumeOf` takes no other address, and nothing else may lead out of the app.
- "Continue with Google" leaves the app and comes back to `/login?google=<outcome>`; `AuthGuard` then goes on with the
  place kept in the tab. The button never shows inside other apps, where Google refuses to sign in, and over a lost
  session it opens a new tab, as the page under it has unsaved changes.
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
- The list is sorted by the browser once loaded to its end, else by the api: change `model/arrange.ts` and the api's
  `profile-order.ts` together.
- The title, the `project` and the job title are separate parts: never join them into the title. Titles may repeat.
- The title and the `project` are the user's private notes: they must not get into a PDF or its file name.
- Change the link between projects and work (`projects[].workId` = `work[].id`) only through `model/employer-projects.ts`:
  the API rejects repeated ids and links to nothing.
- Import never rejects a file for its values: `model/repair.ts` fixes or leaves them out and reports every change. Names
  other tools give to a field go into `ALIASES` (`model/aliases.ts`).
- `heic-to/csp` (never plain `heic-to`, which needs `unsafe-eval`) is large: import it only dynamically (types aside), or it
  lands in the main bundle.

## My experience

`features/experience`, `pages/experience.tsx`; the skills are its second tab.

- The history is edited with the form of a profile (`ResumeFormProvider`, `SectionNav` with `sections`), but it is no profile: it has no
  page, look, title or links. `EXPERIENCE_SECTIONS` (`model/sections.ts`) leaves out `basics` and `skills`, which the api refuses there.
- Entries go from one document into another only through `model/pick.ts`. The same entry is known by its name and date
  (`IDENTITY`): a new section needs a line there.
- "From my experience" of the editor copies into the resume and never back. It is for resumes of one's own (`owns`) in
  personal accounts (`useHasSkills`).
- New entries may be ticked beforehand. What is missing in an entry that is there never is: it often says the same in other words.
- A resume for a vacancy is picked from the history in `pages/experience-pick.tsx`: the model only names places, and
  `model/for-vacancy.ts` finds them by their texts when the history was saved since. Name, contacts, look, headline, summary
  and skills come from a resume the person chooses. A job left out that makes a gap in the dates is always named (`gapsOf`).
- After making such a resume the page names it to its vacancy (`addProfile`): by this the api knows that its first edits
  are paid for (`coveredVacancyId`), and the form of the edits then asks for no limit.
- What a person adds under "I have this" to a job or a project goes into the history after the resume is saved (`keepAnswers`),
  only when there is one. After a 409 it is added to the newer version, never saved over it.

## Tailoring to a vacancy

`features/tailoring` and `pages/profile-tailor.tsx`; the reasons are in `docs/language-model.md`.

- The api only suggests: `applyEdits` changes the document in the browser, and it is saved as any other change. Nothing is
  accepted beforehand. `arrange` changes the order of lists and leaves bullets out as the last step, after the answers too, as
  all of them name their places by number.
- The edits belong to the version `profileUpdatedAt`. After a later save a text is known by what it replaces, while a keyword or an order
  is outdated, as its list may be of another entry (`isOutdated`).
- What the profile lacks (`MISSING`) the person may add in their own words (`model/answers.ts`), without the model: a point of a job
  or a project, or a keyword of a skill. A place is known by what its entry says, so an answer never lands in another one.
  The model may word them once for each vacancy (`model/wording.ts`): its text is offered beside the person's, never put in by itself.
- Every way to the page asks `useTailoringEnabled` first; the page itself leads to the editor while it is switched off.
- Cover letters (`pages/profile-letter.tsx`) use the same form, for who may edit (`mayEdit`) only. What the page shows
  is decided by `shownOf`.
- Both forms start with the vacancy sent last (`useLastVacancy`), never over a text that is typed or edits that are there.
- Whatever saves edits into a profile tells the api so (`rememberSaved`), or the page of vacancies does not name that
  profile.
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
- Several PDFs (`printAll`) are printed one after another by the page and zipped in it: the page must stay open.
- Give files to the user only with `useSaveFile` (`features/downloads`): browsers inside apps, such as the one of LinkedIn,
  ignore a `blob:` download without an error, so there it opens a window with the share menu or the address of the PDF.
- An Excel file is made by `xlsx` (`features/downloads/model`), which writes every text as a text. Never write a formula there: names and
  skills come from users.
- On narrow screens the template and settings are behind `LookButton` and open in `LookDrawer` over the lower half:
  put nothing more above the pages.
- The preview iframe loads `public/preview-frame.html` and is sent the document once: with `srcDoc` it would inherit the
  Content-Security-Policy of the app, and a second time might give the resume to another site. Links of the resume open in
  a new tab: the policy of the app lets no other site into a frame.
- The preview iframe has `allow-scripts` and what links in new tabs need, never `allow-same-origin`, and a new `key` for
  every document, or "back" breaks. The next document is laid out behind the shown one, transparent but as tall: browsers
  put off the work of a frame out of view.

- The look (template, settings, language) belongs to the profile and is saved with it by "Save" (`useProfileLook`). The
  preference `print` is only the last choice, which a profile without a look starts with. An employee who proposes changes sees the
  look of the company and cannot change it; an offered profile has none to save.
- "Download PDF" prints what is on the screen, saved or not, without a dialog; the list downloads a saved profile with
  its own look (`useSavedPdf`). Templates have no page of their own.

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
- A link shows the look saved with its profile (`followsProfile`) unless one is chosen for it (`LinkLookDialog`),
  which changes neither the
  profile nor the preference `print`; import that dialog only dynamically.
- The windows of links have a z-index between the print dialog (200) and the lists that open from fields (300).
- Whatever changes the content of a saved profile asks first when the preference `warnAboutReaders` is on and
  `sharedProfiles` finds one that `opens`, as the editor and find and replace do. Without an answer of the api it gives `undefined`:
  ask then too, with the texts of `share.unknown`, never go on as if nothing was shared. With "signedOut" just stop: the
  sign-in is over the page. A change of the look alone concerns only
  links that follow the profile. The title and the `project` are not shown to readers,
  so changing only them asks nothing.

The page editor has rules of its own: `src/features/page-editor/AGENTS.md`.
