<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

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
- The first screen of the home page says the idea (one resume, a version for every job) and lists what the product does
  (`HOME_FUNCTIONS` of `lib/functions.ts`). Every line leads down to its section, in the same order. It must be obvious that more follows:
  arrows point down, at 1366x650 the title of the first section is on screen without scrolling, at 375x660 the first lines of
  the list are.
- A section of the home page has the function as its title ("Tailor a resume to a vacancy"), then in small a question, one or
  two sentences and a picture. The title and the question come from `content/features`, the rest from `home.functions`. No lists
  of points and no limits there: details are behind "Read more". Say a thing once.
- The home page is for someone who looks for a job now and has never heard of the product. A function gets a place there
  only when it alone is a reason to try the product, instead of a weaker one; the rest goes to `/faq`.
- `LiveExample` (the section on versions) is one resume that changes with the job the visitor picks
  (`lib/version-example.ts` and `home.hero.example`: every version takes its facts from the same six).
- Plain words on the home page: "version", not "profile" (a note there says that the app calls it so), and no "ATS"
  without an explanation. No promo page names JSON Resume: only an admin is offered it (`apps/workplace/AGENTS.md`), and
  the others download their data as one file.
- The home page shows a few templates as small pictures in its last function, never on the first screen: pictures of templates
  there made the product look like a gallery. All of them, and their colours, are on `/templates`.
- For companies the home page has one line on the first screen and one short block near the end; both lead to `/business`.
- The way in is quiet but always clear: "My account" in the header of every page, a small outlined "Sign up" with
  "Already have an account? Sign in" after it on the first screen of the home page, and `StartHint` (what to do next, in a sentence) at the end of the home
  page, `/tailoring`, `/templates`, `/about` and `/faq`. The pages for companies lead to their form instead.
  No large or bright button to the sign-up or to the request, no dark strip with an appeal. But when an appeal goes, a
  visitor who knows nothing must still see what to do next.
- Changing the language keeps the page and the place on it (`LanguageLinks`: a small menu in the header, the
  mobile menu and the footer). The header is one row: put no line above it.
- The site remembers no language: the one a visitor chose is in the address, so every link of a page must keep it, also
  those to the workplace (`getLocalizedHref`, `signUpPath`). Do not bring back a cookie for it: links are loaded ahead,
  and a shared link would change the reader's language.
- `/faq` ("Features") lists everything the product can do, with a search. One feature is one file of `content/features`, in every
  language: to change it, read only that file; a new one also gets a line in `index.ts`. `title` is what it does, `question` and
  `answer` are short, `search` holds other words people may type (synonyms, brands, slang, what we lack, as "Word"). No page
  shows `search`: hidden text in a page is punished by search engines. The name of the file is the address (`/faq#tailor`)
  and must not change. What companies can do is told there briefly, with a link to `/business/features`.
- `/about` is the page that explains the approach, for people, search engines and AI assistants: whole sentences that make
  sense on their own, a comparison, who the product does not suit, and the facts with the limits. Do not shorten it to
  slogans; the home page has the short version. Its sections have addresses (`/about#ats`): the ids are the same in every
  language and must not change, as others link to them. Name what is only planned as planned, and no numbers we lack.
  Its limits must match `apps/api/src/entitlements/plans.ts`.
- `/business` is for a company that offers its people to clients, and is built as the home page is: a list of functions on the first
  screen (`BUSINESS_FUNCTIONS`), then a section for each, with the same rules and the same parts (`FunctionList`, `FunctionSections`). Its
  first promise is resumes without names in one style. Companies join by request, so its one action is the form
  (`components/business/request-form.tsx`, `POST /api/auth/business-requests`), and the page says what is missing too. Prices
  and limits are in `lib/company-plans.ts` and, in words, in `content/features` (`company-start`, `free`) and `about`: they must match `apps/api/src/entitlements/plans.ts` and
  `COMPANY_PLANS` of `src/auth` of `api`. When companies can sign up by themselves, all these texts change.
- `/business/features` lists everything a company can do, a section for each feature with an address of its own (`#approvals`), the
  same in every language. A new feature for companies goes there, and out of `business.notYet` when it was named as missing.
- The yellow of the highlighter (`marker`) means one thing: this was changed for the reader. Use it for nothing else but the
  accent of a dark first screen.
- `/tailoring` shows an example of what tailoring suggests, then advice that works without the product. The example keeps the
  rules of `api`: an edit has evidence in the resume, and what the resume lacks is asked, never added.
- `/llms.txt` and the JSON-LD (`lib/structured-data.ts`) are made from the same texts: write no facts in them by hand.
- A new page goes into `SITE_PAGES` of `lib/site.ts` (sitemap and `hreflang`) and takes its metadata from `pageMetadata`.
- Pictures of resumes are real pages: `pnpm --filter web capture:templates` draws them with the built renderer from
  `locales/sample-resume/*.json` into `assets/`. Run it after `pnpm build` when a template or a sample changes.
  `assets/templates/index.ts` is generated. The sharing pictures (`assets/social/`) are drawn from `home.hero` by
  `pnpm --filter web draw:social`: run it when the title or the example changes.
