# apps/workplace

The signed-in app (Vite + React, served under `/workplace`). Repository-wide rules are in the root `AGENTS.md`.

## UI

- Pages use shadcn components from `@repo/ui`.
- The profile editor (`src/features/profile-data`, pages `profiles` and `profile-editor`) and the resumes
  (`src/features/resumes`, pages `resumes` and `resume-editor`) use Mantine (`@mantine/core`, `modals`, `notifications`, loaded as the CSS layer `mantine` between Tailwind's `base` and `utilities`) and `@dnd-kit` for sortable lists and tags.
- Mantine's theme is `src/theme.ts`. It gives every text field the `md` size (16px font): iOS Safari zooms the page in
  on focus of a smaller one, which also misplaces the caret in modals. Do not set `size="xs"` or `"sm"` on a text field.
  On the shadcn side the same comes from `Input` of `@repo/ui` (16px below `md`, 14px above): use it rather than a
  styled `<input>`.

- The app starts with `/profiles`: the root and unknown paths redirect there (`App.tsx`).
- Every page must work on a 375 px phone. Mantine's breakpoints (`sm` 48em, `md` 62em, `lg` 75em) differ from
  Tailwind's (`md` 768 px, `lg` 1024 px): when one layout switches at a breakpoint, show and hide its parts with the
  same system's classes, not Tailwind's `md:` for one part and Mantine's `visibleFrom="md"` for the other.
- On phones and tablets (below `lg`) the profile editor picks its section with a `Select` and previous/next buttons;
  the column of sections appears from `lg`. The move and remove buttons of a list item become one menu below `sm`.
- The profile editor's section forms live in `src/features/profile-data/components/sections/`: plain list sections are
  entries of `LIST_SECTIONS` (`definitions.ts`) drawn by one generic form; `basics`, `work` and `projects` have their
  own files. Add a plain list section as a `LIST_SECTIONS` entry, not a new file.

## Title, icon and link preview

- `localized-pages.ts` (a Vite plugin) writes the built page once per language, because messengers read the head without
  running scripts; `nginx.conf` picks the file by the address. The texts are `linkPreview` of `src/locales/*.json`, the
  same as `meta.home` of `apps/web/locales/*.json`: change both together. The dev server always has the English head.
- A new language needs an entry in `PAGES` there and in the `map` of `nginx.conf`.
- The icons and the sharing pictures are files of `apps/web`, reached through the gateway. After changing an icon, raise
  `ICONS_VERSION` in `localized-pages.ts`, or Cloudflare and browsers keep showing the old one.
- Every page names its browser tab with `usePageTitle` (`src/features/page-title`): the heading of the page, or the title
  of the profile or the resume it edits. The sign-in form keeps the title the document was served with.

## Names of a profile

- A profile is named by parts kept apart, never joined into its title: the title the user gives, the optional `project`
  (the vacancy it is meant for) and, read from the document, the job title (`basics.label`). `profileHeading`
  (`model/names.ts`) decides what leads: the title for a person, the employee's name for a company.
- Dialogs suggest a free title (`freeTitle`): "New profile" in the interface language, or the source's title numbered for
  a copy, the file name for an import. `useNameDialog` asks for the names; copies and imports start with an empty
  project. Titles may repeat: never refuse one for it.
- Cards and pickers show a profile with `ProfileHeading` (`components/profile-heading.tsx`).
- A part that is empty is not shown, without a placeholder in its stead.
- The title and the project are the user's notes: a PDF printed from a profile is named after the person and the job
  title (`profilePdfName`).

## Unsaved changes

- A page with a form calls `useUnsavedChanges(dirty)` (`src/features/unsaved`): it asks before a link, "back", a reload
  or closing the tab drops the changes. Do not add a question of your own to a button that navigates. Only the path
  counts, so state kept in the query (`?section=`, `?print`) changes freely.
- The question before a navigation needs the data router of `main.tsx` (`createBrowserRouter`); `BrowserRouter` has no
  `useBlocker`. After a save that navigates, mark the page saved inside `flushSync` first.
- An action that drops the page without a navigation (signing out) checks `mayLeave` first.
- Switching the language loads the page anew: the locale is part of the router's basename.

## Save conflicts

- The profile editor saves with the `updatedAt` it loaded. After a 409 it keeps the form, loads the stored record and
  opens `SaveConflictDialog`: keep editing, load the stored version, or overwrite it. Overwriting names the version the
  dialog showed, so one saved after it asks again. Never resend without `updatedAt` to get past a 409.
- The form stays editable while a save runs: the answer must not replace what was typed meanwhile.
- A stored record equal to the form counts as saved: an earlier save whose answer got lost.

## Sign-up captcha

- `SignupCaptcha` (`src/features/captcha`) is Cloudflare Turnstile in the sign-up form. `AuthCard` mounts it only in that
  mode, so Cloudflare's script loads for nobody else (the privacy policy says so). A token is good for one request:
  call `reset` after a refused registration.

## Account

- `/account` (`src/pages/account.tsx`) shows who is signed in, switches the interface language (it is nowhere else in
  the app), changes the email (`src/features/account`: the new address with the password, then the code sent there) and
  the password, and deletes the account after asking for the password (`deleteAccount` of `useAuth`). It is reached from the sidebar, on phones by an icon next to sign-out.

## Password managers

- They are to fill in the saved password only where the current one is asked for, and to update that entry when the
  password changes. This holds for `AuthCard` of `@repo/ui` and for the forms of `/account`:
  - A form with a password has the account's email before it with `autoComplete="username"` (not `email`). Where it
    cannot be changed it is read-only and visible (`AccountEmailField`), not hidden: some managers skip hidden fields.
  - The current password is `current-password`, a new one and its repeat `new-password`, a code `one-time-code`, the new
    address in the email change `email`. Every such field has a `name`.
  - Each mode or step of a form has its own `key`, so React does not reuse a field for another purpose.
  - Fields are never `disabled` while a request runs, as managers skip such fields; `readOnly` is fine.
- `/.well-known/change-password` (a redirect in `apps/web/next.config.mjs`) leads managers to `/account`.

## Lists

- Lists of api records are infinite: `useInfiniteList` (`src/features/lists/infinite-list.ts`) reads the paged
  endpoint page by page and `LoadMore` (`load-more.tsx`) at the end of the list asks for the next page as it scrolls
  into view, with a button as a fallback. After a change the user makes, update the shown items with `update` (build
  the summary from the record the api returned: `summaryOf`, `resumeSummaryOf`) instead of loading the list again.
- List items are summaries without the document: load the whole record by id where it is needed (export, the
  resume preview). The resume editor picks profile data with `ProfilePicker`, which scrolls and searches on the
  server.

## Profile editor validation

- Every limit of a JSON Resume document (lengths, item counts, URL/email formats, date patterns) comes from the API's OpenAPI document, exported as `@repo/api-client/openapi-schema.json` (`swagger-api.json`), so a change to the DTOs reaches the client with `pnpm api:generate`. Do not copy the limits into frontend code; add a rule to `EXTRA_FORMATS` in `src/features/profile-data/model/validate.ts` only for what OpenAPI cannot express.
- Before saving, the client drops blank strings, `null` and empty objects/arrays (`cleanResume`), because the API rejects them.
- Uploaded photos (at most 20 MB) are cropped to a square (the top of a portrait image, the left of a landscape one) and saved as a JPEG data URL of at most 240 px (about 200 dpi at the 30 mm of the largest template photo) (`model/image.ts`), smaller if needed to fit the API limit. They are decoded with an `<img>`, not
  `createImageBitmap`, which fails in Chromium on some ordinary JPEGs. A rejected file gets a `PhotoProblem` (format,
  size, unreadable, cannot shrink) with its own message under `profileEditor.photo.problems`. HEIC of iPhones is decoded
  by the browser (Safari) or else by `heic-to`, a chunk of a few megabytes: import it only dynamically. The JSON export
  shrinks large photos saved before these limits (`withCompactPhoto`).
- Import never rejects a file for its values: `repairResume` (`model/repair.ts`) rewrites dates such as `Apr 2022` and links without a scheme, cuts texts and lists to their limits, leaves out what it cannot fix, and the import dialog reports every change.
- Before that, `renameAliases` (`model/aliases.ts`) moves fields other tools name differently to their JSON Resume name instead of dropping them: `technologies` of `work[]` and `projects[]` becomes `keywords` (for `work[]` a cvkeeper extension, shown as Technologies in the work card). Add new aliases to its `ALIASES` list.

## Find and replace

- The button on `/profiles` opens `/profiles/replace`, which searches all profiles.
- `/resumes` can narrow it: "Select" turns the cards into checkboxes, and the button next to it opens `/resumes/replace`
  for the selected resumes (`/profiles/replace` when none is selected). The ids of the
  selected resumes travel in the route's state (`ReplaceRouteState`), so a reload keeps them.
- With selected resumes the page (`src/pages/profile-replace.tsx`, `model/replace.ts`, the same for both routes) reads the selected resumes anew, names the
  other resumes that show the same profiles and so change too, and asks the API, which knows only profiles, for the
  matches. It sends back the ones the user kept, with the query they were found with. Changing the query drops the
  matches; a 409 (a profile changed meanwhile) loads them again. Selected resumes that cannot be read or are gone must
  never turn into "all profiles".

## Editing as JSON

- The `</>` button of a section and of a card (`useJsonMode`, `components/json-mode.tsx`) puts a JSON editor in place of
  the form. `components/json-editor.tsx` (CodeMirror 6) and `model/json-edit.ts` are loaded only then: import them
  nowhere else, apart from types, or CodeMirror lands in the main bundle.
- "Save" there changes the document of the form, not the server's, and only when the text is JSON and fits the API
  schema of that part (`applyPartJson`). Until then the profile cannot be saved (`useJsonDraft`).
- A section may be pasted the way it is copied from a resume file: with its name (`"skills": [...]`), as items without
  the outer brackets, as one item, with trailing commas (`readPart`).
- What the form manages itself is left out of the text and kept: `workId` of projects, `entity` of linked ones, `id` of
  a single work entry, an uploaded photo. The projects section shows only the user's own projects.

## Projects of a work entry

- Projects done at a place of work stay in `projects[]` (as JSON Resume keeps them) and point at their entry by `projects[].workId` = `work[].id`; `entity` mirrors the company name for other JSON Resume tools. Projects without `workId` are the user's own ("My projects").
- Every change that touches the link goes through `src/features/profile-data/model/employer-projects.ts` (`renameWork`, `addWorkProject`, `removeWork`, `moveProject`, `replaceWork`, ...), so ids stay unique and no `workId` points nowhere; the API rejects both.
- `linkProjects` runs on load and on import: it gives work entries ids and drops broken links. Only a document whose work entries have no ids at all (another tool, or saved before the link existed) has its projects linked by company name; after that `workId` alone decides.

## Printing

- Profile data is printed directly, without creating a resume: "Print" on a card of `/profiles` (`?print=<id>`), on
  `/templates` (`?print`) and in the profile editor (`?print`, prints what is on the screen, saved or not) opens `PrintDialog`
  (`src/features/resumes/components/print-dialog.tsx`) with the template, its settings, the preview and the PDF. The
  dialog is in the address so that "back" closes it instead of leaving unsaved changes.
- The last template and settings are kept in `localStorage` (`model/print-choice.ts`, never resume data). What is read
  back is checked value by value: the renderer rejects unknown ones. "Print with this template" on `/templates` sets
  the template there.
- `/profiles` and `/templates` open the dialog with `useProfilePrint` (`components/profile-print-dialog.tsx`), over the
  page itself. It has a `ProfilePicker`, which reads the summaries on its own, so a page hands over an id at most;
  `?print` without one becomes the first profile. Only the profile to print is loaded whole.
- A refused print is explained by `printProblemOf` (`model/print-problem.ts`): the user's own limit (429, with the
  minutes from `Retry-After`), a busy renderer (503) or another failure.
