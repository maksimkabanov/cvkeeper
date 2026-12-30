# apps/renderer

NestJS service that turns resume data and a built-in template into an HTML document laid out on A4 pages, and prints
that document to PDF (port 3004, gateway path `/api/render/`). It has no database: callers send the data, saved or not, with every request.
Repository-wide rules are in the root `AGENTS.md`.

## Routes

- `GET /api/render/templates`: the built-in templates with their name and description in every resume language
  (`locales`) and the settings each offers with their defaults. This is the template catalog: the workplace picks
  templates from it and the api stores only the chosen id.
- `POST /api/render/preview` with `{ templateId, settings?, data }`: the HTML document (`text/html`), sent with
  `Cache-Control: no-transform` so Cloudflare in front of production leaves it as is: its Email Address Obfuscation
  would show emails as `[email protected]`, since its decoding script cannot load in the sandboxed iframe.
  With `editable: true` the elements carry the data they show (see Marks for editing); only the preview takes it.
- `POST /api/render/pdf` with the same body, without `editable`: the A4 PDF (`application/pdf`, an attachment named after
  the person). Only the queue of `api` calls it, inside the network and with `RENDERER_KEY` (`RendererKeyGuard`, no access
  tokens); the gateway answers 404 to this path, as a direct request would get around the user's limit.
- `POST /api/render/shared` with the body of a print: the HTML document for readers of a resume shared by a link, who may
  have no account. Only `api` calls it, with `RENDERER_KEY` (`RendererKeyGuard`, no access
  tokens), as it knows who may see the resume; the gateway answers 404. Left out of Swagger. See Shared pages.
- `POST /api/render/card` with the body of a print: the picture of a shared resume for link previews, a JPEG of 1200x630
  (`src/print/card-document.ts`). Only `api` calls it, as `shared`. It shows the photo only where the resume does and never
  contacts. Cards are drawn without network and scripts, one at a time in a line of their own, so prints do not wait for them.
- `GET /api/render/sample`: the sample resume (`src/render/sample-resume.ts`) as JSON, which the workplace's templates
  page shows every template with. The templates, the preview and the sample need an access token (`CommonJwtAuthGuard`).
- `GET /api/render/fonts/:family/:file`: font files of `@fontsource` packages, public, with CORS `*` (the preview runs in a
  sandboxed iframe with an opaque origin). Excluded from Swagger. The
  `font` setting uses it (see Templates).

## How a page is built

- `src/render/view-model.ts` reads `data` leniently (wrong types are left out, never a 400), nests projects under work
  entries by `projects[].workId`, formats dates and totals in the resume language (`labels.ts`, `dates.ts`), and allows
  only http(s)/mailto/tel links and https or PNG/JPEG `data:` photos. It also names the country of
  `basics.location.countryCode` in the resume language and makes a `tel:` link of the phone.
- `src/render/settings.ts`: a setting the template does not offer in its `meta.json` gets the base default, whatever was
  requested; `showSkillLevel`, `skillLevelStyle`, `showDuration`, `smartPageBreaks`, `showFooter`, `font`, `sectionOrder` and `language` apply to every template.
- `RenderService` inlines the CSS of the chosen font, `PAGE_CSS` and the browser script of `@repo/resume-paginator`, the
  accent colour as `--accent`, a CSP that allows no requests other than fonts and the photo, and the filled template
  inside `.pg-page.pg-measure > .pg-body`. The script then copies it onto pages and posts
  `{ type: "cvkeeper:paginated", pages, height }` to the parent window, for an `editable` page with `marks`: the path,
  the fields and the place of every marked element (`edit-marks.ts` of the paginator).

## Shared pages

`RenderService.renderShared` gives the document of the preview with these differences:

- In a window narrower than 640 px it has no pages: `data-pg-narrow` makes the paginator show the source itself, one
  column as wide as the window, with `data-pg-view="unpaged"` on `<html>`. A template that sets columns or fixed widths
  adapts them under `[data-pg-view='unpaged']`; `shared-page.spec.ts` checks that every template fits 375 px.