- Import pictures from `assets/`: there is no `public/` folder, and the Docker image would not copy one.
- "My account" leads to `/workplace/login` (`signInPath`), "Sign up" and the small "Create a resume" of a shared
  resume to `/workplace/register` (`signUpPath`). Both send a signed-in user on to the profiles.
- A new language also needs a sample resume, `LOCALES` of `scripts/capture-templates.mjs` (then draw the pictures), the
  sharing picture and `OG_LOCALES` in `lib/site.ts`, the pattern in `next.config.mjs`, and the texts that list the
  languages (`templates`, `about`, `content/features`).

## Pages behind a link

- `/r/<code>` (a resume) and `/o/<code>` (an offer of a company) are one page each for all links: `proxy.ts` rewrites the
  address and forbids indexing, the browser reads the code from the address. Their common parts are in
  `components/shared-page.tsx`.
- The code is the key to the page: never in a query, a log or a `Referer`. The link preview of an offer tells nothing of it.
- What a stranger wrote is shown as text, and a resume only in the sandboxed `DocumentFrame`.

## Counting visits

- `VisitCount` in the layout of `(site)` counts a visit in the browser (`apps/api/AGENTS.md`, Counts of the site). Keep it out
  of the pages behind a link: the privacy policy says that opening one is not counted.
- No cookie, storage or script of another company for it.

## Shared resumes

- `/r/<code>` shows a resume shared by a link, and `/r/<handle>/<name>` one whose owner gave it a name: `sharedKeyOf` makes
  the one key of both that the routes of `api` take. `proxy.ts` answers every such address with the one page `app/[locale]/r`
  and hands it the code in a header, so unknown codes fill no cache.
- The link preview is all that differs between links (`lib/shared-preview.ts`): the server asks `api` for it at
  `API_INTERNAL_URL`, passes on the reader's IP address and never their cookies, and waits 2 seconds at most. Any failure,
  and a resume for signed-in users, gives the general preview. `api` decides what a preview may say.
- `htmlLimitedBots` puts the tags into the head for everyone, as not every messenger is on the list of Next.js. The
  pictures are under `/api/`, so `robots.ts` allows them.
- The browser itself asks `api` for the resume (`components/shared-resume.tsx`), never the server of `web`: `api` limits readers
  by IP address and would take all of them for one. An inline script (`ASK_AHEAD_SCRIPT` of `@repo/api-client/shared-resume-ahead`)
  asks before the code of the page is loaded, and `openSharedResume` takes its answer or asks again. The script is sent as
  the text of a function: it may use nothing from outside of that function.
- While the service is busy the reader waits: `openSharedResume` of `@repo/api-client/shared-resume` asks again with the
  ticket of the tab and says what to show (`wait-notice`). Any other wait shows the same (Waiting for a turn
  in the root `AGENTS.md`), as "Download PDF" does (`sharedPdfAddress`). A PDF is downloaded from its own address: browsers inside
  apps ignore `blob:` ones.
- The document is a stranger's: it stays in an iframe without `allow-same-origin`, and only its height is taken from it.
- "Sign in" of a resume for signed-in users leads to `/workplace/login#/r/<code>`, and the workplace back to it. The address
  stays after `#`, which no server sees: whoever has it can open the resume.
- The page is `noindex` by a header, not by `robots.txt`: a crawler kept out would never see it. Only its title and
  link preview say outside the iframe whose resume it is, and only when anyone may open it.

## Icon and link previews

- The project has one icon, `app/icon.svg` (the same sign as `logo.tsx` of `@repo/ui`). `pnpm --filter web draw:icons` draws
  every other size from it: `favicon.ico`, `apple-icon.png` and the pictures of `app/manifest.ts` (`assets/icons/`). The
  workplace and Swagger UI (through the gateway) show these files: do not add an icon to another app.
- Emails show `/apple-icon.png`, and mail programs may show `/bimi.svg` (`app/bimi.svg/route.ts`, the sign redrawn by hand in
  SVG Tiny PS) next to the sender: keep both addresses, and change the second with the icon.
- A messenger sends no cookie, so the language of a preview comes from the address alone. An address without
  a locale has a preview in the language the messenger asks for, mostly English; share one with a locale to fix it.
- `/social/<locale>.jpg` are the sharing pictures at fixed addresses, for the workplace. The site's own pages use the
  hashed ones.

## Legal pages

- `/privacy` and `/terms` are drawn by `components/pages/legal-page.tsx` from the `privacy` and `terms` texts of
  `locales/*.json`; the owner, the contact address and the date are in `lib/legal.ts`. Change every language
  together and set `LEGAL_UPDATED`.
- The privacy policy must stay true: a change that stores new personal data, sets a cookie, sends data to another company
  or changes how long data or backups are kept (`deploy/docker-compose.yml`) updates it in the same PR.
- Both pages, `/faq`, `/about` and `/business`, which name the address too, are sent with `Cache-Control: no-transform` (`next.config.mjs`), or Cloudflare hides the contact address.
