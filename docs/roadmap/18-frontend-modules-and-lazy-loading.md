# 18. Frontend modules and lazy loading

Every page of the workplace is a file of its own (`routes.tsx`). What comes before the sign-in form is still about 310 KB
of JavaScript, gzipped (December 2026).

- Code of one audience lives in its own folder (`features/company`, later perhaps `features/recruiting`); shared
  features stay outside. Audience folders do not import each other, enforced by an ESLint rule.
- **One dictionary at a time in the workplace.** All five are in the main bundle: about 48 KB of its 310 KB (gzip), while
  a user needs one, so about 38 KB are loaded for nothing, and each new language adds about 10 KB. Take the
  language from `openInterface`, load its dictionary with a dynamic `import()` before the first render, and show a way to
  retry when it does not load. The language changes in place, so load the new dictionary before switching to it.
- **Not for the servers.** `web` keeps all its dictionaries in memory: a few hundred kilobytes, read once, while the
  pages are built ahead and the browser gets only the texts of its page. `renderer` holds a few short texts per language,
  and `api` and `auth` have no dictionaries.
