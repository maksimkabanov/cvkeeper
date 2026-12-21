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
- `POST /api/render/pdf` with the same body: the A4 PDF (`application/pdf`, an attachment named after the person). Only
  `api` calls it, for `POST /api/prints`, which counts the user's limit. The gateway still lets it through for tabs opened
  before that route existed; the next release closes it (item 5 of `docs/roadmap.md`).
- `GET /api/render/sample`: the sample resume (`src/render/sample-resume.ts`) as JSON, which the workplace's templates
  page shows every template with. These four need an access token (`CommonJwtAuthGuard`).
- `GET /api/render/fonts/:family/:file`: font files of `@fontsource` packages, public, with CORS `*` (the preview runs in a
  sandboxed iframe with an opaque origin). Excluded from Swagger. The
  `font` setting uses it (see Templates).

## How a page is built

- `src/render/view-model.ts` reads `data` leniently (wrong types are left out, never a 400), nests projects under work
  entries by `projects[].workId`, formats dates and totals in the resume language (`labels.ts`, `dates.ts`), and allows
  only http(s)/mailto/tel links and https or PNG/JPEG `data:` photos. It also names the country of
  `basics.location.countryCode` in the resume language and makes a `tel:` link of the phone.
- `src/render/settings.ts`: a setting the template does not offer in its `meta.json` gets the base default, whatever was
  requested; `showSkillLevel`, `smartPageBreaks`, `font` and `language` apply to every template.
- `RenderService` inlines the CSS of the chosen font, `PAGE_CSS` and the browser script of `@repo/resume-paginator`, the
  accent colour as `--accent`, a CSP that allows no requests other than fonts and the photo, and the filled template
  inside `.pg-page.pg-measure > .pg-body`. The script then copies it onto pages and posts
  `{ type: "cvkeeper:paginated", pages, height }` to the parent window.

## Printing to PDF

- `src/print/`: `PrintService` opens the preview document in headless Chromium (`playwright-core`), waits for the
  paginator's `cvkeeper:paginated` message and prints with the page's own `@page` rules, so the PDF has the pages the
  preview shows. One browser (`PrintBrowser`) is shared, launched on the first print and again after a crash;
  `CHROMIUM_PATH` points at a system Chromium, otherwise Playwright's build is used (install command in the root
  `AGENTS.md`). The renderer's tests print with the real browser, so they need it too.
- The printed page has no network: it is opened at `http://print.invalid/` and every request is answered in-process
  (`print-requests.ts`): the document, font files from disk, nothing else. So resume data cannot make the server fetch
  a URL, and an https photo is left out of the PDF (the workplace stores photos as `data:` URLs). Keep it that way.
- Chromium starts with `--font-render-hinting=none`: hinting on Linux changes the widths of characters, which moved
  paragraphs to another page than in the preview.
- `Dockerfile` (built from the repository root) installs production dependencies and Playwright's Chromium with its
  system libraries (Debian, not Alpine) and runs as `node` on port 3004; run it with `init: true` / `--init` so
  Chromium's child processes are reaped. It builds with `pnpm --filter "renderer..."`, not turbo: the root `turbo.json`
  names `@repo/api-client`, which the pruned repository lacks.
- At most 2 prints run at once and 16 wait; more get a 503, as does a print that takes over 20 s.
- The places are shared among users (`Limiter`): a user has one running print and up to 3 waiting, and a free place
  goes to the longest waiting print of a user who has none running. A user gets at most 30 PDFs an hour (`PrintQuota`,
  a sliding window; refused and failed prints do not count). Over either limit the answer is a 429 with `Retry-After`.
  Both live in memory, so they hold for one renderer and start over with a restart: they protect the service, while the
  limit of a plan is counted by `api` in its database.
- The generated API client reads binary answers as text, so the workplace asks for the PDF with axios
  (`responseType: "blob"`) in `src/features/resumes/api.ts`.

## Templates

- One folder per template in `src/library/<id>/`: `meta.json` (id, offered settings with
  defaults), `template.hbs`, `style.css` and `locales/<language>.json` with `{ name, description }` for every language
  of `RESUME_LANGUAGES`. The folder name is the id. Adding a template means adding its folder: there is no other
  registry. A missing or blank locale fails the service at startup. `nest-cli.json` copies the folder to
  `dist/library`.
- The font is the `font` setting (`src/fonts/fonts.ts`), the same list in the api's `ResumeSettingsDto` and the
  workplace's `settings.ts`: change all three together. A template never names a font: its `style.css` uses `var(--font)`.
  - Arial (default) and Times New Roman are system fonts, so the HTML needs no font files and looks the same saved to a
    file or opened on another host. The Docker image has neither: it prints with Liberation Sans and Serif, which
    Playwright's `--with-deps` installs and whose characters are as wide, so lines and pages break as in the preview.
    They have only regular and bold: weights 500 and 600 show as those two.
  - Roboto and Inter load from the font route in the weights of `VARIANTS`; a template that needs another weight adds it there.
  - A new font needs Latin and Cyrillic letters, and either a package of files or a stand-in of the same width in the
    image. Print the sample with every template and check it with `pdffonts` and `pdftotext`.
- A saved resume stores the font's id: never rename or remove one without migrating those rows.
- A template id is stored in saved resumes (api `Resume.templateId`): never rename or delete a template folder
  without migrating those rows.
- Templates are loaded once when `NODE_ENV=production`, otherwise read again on every request, so edits show up
  without a restart.
- Handlebars runs with `knownHelpersOnly`: the only helpers are `icon` (SVG by name from `src/render/icons.ts`) and `eq`.
  Never add a helper that returns unescaped data.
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
  model does not expose them) and `meta`. A field added to the view model goes into all templates at once.
- Every link is printed as text (`urlLabel`, the link without its scheme), not only put behind a name: on paper and to a
  parser a hidden link is lost. Entries show it on a line of its own (the `link` partial, `.cv-link`). Skill levels
  follow the name in brackets, `Frontend (Expert)`, as language fluency does, only with the `showSkillLevel` setting
  (off by default).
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
