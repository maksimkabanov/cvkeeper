# Accounts, sign-in and plans

The module of `api` that issues tokens. Below, `auth` is this module and `api` the rest.
How sign-in works and why is in [`docs/auth.md`](../../../../docs/auth.md); this file holds what a change must not break. Key handling is in the root `AGENTS.md`.

## Tests

- A flow is tested over HTTP in the `*.http.spec.ts` of its folder, with `useAuthApp()` from `test/auth/auth-app.ts`: the whole
  module over an in-memory database (`test/auth/fake-prisma.ts`), with helpers for accounts, devices and emailed codes.
- What needs a real Postgres (requests at the same moment, transactions that fail) is tested the same way in
  `test/auth/*.e2e-spec.ts`: the database in memory neither locks nor rolls back.

## Tokens

- Tokens travel only in httpOnly cookies, never in a body. Refresh tokens are issued and verified only here.
- Whatever starts a session, ends all of them, issues a code or changes the email or password locks the `Account` row first
  in its transaction (`lockActiveUser`) and refuses when what the request proved no longer holds (`lockUnchangedUser`):
  a check before the transaction misses a parallel change. After a change pass `createSession` the row it returned.
  Tested in `test/auth/session-end.e2e-spec.ts`.
- Access tokens have no `aud` claim, and `CommonJwtStrategy` rejects a token that has one: a token for any other purpose, should
  one be needed again, must carry it.

## Accounts

- Emails are stored trimmed and lower-cased: put `@NormalizeEmail()` on every email in a DTO and look users up with
  `findUserByEmail`. A write that sets `Account.email` needs `.catch(rethrowTakenEmail)`: a check before it misses a
  parallel request.
- The rules of a new password stand in `new-password.ts` and, for the forms, in `packages/ui/src/lib/password.ts`: change
  both together. They never apply to signing in, as older accounts may have a password that breaks them.
- Put `@NewPassword()` on a password that is being set, never on one that is checked, and `@CleanText()` on every other text a
  person types and the database keeps.
- To add a row only when there is none, use `createMany` with `skipDuplicates`: of two `upsert` at once Prisma fails one.
- A wrong password of a signed-in user gets 403, not 401: clients answer a 401 by refreshing the session.
- A changed or reset password and a changed email end all sessions; the device that made the change gets a new one, except
  after a reset. They also end a pending email change, and a changed email ends every code, as one may lie in the old
  mailbox.
- Deleting an account is one transaction, `AccountErasure.erase`: every way to delete one goes through it. A new table of
  this module with user data must be added there, one of the rest of `api` to `UsersService.deleteUserData`, which it calls.
- A transaction that locks both rows of accounts (`lockActiveUser`) and what the rest of `api` locks (`lockUser`, `lockCompany`)
  takes those of accounts first.
- A deleted account keeps its `Account` row with `deletedAt`, without name, email and password: look users up only with
  `findUserByEmail` and `findActiveUser` (`users.ts`), which never return it. What counts toward a limit (email
  codes, counters in `api`) is kept, not deleted, so deleting an account does not start the limits anew.
- A new account of an email whose account was deleted inherits its `limitsId`, which goes into the access token. Count
  a new per-user limit by `limitsId`, not by `id`.

## Sign-in with Google

- A person is known by `Account.googleSub`. The email decides only the first time, and only while `ownsMailbox` holds: Google
  confirms an address of another provider once, so `email_verified` alone does not say whose it is now.
- Connecting an account whose email was never confirmed takes away its password, codes and name: who made it may be waiting for the
  owner of the email. An account of a company is never connected.
- `passwordHash` may be empty (`noPassword` of `GET /api/auth/me`). Such an account sets a password with `forgot-password`, and whatever
  asks for the password goes on asking: do not let a session alone change the email or delete the account.
- Every way to make an account spreads `inheritedByEmail` into it.
- The protocol (`state`, `nonce`, PKCE, what an ID token must say) is up to `openid-client`: write no check of it by hand.

## Accounts of companies

- The company chose the email and alone deletes the account: a new way to change an email or to delete an account calls
  `assertOwnAccount` (403 `COMPANY_ACCOUNT`).
- A deactivated account keeps everything but its sessions. `login` tells it after the password (403 `ACCOUNT_DEACTIVATED`), and
  a new way to start or renew a session calls `assertNotDeactivated`. `stopEmployeeAccount` stops the access tokens too.
- The 409 for an email that is in use never says whose account it is, and counts as an invitation, or a company could find out of
  any number of emails whether they have an account.
