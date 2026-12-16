<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

<!-- END:nextjs-agent-rules -->

## Legal pages

- `/privacy` and `/terms` are drawn by `components/pages/legal-page.tsx` from the `privacy` and `terms` texts of
  `locales/*.json`; the owner, the contact address and the date are in `lib/legal.ts`. Change all three languages
  together and set `LEGAL_UPDATED`.
- The privacy policy must stay true: a change that stores new personal data, sets a cookie, sends data to another company
  or changes how long data or backups are kept (`deploy/docker-compose.yml`) updates it in the same PR.
- Both pages are sent with `Cache-Control: no-transform` (`next.config.mjs`), or Cloudflare hides the contact address.
