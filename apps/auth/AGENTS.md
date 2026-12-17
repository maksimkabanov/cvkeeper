# apps/auth

NestJS auth service with Prisma (port 3001). The only service that issues tokens. Repository-wide rules, including key handling, are in the root `AGENTS.md`.

## Layout

`src/app.controller.ts` holds every route; the logic lives in one service per concern, all provided by `AppModule`:

- `src/sign-in/sign-in.service.ts`: register, email verification, login, current user.
- `src/password-reset/password-reset.service.ts`: forgot and reset password.
- `src/tokens/token.service.ts`: issuing sessions, refresh rotation, logout, revoking all of a user's tokens.
- `src/captcha/captcha.service.ts`: the sign-up captcha.
- `src/account`: changing the password, deleting an account, and having `api` delete its data.
- `src/email-change/email-change.service.ts`: changing the email with a code sent to the new one.
- `src/cleanup/cleanup.service.ts`: deletes refresh tokens and email codes a day after they stopped working, on start and
  once a day.
- `src/mail/code-mail.service.ts`: issuing an email code and mailing it.

Specs that exercise several services together (`src/email-flows.spec.ts`, `src/remember-me.spec.ts`) wire them with `test/auth-services.ts`.

## HTTP setup and tests

- `src/configure-app.ts`: trusted proxies, cookie parser, global `ValidationPipe` with `whitelist` + `forbidNonWhitelisted`.
- Tests use the in-memory Prisma fake in `test/fake-prisma.ts` (see `src/email-flows.http.spec.ts`).

## Tokens and cookies

- `CommonJwtStrategy` (in `@repo/common-auth`) pins `algorithms: ['RS256']`, so HS256 tokens forged with the public key and `alg: none` tokens are rejected.
- Refresh tokens are issued and verified only here, with an HS256 secret (`JWT_REFRESH_SECRET`, read via `getJwtRefreshSecret()` in `src/refresh-secret.ts`). Their strategy and guard live in `src/jwt-refresh.strategy.ts`, not in `@repo/common-auth`.
- Lifetimes live in `src/token-lifetimes.ts`: access tokens 15 minutes; refresh tokens 7 days, or 400 days with "remember me" (`rememberMe` on login/register). Without it both auth cookies are session cookies (no `maxAge`); with it they are persistent. The choice is stored in `RefreshToken.persistent` and carried over on every refresh rotation.
- Tokens travel only in the httpOnly `access_token` / `refresh_token` cookies (options in `src/auth-cookies.ts`, `Secure` when `NODE_ENV=production`); sign-in answers carry only `user` in the body, never tokens.
- `refresh` revokes the old token with a conditional update, so of two parallel requests with one token only one gets a new pair. Every refresh token has a random `jti`, so its hash (a unique column) never repeats.

## Emails and accounts

- Emails are stored and looked up trimmed and lower-cased: `normalizeEmail` / `@NormalizeEmail()` in `src/email.ts`, applied in every DTO with an email and in `findUserByEmail` (`src/users.ts`).
- A new account must confirm its email before it gets a session: `register` only creates the user and emails a 6-digit code; `POST /api/auth/verify-email` checks it and signs in. `login` of an unverified user answers 403 and emails a fresh code.
- `forgot-password` + `reset-password` set a new password with a code and revoke all refresh tokens.
- `change-password` (signed in, with the current password; a wrong one gets 403) revokes all refresh tokens and gives the asking device a new session with its old "remember me" choice. Other devices are out once their access token expires (15 minutes at most).
- `change-email` (signed in, with the current password) emails a code to the new address; `confirm-email-change` checks it,
  changes the email and renews sessions like `change-password`. The address is stored with the code (`EmailCode.newEmail`)
  and is the only one the code confirms. The old address gets a notice. Within the resend cooldown or over a daily limit `change-email` answers
  429, as the last code may have gone to another address.
- A changed email ends all codes of the user (a reset code may lie in the old mailbox); a changed or reset password ends
  a pending email change.
- `User.email` is unique. A write that sets it needs `.catch(rethrowTakenEmail)` (`src/users.ts`), which answers 409: a check
  before the write misses a parallel request.
- Codes live in `EmailCode` (SHA-256 hash only), managed by `src/email-codes/email-code.service.ts`: 15 minutes, 5 attempts, one new code per user and purpose a minute and 10 in 24 hours. All users together get at most 90 in 24 hours (Resend's free plan sends 100 emails a day); reaching that is reported to Sentry. Over a limit no code is sent and the last one stays valid; raise `EMAIL_CODES_A_DAY` when the mail plan changes. The limits count `EmailCode` rows, so the cleanup must keep them for at least a day.
- `resend-verification` and `forgot-password` answer success whether or not the account exists; keep it that way.
- Mail goes over SMTP (`nodemailer`, `src/mail`), configured by `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`. Without `SMTP_HOST` the emails are only logged, and in production (`NODE_ENV=production`) the service refuses to start. Locally use Mailpit from `docker-compose.dev.yml` (SMTP on `localhost:1025`). Production (`deploy/docker-compose.yml`) sends straight to Resend's SMTP (`deploy/README.md`, Mail).

## Sign-up captcha

- `register` checks a Cloudflare Turnstile token (`captchaToken`) before anything else and answers 403 without a valid
  one. `GET /api/auth/captcha` gives the form the site key, `null` when the captcha is off.
- Keys: `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`, both or neither (then the captcha is off, in production too).
  `.env.example` has Cloudflare's test keys.
- When Cloudflare cannot be asked or refuses our secret, the sign-up goes through and the log says so; a refused or
  missing token never does.

## Account deletion

- `POST /api/auth/delete-account` (`src/account`) takes the password; a wrong one gets 403, because clients answer a 401
  by refreshing the session. One transaction deletes the user, their tokens and codes and writes an `AccountDeletion`
  row. A new table with user data must be added to that transaction.
- The row is an order for `api`, sent at once and then every minute (and on start) until `api` confirms it:
  `DELETE {API_INTERNAL_URL}/internal/user-data` with a one-minute token whose audience is `ACCOUNT_DELETION_AUDIENCE`.
  `API_INTERNAL_URL` is the address inside the network, required in production, by default `http://127.0.0.1:3002`.

## Rate limits

- Public routes are rate-limited per client IP and route with `@nestjs/throttler` (`src/rate-limits.ts`): `login`, `verify-email`, `reset-password`, `change-password`, `confirm-email-change`, `delete-account` 10 a minute; `register`, `resend-verification`, `forgot-password`, `change-email` 5 a minute; over the limit they answer 429. Counters live in memory of one process.
- `X-Forwarded-For` is trusted from loopback and private networks (`TRUSTED_PROXIES` in `configure-app.ts`).

## Answer time

- The time of an answer must not tell whether an account exists. `src/answer-time-floor.ts` holds answers back until
  500 ms after the start of the request: `@HoldEveryAnswer()` on `forgot-password` and `resend-verification`,
  `@HoldErrors()` on `login`, `verify-email` and `reset-password`. A new public route that looks an account up by email
  needs one of them.
- `CodeMailService.sendCode` does not wait for the mail server, which may take longer than the floor; failures are only
  logged, and on shutdown the service waits for mail in progress. Never await slow work there that happens only for an existing account.
- `register` is not covered: it answers 409 for a taken email anyway.