- The account of an owner takes the other accounts of the company along, in one transaction. Whoever changes the accounts of a
  company or its invitations locks the row of the owner first (`lockActiveUser`), or an account may be left behind.

## Deleting an account

An access token stays valid for up to 15 minutes after the deletion, so the id is kept in `User` with `deletedAt`, and
every write of a deleted user is refused (401) inside the transaction of that write (`UsersService.lockActive`). A service of
its own that stores data of a user must do the same and learn of the deletion.

After a dump is restored, `src/delete-accounts-again.ts` deletes again the accounts it brought back (`deploy/README.md`).

## Admin

- `Account.role` is given only by hand in the database. An admin route goes into `AdminController`, whose guard reads the
  role from the database on every request. No answer about an account names the role but `GET /api/auth/me` of an admin.
- The public document (`/docs/auth/`) names nothing of the admin part: tag admin routes `admin`, and do not mention an admin in
  the descriptions of the others.
- `Account.features` (rare tools given by an admin) only decides what the workplace shows: what must be refused to the
  others needs a check in the service that holds the data.

## Plans

- `AccountPlansService` is the only place that changes who has which plan, always after `lockPlans`, so that the changes
  of one account wait for each other. `Entitlements` reads the same table and enforces the limits: a change holds at once.
- A company has the `limitsId` of its owner, so its plans and those the owner had alone stand side by side there: a change
  touches one kind only (`planCodes`).
- Prices are in `plans/plans.ts`, limits in `src/entitlements/plans.ts`. The site repeats both in words (`content/features`,
  `about`, `business`): change all of them together, in every language.
- A `PlanRequest` keeps the price of its day: never update it when a price changes.

## Requests of companies

- `business-requests` is the one public route that stores what a stranger typed: keep its captcha, its limit by IP address and
  `BUSINESS_REQUESTS_A_DAY`.
- No email goes to the address in the request: nobody has proved it is theirs, and we would mail whomever a stranger names.

## Notices to us

- A new request of a company, request for a plan or message of feedback sends an email to us (`CONTACT_EMAIL`) with
  `CodeMailService.sendAdminNotice`. It says only what waits and links to the admin page, never who wrote or what: the privacy
  policy names no copy of these texts in a mailbox. Whatever else waits for an answer in the admin pages gets one too.

## Email codes

- The daily limits count `EmailCode` rows, so the cleanup must keep them for at least a day. Raise `RESEND_CODES_A_DAY`
  when the Resend plan changes.
- Two mail servers (`MailVia` in `mail/mail.service.ts`): only `VERIFY_EMAIL` codes go through Resend, while
  `RESEND_CODES_A_DAY` lasts and it did not fail in the last 10 minutes; all other mail goes through our own Postfix
  (`OWN_SMTP_*`), and so does a mail Resend refuses. Choose the server only in `CodeMailService`, and record it in
  `EmailCode.sentVia`: the Resend quota counts those rows.
- On a deploy `api` first sends the mail it has begun (`CodeMailService.onApplicationShutdown`). Two silent servers in a
  row (`SMTP_TIMEOUTS` in `mail/mail.service.ts`) must fit into its `stop_grace_period` in `deploy/docker-compose.yml`.
- A route that sends a code answers `checkSpam` (`CodeSentDto`, and the 403 of `login` for an unverified email). On a
  public route it must be the same for any email: `CodeMailService.verificationCheckSpam()`, asked before the lookup,
  or a constant. Only `register` waits for the mail (`sendCode(..., { wait: true })`).
- Over a limit nothing is sent and the last code stays valid. The limit of all users (`EMAIL_CODES_A_DAY`) is told on
  every route that sends a code: 503 `SERVICE_LIMIT_REACHED` with `availableAt`, checked with
  `CodeMailService.assertCodesLeftToday()` before the account is looked up (or made), so it is the same for any email.
- The limits of one account tell whether it exists: only `change-email` tells them, to the signed-in user, as 429
  `LIMIT_REACHED` (`limit-reached.ts`) with `metric` `emailCodes` or `emailChanges` (once in 30 days). The other routes
  stay silent. A 429 without a body code is the one-minute cooldown.

## Emails

- The HTML does not escape its texts: never put anything a user wrote into it, the name of a company included.

## Nothing reveals an account

- `resend-verification` and `forgot-password` answer success for any email (or the 503 of the daily limit, for any
  email too).
- A public route that looks an account up by email needs `@HoldEveryAnswer()` or `@HoldErrors()`
  (`answer-time-floor.ts`), and must not await slow work that happens only for an existing account, such as mail.
  `register` is the exception: it answers 409 for a taken email anyway.
