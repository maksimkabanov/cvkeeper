<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Promo pages

- The site promises only what the product does today. When a feature ships, add it to `content/features` and
  to the texts (`home`, `templates` in `locales/*.json`), every language, in the same PR; when a limit or a paid plan appears, change "free" there too.
- Pages get their language from the address (`app/[locale]`), and all of them are built ahead. Read texts as
  `resources[locale].home...` (typed); a client component gets only the texts it shows, as props, so the dictionaries stay
  out of the browser bundle.
- An address without a locale (`/`, `/faq`) stays as it is: `proxy.ts` shows the page in the language of the
  browser, then the English one, and no shared cache may keep the answer. Its canonical address is the one with the
  locale. On such a page `usePathname()` differs between the build and the browser: what is drawn from it must be the
  same for both (`withLocale`).
- The home page sells one system: experience, vacancies, versions and letters in one place, so the twentieth vacancy does not start
  from zero. It never compares itself with an AI chat, LinkedIn or another product by name: what the system does is described so
  that the reader sees the difference. No numbers, clients or hours saved that we cannot show.
- Companies get one line there with a link to `/business`, and nothing else on the page: do not mix the two audiences. Who needs
  only a resume must not have to read about vacancies.
- Promise only what is kept: vacancies and versions until they are deleted, letters for 30 days, edits for 7.
- `Price` names the free limits and the month of Plus with AI for who asks (`FREE_MONTH_PLAN` of `api`): when either changes,
  change it there and in `content/features/free.json`.
- Plain words on the home page: "version", not "profile", and no "ATS"
  without an explanation. No promo page names JSON Resume: only an admin is offered it (`apps/workplace/AGENTS.md`), and
  the others download their data as one file.
- The site remembers no language: the one a visitor chose is in the address, so every link of a page must keep it, also
  those to the workplace (`getLocalizedHref`, `signUpPath`). Do not bring back a cookie for it: links are loaded ahead,
  and a shared link would change the reader's language.
- `/faq` ("Features") lists everything the product can do. One feature is one file of `content/features`, in every language: read
  only that file; a new one also gets a line in `index.ts`. The name of the file is the address (`/faq#tailor`) and must not
  change. No page shows `search` of it: search engines punish hidden text.
- `/about` explains the approach to people, search engines and AI assistants in whole sentences: do not shorten it to slogans. The
  ids of its sections are addresses and must not change. Its limits must match `apps/api/src/entitlements/plans.ts`.
- `/business` is for an outsourcing company that prepares resumes of its team for a contract bid, and for nobody else. Say "we
  prepare" only next to what a manager does: the product suggests, people of the company decide. Never say that a link of an offer
  updates itself: it keeps the resumes as they were added. Its one action is the form. Prices and limits are in
  `lib/company-plans.ts` and, in words, in `content/features` (`company-start`, `free`) and `about`: they must match `api`.
- `/business/features` lists everything a company can do, a section for each feature with an address of its own (`#approvals`), the
  same in every language. A new feature for companies goes there, and out of `business.notYet` when it was named as missing.
- `/llms.txt` and the JSON-LD (`lib/structured-data.ts`) are made from the same texts: write no facts in them by hand.
- A new page goes into `SITE_PAGES` of `lib/site.ts` (sitemap and `hreflang`) and takes its metadata from `pageMetadata`.
- Pictures of resumes are real pages: `pnpm --filter web capture:templates` draws them with the built renderer from
  `locales/sample-resume/*.json` into `assets/`. Run it after `pnpm build` when a template or a sample changes.
  `assets/templates/index.ts` is generated. The sharing pictures (`assets/social/`) are drawn from `home.hero` and
  `home.vacancies` by `pnpm --filter web draw:social`: run it when the title or the vacancies change.
- Import pictures from `assets/`: there is no `public/` folder, and the Docker image would not copy one.
- A new language also needs a sample resume, `LOCALES` of `scripts/capture-templates.mjs` (then draw the pictures), the
  sharing picture and `OG_LOCALES` in `lib/site.ts`, the pattern in `next.config.mjs`, and the texts that list the
  languages (`templates`, `about`, `content/features`).

## Errors

- The rules are in `packages/error-reporting/AGENTS.md`. An error that is caught and only logged on the server needs `reportError`
  of `@repo/error-reporting/reports`.
- A new `error.tsx` must report what it shows: Next.js gives the window only errors that no page of ours catches.
- `@repo/error-reporting` is among `devDependencies` on purpose: the build bundles it, and the image does not need its Nest.

## Missing pages

- Every unknown address shows our 404 page: `[...rest]` under a language, `proxy.ts` without one, and `MISSING_FILE` of
  `next.config.mjs` for an address with a dot. A new route at the root whose address has a dot and a parameter (as
  `/social/[picture]`) must be left out of `MISSING_FILE`, or it answers 404.

## Pages behind a link

- The code is the key to the page: never in a query, a log or a `Referer`. The link preview of an offer tells nothing of it.
- What a stranger wrote is shown as text, and a resume only in the sandboxed `DocumentFrame`.

## Counting visits

- Visits, pages, sources, countries and devices are counted by Cloudflare Web Analytics (`VisitCount` in the layout of `(site)`,
  `lib/cloudflare-analytics.ts`). Do not write a counter of our own for what it can show.
- It runs only in production, never on the pages behind a link, and never for a visitor who came from them or from the app: the script
  sends the address of the page before.
- In Cloudflare keep "Enable with JS Snippet installation": the automatic modes add it to the whole domain.
- It needs no cookie and no storage. Anything that does needs a consent banner.

## Shared resumes

- For the link preview the server asks `api` at `API_INTERNAL_URL`, with the reader's IP address and never their cookies. `api`
  decides what a preview may say.
- The browser itself asks `api` for the resume (`components/shared-resume.tsx`), never the server of `web`: `api` limits readers
  by IP address and would take all of them for one. An inline script (`ASK_AHEAD_SCRIPT` of `@repo/api-client/shared-resume-ahead`)
  asks before the code of the page is loaded, and `openSharedResume` takes its answer or asks again. The script is sent as
  the text of a function: it may use nothing from outside of that function.
- The page is `noindex` by a header, not by `robots.txt`: a crawler kept out would never see it.

## Icon and link previews

- The project has one icon, `app/icon.svg` (the same sign as `logo.tsx` of `@repo/ui`). `pnpm --filter web draw:icons` draws
  every other size from it: `favicon.ico`, `apple-icon.png` and the pictures of `app/manifest.ts` (`assets/icons/`). The
  workplace and Swagger UI (through the gateway) show these files: do not add an icon to another app.
- Emails show `/apple-icon.png`, and mail programs may show `/bimi.svg` (`app/bimi.svg/route.ts`, the sign redrawn by hand in
  SVG Tiny PS) next to the sender: keep both addresses, and change the second with the icon.

## Legal pages

- `/privacy` and `/terms` are drawn by `components/pages/legal-page.tsx` from the `privacy` and `terms` texts of
  `locales/*.json`; the owner, the contact address and the date are in `lib/legal.ts`. Change every language
  together and set `LEGAL_UPDATED`.
- The privacy policy must stay true: a change that stores new personal data, sets a cookie, sends data to another company
  or changes how long data or backups are kept (`deploy/docker-compose.yml`) updates it in the same PR.
- Both pages, `/faq`, `/about` and `/business`, which name the address too, are sent with `Cache-Control: no-transform` (`next.config.mjs`), or Cloudflare hides the contact address.
