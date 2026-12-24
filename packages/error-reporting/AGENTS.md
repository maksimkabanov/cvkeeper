# Error reports

Repository-wide rules are in the root `AGENTS.md`.

- `main.ts` of `api`, `auth` and `renderer` calls `startErrorReports('<service>')`; without `SENTRY_DSN` it does nothing.
  `configureApp` calls `useErrorReports(app)`, which reports every answer of 500 and above except 503.
- An error that is caught and only logged (mail, background jobs) is not seen there: add
  `reportError(error, { operation: '<what-failed>' })` next to the log line. `operation` is a fixed text of ours, never
  built from data.
- On a deploy the process ends right after the shutdown hooks of Nest, so `api` and `auth` wait for their reports
  in `onApplicationShutdown` (`flushErrorReports`): the hooks before it run while requests are still open.
- Every failed print is reported once, by the one who knows the cause: `renderer` its 5xx (a full queue and a timeout
  too), `api` a `renderer` that refuses or does not answer, the workplace a lost connection or an answer of the gateway.
  Limits (403, 429) are not failures.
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
  refuses anything else. Do not add a Sentry SDK to a frontend. They go to a Sentry project of their own,
  `SENTRY_CLIENT_DSN` of `api` (to `SENTRY_DSN` while it is unset), so the noise of browsers stays apart from errors of
  the services.