- Links open in a new tab without a referrer, so the frame that shows the page needs `allow-popups` and
  `allow-popups-to-escape-sandbox` next to `allow-scripts`. Never `allow-same-origin`: the page would get the reader's session.
- An https photo is left out, as in the PDF: its host would see who reads the resume.

What the owner hides (a phone, the references) must be cut from `data` by `api`: the page holds all it is sent.

## Printing to PDF

- `src/print/`: `PrintService` opens the preview document in headless Chromium (`playwright-core`), waits for the
  paginator's `cvkeeper:paginated` message and prints with the page's own `@page` rules, so the PDF has the pages the
  preview shows. One browser (`PrintBrowser`) is shared, launched by `main.ts` once the service listens (`warmUp`: a cold start
  after a deploy takes longer than a card may) and again after a crash;
  `CHROMIUM_PATH` points at a system Chromium, otherwise Playwright's build is used (install command in
  `docs/development.md`). The renderer's tests print with the real browser, so they need it too.
- The printed page has no network: it is opened at `http://print.invalid/` and every request is answered in-process
  (`print-requests.ts`): the document, font files from disk, nothing else. So resume data cannot make the server fetch
  a URL, and an https photo is left out of the PDF (the workplace stores photos as `data:` URLs). Keep it that way.
- `api` gives out a printed PDF again for the same request: raise `PRINT_VERSION` (`apps/api/src/prints/content-hash.ts`) in a
  PR that changes what a PDF looks like.
- The PDF is tagged (`tagged: true`): headings, lists and links for screen readers. It adds about 55 KB and changes neither
  the look nor the text a parser reads.
- Chromium starts with `--font-render-hinting=none`: hinting on Linux changes the widths of characters, which moved
  paragraphs to another page than in the preview.
- `Dockerfile` (built from the repository root) installs production dependencies and Playwright's Chromium with its
  system libraries (Debian, not Alpine) and runs as `node` on port 3004; run it with `init: true` / `--init` so
  Chromium's child processes are reaped. It builds with `pnpm --filter "renderer..."`, not turbo: the root `turbo.json`
  names `@repo/api-client`, which the pruned repository lacks.
- Whatever waits for Chromium goes through `PrintBrowser.use`, prints and cards alike, and stays under its timeout: a hung one
  does not even open a page. When it does not close a page in 5 s either, `PrintBrowser.discard` gives it up and the next print starts another.
- On a deploy the renderer finishes its prints and only then closes Chromium (`onApplicationShutdown`; Playwright's own
  signal handlers are off, as they close it at once). `stop_grace_period` in `deploy/docker-compose.yml` must stay above
  `PRINT_TIMEOUT_MS` of the renderer client of `api`.
- At most 2 prints run at once and 16 wait (`Limiter`); more get a 503, as does a print that takes over 20 s. This only
  protects the memory: turns among users and limits of a user are up to the queue of `api`.
- The generated API client reads binary answers as text, so the workplace asks for the PDF with axios
  (`responseType: "blob"`) in `src/features/resumes/print-resume.ts`.

## Templates

- One folder per template in `src/library/<id>/`: `meta.json` (id, `order` in the catalog, offered
  settings with defaults; the first template is what a new resume starts with), `template.hbs`, `style.css` and `locales/<language>.json` with `{ name, description }` for every language
  of `RESUME_LANGUAGES`. The folder name is the id. Adding a template means adding its folder: there is no other
  registry (the site shows every template too: `TEMPLATE_IDS` of `apps/web/lib/template-shots.ts` and the texts of `templates`,
  then `capture:templates`). A missing or blank locale fails the service at startup. `nest-cli.json` copies the folder to
  `dist/library`.