- `TemplateSettings` and `TemplatePicker` are shared by the dialog and the resume editor.

## Resumes

- Saved resumes are out of the menu for now (see item 19 of `docs/roadmap.md`): the pages below work by
  address, and the message about a profile that resumes still use links to them.
- A resume (api `Resume`) is profile data + a template id + settings. `/resumes` lists them; `/resumes/new`
  (optionally `?profile=<id>` and `?template=<id>`) and `/resumes/:id` open the editor: pick profile data, a template and its settings,
  with a live preview beside them. On wide screens (`lg`) the editor fills the viewport and the settings column and
  the preview scroll independently.
- Templates come only from the renderer's catalog (`GET /api/render/templates`, cached per session in
  `src/features/resumes/api.ts`); their names and descriptions are in the catalog's `locales`, picked by the interface
  language (`templateText`). Do not hard-code template names or settings in the workplace.
- `/templates` shows each template of the catalog with the renderer's sample resume (`GET /api/render/sample`,
  cached per session in `src/features/resumes/api.ts`) in its default settings; `?template=<id>` keeps the choice.
- `src/features/resumes/model/settings.ts` decides which settings a template offers (`offers`), what the editor shows
  (`resolveSettings`, same precedence as the renderer) and what is saved (`settingsToSave`: only values the user set
  that the chosen template offers).
- "Download PDF" in the editor prints the draft as the preview shows it, saved or not (`POST /api/render/pdf`), and
  names the file after the resume title.
- The preview (`components/resume-preview.tsx`) posts to `/api/render/preview` after a 400 ms pause and shows the
  document in an iframe with `sandbox="allow-scripts"` only; it takes the height the page reports in its
  `cvkeeper:paginated` message. Every new document gets a new iframe (`key`): changing `srcDoc` of the same one adds an
  entry to the browser's history and breaks "back".
