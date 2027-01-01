# @repo/error-reporting

Reports unexpected errors to Sentry without personal data.

- **Built from an allowed list.** A report holds the error type, codes, calls of the stack and the route pattern. A message
  is sent only if it is known to be safe, because it could quote a resume or an email.
- **Small.** It uses `@sentry/core` alone, which collects nothing by itself.
- **Quiet.** The same error is reported once an hour per process.
- **Browser errors too.** The app and the site send them to `api`, which passes them on, so the browser holds no Sentry key.

```bash
pnpm --filter @repo/error-reporting test
```
