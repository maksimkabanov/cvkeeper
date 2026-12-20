<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Promo pages

- The site promises only what the product does today. When a feature ships, add it to the texts (`home`, `templates`, `faq`
  in `locales/*.json`, all three languages) in the same PR; when a limit or a paid plan appears, change "free" there too.
- Pages get their language from the address (`app/[locale]`), and all of them are built ahead. Read texts as
  `resources[locale].home...` (typed); a client component gets only the texts it shows, as props, so the dictionaries stay
  out of the browser bundle.
- A new page goes into `SITE_PAGES` of `lib/site.ts` (sitemap and `hreflang`) and takes its metadata from `pageMetadata`.
- Pictures of resumes are real pages: `pnpm --filter web capture:templates` draws them with the built renderer from
  `locales/sample-resume/*.json` into `assets/` (the sharing pictures too, with the hero's title). Run it after
  `pnpm build` when a template, a sample or the hero's title changes. `assets/templates/index.ts` is generated.
- Import pictures from `assets/`: there is no `public/` folder, and the Docker image would not copy one.
- "Create a resume" links to `/workplace?signup` (`signUpPath`), which opens the sign-up form of the workplace.

## Icon and link previews

- The project has one icon, `app/icon.svg` (the same sign as `components/logo.tsx`). `pnpm --filter web draw:icons` draws
  every other size from it: `favicon.ico`, `apple-icon.png` and the pictures of `app/manifest.ts` (`assets/icons/`). The
  workplace and Swagger UI (through the gateway) show these files: do not add an icon to another app.
- A messenger sends no cookie, so the language of a preview comes from the address alone. `proxy.ts` therefore redirects
  an address without a locale to the saved language, unless that is English, the default.
- `/social/<locale>.jpg` are the sharing pictures at fixed addresses, for the workplace. The site's own pages use the
  hashed ones.

## Legal pages

- `/privacy` and `/terms` are drawn by `components/pages/legal-page.tsx` from the `privacy` and `terms` texts of
  `locales/*.json`; the owner, the contact address and the date are in `lib/legal.ts`. Change all three languages
  together and set `LEGAL_UPDATED`.
- The privacy policy must stay true: a change that stores new personal data, sets a cookie, sends data to another company
  or changes how long data or backups are kept (`deploy/docker-compose.yml`) updates it in the same PR.
- Both pages and `/faq`, which names the address too, are sent with `Cache-Control: no-transform` (`next.config.mjs`), or Cloudflare hides the contact address.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