- `src/library/_shared/` holds what the templates have in common: `sections.hbs` is the whole body of a resume, `head.hbs`
  the first lines of an entry, `work-head.hbs` those of a job, `base.css` the styles put before those of each template. A
  template is its header, `{{> sections}}` and its `style.css`; to change a part for itself it defines an inline partial of
  the same name (see `classic` and `simple`). Put a new field there, once, not in the templates.
- The sections under the header come in the order of the `sectionOrder` setting; those it does not name follow in the
  order of `RESUME_SECTIONS` (`src/render/settings.ts`). Each is a partial `section-<key>` of `sections.hbs`, the simple
  ones share `section-extra`. The list of keys is the same in the api's `ResumeSettingsDto` and the workplace's
  `settings.ts`: change all three together. So no style may depend on which section comes first or after another.
- Every template reads in one column from top to bottom, and dates or a photo beside the text come from CSS alone: a
  sidebar would not break between pages and confuses some applicant tracking systems. No `position`, `opacity` or
  `transform` in the styles (a test checks): Chromium paints such elements last, so in the PDF their text comes last too.
- Text in the accent colour, and a ground under white text, use `--accent-ink`, which darkens a light accent.
- The font is the `font` setting (`src/fonts/fonts.ts`), the same list in the api's `ResumeSettingsDto` and the
  workplace's `settings.ts`: change all three together. A template never names a font: its `style.css` uses `var(--font)`.
  - Arial (default) and Times New Roman are system fonts, so the HTML needs no font files and looks the same saved to a
    file or opened on another host. The Docker image has neither: it prints with Liberation Sans and Serif, which
    Playwright's `--with-deps` installs and whose characters are as wide, so lines and pages break as in the preview.
    They have only regular and bold: weights 500 and 600 show as those two.
  - Roboto and Inter load from the font route in the weights of `VARIANTS`; a template that needs another weight adds it there.
  - A new font needs Latin and Cyrillic letters, and either a package of files or a stand-in of the same width in the
    image. Print the sample with every template and check it with `pdffonts` and `pdftotext`.
- Links, profiles, companies and preferences store the font's id: never rename or remove one without migrating those rows.
- A template id is stored in links, offers, the looks of profiles and of companies (`Organization.look`) and preferences: never rename or delete a template folder
  without migrating those rows.
- Templates are loaded once when `NODE_ENV=production`, otherwise read again on every request, so edits show up
  without a restart.
- Handlebars runs with `knownHelpersOnly`: the only helpers are `icon` (SVG by name from `src/render/icons.ts`), `eq` and
  `mark` (see Marks for editing). Never add a helper that returns unescaped data.
- The template's root is one element with `class="cv {{rootClass}}"` (`cv--tags-plain` / `cv--tags-pill`). Page
  margins come from `--pg-margin-*` in `style.css`.
- A paragraph moves to the next page whole; only one taller than a page is split, between its lines. Turning
  off the `smartPageBreaks` setting (on by default) drops this and the attributes below: `RenderService` then puts
  `data-pg-flow` on `.pg-measure`, and the paginator splits everything between lines wherever the page ends, so the
  text simply runs on to the next page.
- Steer page breaks with attributes (see `packages/resume-paginator/src/dom-host.ts`): `data-pg-avoid` keeps an element
  on one page when it fits on one (work entries, projects); `data-pg-keep` keeps it with the start of the next element
  (headings `h1`–`h6` do this anyway); `data-pg="block"` makes an element unbreakable (tag rows, flex rows are
  already). An element with `data-pg-avoid` that holds others with it (a work entry with its projects) is not moved
  whole: it is split between them and only they move, so a long first entry stays beside the summary. Copies that continue on a new page get `data-pg-continued`: style them (no top padding, no list bullet).
- Every template shows every field of JSON Resume v1.0.0 and the cvkeeper additions (`work[].keywords`, projects
  nested by `workId`), including volunteer, awards, certificates, publications, interests and references (the
  `extras` sections). The exceptions on purpose: `basics.location.address` and `postalCode` (private, the view
  model does not expose them) and `meta`. A field added to the view model goes into `_shared`, so all templates show it.
