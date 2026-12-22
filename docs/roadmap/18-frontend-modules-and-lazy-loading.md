# 18. Frontend modules and lazy loading

The workplace loads almost all pages at once: about 400 KB of JavaScript, gzipped (December 2026). Only the JSON
editor and the admin pages are loaded lazily.

- The other pages load through `React.lazy` too.
- Code of one audience lives in its own folder (`features/company`, later perhaps `features/recruiting`); shared
  features stay outside. Audience folders do not import each other, enforced by an ESLint rule.
- A tab left open over a deploy asks for chunks the new image no longer has: handle `vite:preloadError` with one reload,
  without losing unsaved edits.
- **One dictionary at a time in the workplace.** All five are in the main bundle: about 48 KB of its 398 KB (gzip), while
  a user needs one, so about 38 KB are loaded for nothing, and each new language adds about 10 KB. Take the
  language from `openInterface`, load its dictionary with a dynamic `import()` before the first render, and show a way to
  retry when it does not load. The language changes in place, so load the new dictionary before switching to it.
- **Not for the servers.** `web` keeps all its dictionaries in memory: a few hundred kilobytes, read once, while the
  pages are built ahead and the browser gets only the texts of its page. `renderer` holds a few short texts per language,
  and `api` and `auth` have no dictionaries.
