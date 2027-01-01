# Error reports

Repository-wide rules are in the root `AGENTS.md`.

- `main.ts` of `api` and `renderer` calls `startErrorReports('<service>')`; without `SENTRY_DSN` it does nothing.
  `configureApp` calls `useErrorReports(app)`, which reports every answer of 500 and above except 503.
- The server of `web` does the same in `instrumentation.ts`, with `@repo/error-reporting/reports`, which is without Nest:
  the package index is for the services. Next.js gives it every failed request, and goes on after an error nobody caught,
  so `exitOnCrash` is off there. The state of the module is one for the process, as Next.js bundles several copies.
- On a deploy the process ends right after the shutdown hooks of Nest, so `api` waits for its reports
  in `onApplicationShutdown` (`flushErrorReports`): the hooks before it run while requests are still open.
- Every failed print is reported once, by the one who knows the cause: `renderer` its 5xx (a full queue and a timeout
  too), `api` a `renderer` that refuses or does not answer, the workplace a lost connection or an answer of the gateway.
  Limits (403, 429) are not failures.
- CI uploads the source maps of both browser apps (`images` of `ci.yml`) to the release `<app>@<number of the pull
  request>` under `app://<path of the file>`. `reportClientError` gives a report the same release, from the version the page
  sends, and the same `abs_path`: change them together. The maps are in no image (stage `maps` of the Dockerfiles).
- **A report must never hold user data.** It is built from a list of allowed parts (`describe-error.ts`): the type, the
  codes, the calls of the stack, the route pattern. Messages can quote a resume or an email, so only those that match
  `SAFE_MESSAGES` are sent; the rest stay in the container's log. For the same reason the package uses `@sentry/core`
  alone, which collects nothing by itself (and takes about 20 MB instead of the 67 MB of `@sentry/node`): do not
  replace it with a full SDK or add its integrations.
- The same error is reported once an hour per process, so an outage does not use up the quota.
- What the Content-Security-Policy of the workplace blocks comes the same way (`csp`). It names the site of a script only:
  that of a picture or a link may come from a resume.
- The workplace sends its errors to `POST /api/client-errors` of `api` (`features/error-reports`), which passes them on
  with `reportClientError`: the browser holds no DSN, and its message goes through the same `SAFE_MESSAGES`. The browser
  sends only the type, the calls of its own bundle (paths, no site) and the page as a pattern (`/profiles/:id`); the DTO
  refuses anything else. What both browser apps do is in `src/browser.ts`. Do not add a Sentry SDK to a frontend.
- The pages of `web` send theirs to `POST /api/site-errors`, as their visitors have no account. Anyone can make a report
  up, so it is limited by IP address and in total (`maxPerDay`), and may hold less: files of `/_next/static/` only (an
  inline script has the address of its page) and a page of `SITE_PAGES`, `/r/:code` or `/o/:code`, never what was typed.
- Errors of browsers go to a Sentry project of their own,
  `SENTRY_CLIENT_DSN` of `api` (to `SENTRY_DSN` while it is unset), so the noise of browsers stays apart from errors of
  the services.
