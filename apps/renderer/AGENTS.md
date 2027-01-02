# apps/renderer

NestJS service that turns resume data and a built-in template into an HTML document laid out on A4 pages, and prints
it to PDF (port 3004, gateway path `/api/render/`). It has no database: callers send the data with every request.

## Routes

- `pdf`, `shared` and `card` are only for `api`, with `RENDERER_KEY` (`RendererKeyGuard`, no access tokens), and the gateway
  answers 404 to them: a direct request would get around the user's limit, and `api` knows who may see a resume.
- The preview is sent with `Cache-Control: no-transform`, or Cloudflare breaks the emails in it.

## Shared pages

`RenderService.renderShared` gives the document of the preview with these differences:

- In a window narrower than 640 px it has no pages (`data-pg-view="unpaged"` on `<html>`): a template that sets columns or fixed
  widths adapts them under `[data-pg-view='unpaged']`.
- Links open in a new tab without a referrer, so the frame that shows the page needs `allow-popups` and
  `allow-popups-to-escape-sandbox` next to `allow-scripts`. Never `allow-same-origin`: the page would get the reader's session.
- An https photo is left out, as in the PDF: its host would see who reads the resume.

What the owner hides (a phone, the references) must be cut from `data` by `api`: the page holds all it is sent.

## Printing to PDF

- The printed page has no network: it is opened at `http://print.invalid/` and every request is answered in-process
  (`print-requests.ts`): the document, font files from disk, nothing else. So resume data cannot make the server fetch
  a URL, and an https photo is left out of the PDF (the workplace stores photos as `data:` URLs). Keep it that way.
- `api` gives out a printed PDF again for the same request: raise `PRINT_VERSION` (`apps/api/src/prints/content-hash.ts`) in a
  PR that changes what a PDF looks like.
- Chromium starts with `--font-render-hinting=none`: hinting on Linux changes the widths of characters, which moved
  paragraphs to another page than in the preview.
- Whatever waits for Chromium goes through `PrintBrowser.use`, prints and cards alike, and stays under its timeout.
- On a deploy the renderer finishes its prints and only then closes Chromium (`onApplicationShutdown`; Playwright's own
  signal handlers are off, as they close it at once). `stop_grace_period` in `deploy/docker-compose.yml` must stay above
  `PRINT_TIMEOUT_MS` of the renderer client of `api`.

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
- The sections come in the order of the `sectionOrder` setting, then of `RESUME_SECTIONS`. Each is a partial
  `section-<key>` of `sections.hbs`. The list of keys is the same in the api's `ResumeSettingsDto` and the workplace's
  `settings.ts`: change all three together. No style may depend on which section comes first or after another.
- Every template reads in one column from top to bottom, and dates or a photo beside the text come from CSS alone: a
  sidebar would not break between pages and confuses some applicant tracking systems. No `position`, `opacity` or
  `transform` in the styles (a test checks): Chromium paints such elements last, so in the PDF their text comes last too.
- Text in the accent colour, and a ground under white text, use `--accent-ink`, which darkens a light accent.
- The font is the `font` setting (`src/fonts/fonts.ts`), the same list in the api's `ResumeSettingsDto` and the
  workplace's `settings.ts`: change all three together. A template never names a font: its `style.css` uses `var(--font)`.
  - Arial and Times New Roman are system fonts; the image prints with Liberation Sans and Serif, whose characters are as wide.
    They have only regular and bold: weights 500 and 600 show as those two.
  - A new font needs Latin and Cyrillic letters, and either a package of files or a stand-in of the same width in the
    image. Print the sample with every template and check it with `pdffonts` and `pdftotext`.
- Links, offers, profiles, companies and preferences store the ids of the template and the font: never rename or
  remove either without migrating those rows.
- Handlebars runs with `knownHelpersOnly`: the only helpers are `icon` (SVG by name from `src/render/icons.ts`), `eq` and
  `mark` (see Marks for editing). Never add a helper that returns unescaped data.
- Steer page breaks with the `data-pg-*` attributes (`packages/resume-paginator/src/dom-host.ts`).
- Every template shows every field of JSON Resume v1.0.0 and the cvkeeper additions, except `basics.location.address` and
  `postalCode` (private) and `meta`.
- The footer stands in the bottom margin: a template needs a `--pg-margin-bottom` of at least 12 mm.
- Every link is printed as text (`urlLabel`), not only put behind a name: on paper and to a parser a hidden link is lost.
- The dots of skill levels are visible characters (`●●●○○`): shapes would leave a gap that `pdftotext` takes for the edge of a
  column. Never hide a word under them.
- Templates are read by applicant tracking systems from the PDF's text, so whatever a parser needs must be text in
  the page, not CSS: tags (skills, technologies, courses, languages) have a real comma in a `.cv-sep` span after
  every tag but the last. With pills the pill is the inner `.cv-tag-text` and the comma stays visible after it, since
  some readers (AI screeners) look at the page as an image; never hide it (`transparent`, `display: none`,
  `opacity`, `font-size: 0` and clipping hide it or drop it from the PDF). List bullets are a `•` in `::before`, not a list marker;
  profiles show their link without the scheme, else `Network: username`, never a bare username next to an icon;
  section headings carry no wide `letter-spacing`, which turns `SUMMARY` into `S U M M A R Y`. After a change, print
  the sample resume and read it back with `pdftotext` (poppler).
- `src/render/sample-resume.ts` is the public example of the templates: keep it realistic. Render it with every template after a
  change and look at the page breaks.

## Marks for editing

The page of the profile editor (`apps/workplace/src/features/page-editor`) lets the user click what they see, so with `editable` every
element says which data it shows:

- `data-edit` is the path of a section, an entry or an item of a list, `data-edit-fields` the fields of it that the element shows.
- Templates write them with `{{mark path}}` and `{{mark path "startDate" ...}}`, `path` being the one the view model gives
  to every entry and `TextItem`. An element that shows data has a mark in every template; a computed text (the total
  experience) has none.
- Indexes are those of the data **as it was sent**: the view model leaves out blank entries but counts them. So a client
  that edits by path sends its document as it is, not cleaned of blanks first.
- The marks change nothing on the page. Controls for editing are drawn by the workplace over the page, never put into it: they
  would move the page breaks.