- `brand` of a request (a company: logo or name, contacts) stands above the header of every template (`{{> brand}}`), on the
  first page only. It is no part of the resume: no mark, not on the card.
- The footer (`showFooter`; by default only under a resume with a `brand`) names the company, the person and the page on
  every page but the first. The paginator puts it into the bottom margin (`footer.ts`), so it moves no page break: a
  template needs a `--pg-margin-bottom` of at least 12 mm.
- Every link is printed as text (`urlLabel`, the link without its scheme), not only put behind a name: on paper and to a
  parser a hidden link is lost. Entries show it on a line of its own (the `link` partial, `.cv-link`). Skill levels
  follow the name in brackets, `Frontend (Expert)`, as language fluency does, only with the `showSkillLevel` setting
  (off by default).
- `skillLevels` of a request are the levels of single skills from the list of the person, found by spelling and shown in the
  section of skills only, with the `skillLevelStyle` setting: as words in brackets or as dots. It is apart from `showSkillLevel`,
  so a resume that shows a level of its document does not begin to show the list of the person. The dots
  are visible characters (`●●●○○`), as shapes would leave a gap in the text, which `pdftotext` takes for the edge of a column.
  Never hide a word under them: a parser may not understand the dots, and the workplace says so.
- With the `showDuration` setting (off by default) the dates of jobs and separate projects are followed by their length,
  `Apr 2021 - Mar 2023 · 2 years`. It is part of the `dates` text, after the dates, so parsers read them as before. A period
  with a date known only by its year gets none: `2020 - 2021` may be two months or two years. Projects
  nested in a job show no dates, so no length either.
- Templates are read by applicant tracking systems from the PDF's text, so whatever a parser needs must be text in
  the page, not CSS: tags (skills, technologies, courses, languages) have a real comma in a `.cv-sep` span after
  every tag but the last. With pills the pill is the inner `.cv-tag-text` and the comma stays visible after it, since
  some readers (AI screeners) look at the page as an image; never hide it (`transparent`, `display: none`,
  `opacity`, `font-size: 0` and clipping hide it or drop it from the PDF). List bullets are a `•` in `::before`, not a list marker;
  profiles show their link without the scheme, else `Network: username`, never a bare username next to an icon;
  section headings carry no wide `letter-spacing`, which turns `SUMMARY` into `S U M M A R Y`. After a change, print
  the sample resume and read it back with `pdftotext` (poppler).
- `src/render/sample-resume.ts` is a made-up English resume that fills every field, with work entries with two projects,
  one and none, and grouped skills; `render.service.spec.ts` checks that each template shows them. It is also the
  public example of the templates, so keep it realistic. Render it with every template after a change and look at the page breaks.

## Marks for editing

The page of the profile editor (`apps/workplace/AGENTS.md`, Editing on the page) lets the user click what they see, so with `editable` every
element says which data it shows:

- `data-edit="work[0]"` is the path of a section, an entry or an item of a list; `data-edit-fields="startDate endDate"`
  names the fields of that entry when the element shows some of them. What an element is about is its closest mark.
- Templates write them with `{{mark path}}` and `{{mark path "startDate" ...}}`, `path` being the one the view model gives
  to every entry and `TextItem`. An element that shows data has a mark in every template; a computed text (the total
  experience) has none.
- Indexes are those of the data **as it was sent**: the view model leaves out blank entries but counts them. So a client
  that edits by path sends its document as it is, not cleaned of blanks first.
- The marks change nothing on the page, and a page without `editable`, so every PDF, has none
  (`render.service.spec.ts` checks both). Controls for editing are drawn by the workplace over the page, never put into it:
  they would move the page breaks.
- The paginator copies attributes, so an entry split between pages has its mark on each of them.
