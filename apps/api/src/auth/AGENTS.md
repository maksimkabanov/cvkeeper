# Accounts, sign-in and plans

The module of `api` that issues tokens; a service of its own until December 2026, so below `auth` is this module and `api` the rest.
How sign-in works and why is in [`docs/auth.md`](../../../../docs/auth.md); this file holds what a change must not break. Key handling is in the root `AGENTS.md`.

## Layout

`auth.controller.ts` holds every route but those of the admin (`admin/admin.controller.ts`); the logic lives in one service
per concern, in a folder of its own. Limits and lifetimes are constants next to the code that applies them (`token-lifetimes.ts`, `rate-limits.ts`,
`email-codes/email-code.service.ts`, `cleanup/cleanup.service.ts`): read them there.

The rest of `api` imports only what `index.ts` exports, which ESLint checks. This module calls services and functions of the
rest directly, in its own transaction where both change something.

## Tests

- A flow is tested over HTTP in the `*.http.spec.ts` of its folder, with `useAuthApp()` from `test/auth/auth-app.ts`: the whole
  module over an in-memory database (`test/auth/fake-prisma.ts`), with helpers for accounts, devices and emailed codes.
- What needs a real Postgres (requests at the same moment, transactions that fail) is tested the same way in
  `test/auth/*.e2e-spec.ts`: the database in memory neither locks nor rolls back.
- Give every test an email of its own: the tests of a file share the database.
- A service gets a unit spec only for what HTTP cannot show (expiry, limits, failures). Do not test one rule in both.

## Tokens

- Tokens travel only in httpOnly cookies, never in a body.
- Refresh tokens are issued and verified only here, with `getJwtRefreshSecret()`; their strategy and guard do not belong
  in `@repo/common-auth`.
- A refresh token works once: it is revoked with a conditional update, so of two parallel requests one gets a new pair.
- Whatever starts a session, ends all of them, issues a code or changes the email or password locks the `Account` row first
  in its transaction (`lockActiveUser`) and refuses when what the request proved no longer holds (`lockUnchangedUser`):
  a check before the transaction misses a parallel change. After a change pass `createSession` the row it returned.
  Tested in `test/auth/session-end.e2e-spec.ts`.
- Access tokens have no `aud` claim, and `CommonJwtStrategy` rejects a token that has one: a token for any other purpose, should
  one be needed again, must carry it.
- "Remember me" is stored with the refresh token and carried over whenever a session is renewed.

## Accounts

- Emails are stored trimmed and lower-cased: put `@NormalizeEmail()` on every email in a DTO and look users up with
  `findUserByEmail`. A write that sets `Account.email` needs `.catch(rethrowTakenEmail)`: a check before it misses a
  parallel request.
- The rules of a new password stand in `new-password.ts` and, for the forms, in `packages/ui/src/lib/password.ts`: change
  both together. They never apply to signing in, as older accounts may have a password that breaks them.
- Put `@NewPassword()` on a password that is being set, never on one that is checked, and `@CleanText()` on every other text a
  person types and the database keeps.
- To add a row only when there is none, use `createMany` with `skipDuplicates`: of two `upsert` at once Prisma fails one.
- No session before the email is confirmed. So an account not confirmed in 7 days is deleted here alone: the
  rest of `api` holds nothing of it.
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

- `google`: off without its key. The browser opens `GET /api/auth/google` and comes back to `callback`, which redirects to the
  sign-in form with the outcome (`GoogleProblemCode`) in every case, errors included: these two are pages, never JSON.
- A person is known by `Account.googleSub`. The email decides only the first time, and only while `ownsMailbox` holds: Google
  confirms an address of another provider once, so `email_verified` alone does not say whose it is now.
- Connecting an account whose email was never confirmed takes away its password, codes and name: who made it may be waiting for the
  owner of the email. An account of a company is never connected.
- `passwordHash` may be empty (`noPassword` of `GET /api/auth/me`). Such an account sets a password with `forgot-password`, and whatever
  asks for the password goes on asking: do not let a session alone change the email or delete the account.
- A changed email or password leaves Google connected, as the person is known by `sub`; `disconnect-google` ends it, with the password.
- Every way to make an account spreads `inheritedByEmail` into it.
- No token of Google is stored, and nothing but `sub`, the email and the name is read.
- The protocol (`state`, `nonce`, PKCE, what an ID token must say) is up to `openid-client`: write no check of it by hand.

## Accounts of companies

- `company`: an account a company made for an employee has `Account.companyId` and `employeeId`. The owner of a company has
  neither: ask `companyOwnedBy`. All else about companies is in `src/companies`, whose `company-accounts.ts` holds what this
  module needs of them.
- The company chose the email and alone deletes the account: a new way to change an email or to delete an account calls
  `assertOwnAccount` (403 `COMPANY_ACCOUNT`).
- A deactivated account keeps everything but its sessions. `login` tells it after the password (403 `ACCOUNT_DEACTIVATED`), and
  a new way to start or renew a session calls `assertNotDeactivated`. `stopEmployeeAccount` stops the access tokens too.
- An account of a company is made only by accepting an invitation (`company/company-invitations.service.ts`), in one transaction
  with its employee, so a failure leaves nothing that holds the email and the same link goes on. The link proves the email, so
  the owner never sees it.
- The 409 for an email that is in use never says whose account it is, and counts as an invitation, or a company could find out of
  any number of emails whether they have an account.
- What an invitation stores, and for how long, is in the privacy policy. Rows stay until a day after the link ends, as the limits
  count them; `erase` empties those of a deleted account or company.
- The account of an owner takes the other accounts of the company along, in one transaction. Whoever changes the accounts of a
  company or its invitations locks the row of the owner first (`lockActiveUser`), or an account may be left behind.

## Deleting an account

An access token stays valid for up to 15 minutes after the deletion, so the id is kept in `User` with `deletedAt`, and
every write of a deleted user is refused (401) inside the transaction of that write (`UsersService.lockActive`). A service of
its own that stores data of a user must do the same and learn of the deletion.

After a dump is restored, `src/delete-accounts-again.ts` deletes again the accounts it brought back (`deploy/README.md`).

## Admin

- `Account.role` is given only by hand in the database (`deploy/README.md`). An admin route goes into
  `AdminController`, which has `@UseGuards(CommonJwtAuthGuard, AdminGuard)` for all of them; the guard reads the role from
  the database on every request, not from the token, so taking it away works at once. The role is never sent in an
  answer about the account; only `GET /api/auth/me` of an admin has `admin: true`, for the menu of the workplace, and nobody else's has the field.
- The document at `docs-auth-json`, public at `/docs/auth/`, names nothing of the admin part: `publicApiDocument`
  (`api-document.ts`) leaves out the routes with the tag `admin` and the schemas only they use. The API client is
  generated from `fullApiDocument`. Descriptions of the other routes must not mention an admin either
  (`api-document.http.spec.ts`).
- The admin sees only accounts that are not deleted, and only what `AdminUserDto` lists.
- A list for the admin is paged with `admin/paging.ts`.
- "Reset limits" clears the usage counters of `api` (`Entitlements.reset`) by the account's `limitsId`, not its `id`. The
  limits of `auth` itself (codes, email changes, feedback) guard against abuse and are not reset.
- Blocking an account from sharing resumes is enforced by `api`; `Account.sharingBlockedAt` here is what the admin sees, written
  in the same transaction. A new account of the same email inherits it with the `limitsId`.
- `Account.features` holds the rare tools an admin gave the account (`Feature`), as JSON of a profile; an admin has none by the role
  alone. `GET /api/auth/me` names them for the workplace. They only decide what it shows: what must be refused to the
  others needs a check in the service that holds the data.
- `admin/steps` counts how far people get: the accounts made in a day or week and how many of them took each step since. It
  records nothing about a person for it, and `src/product-steps` answers with totals alone. What the databases do not keep is not seen, such as a
  deleted profile or a return after which nothing was changed and the session has ended: say so on the page. Unconfirmed accounts are
  deleted after a week, so the cleanup keeps their number (`UnconfirmedAccounts`).

## Plans

- `AccountPlansService` is the only place that changes who has which plan, always after `lockPlans`, so that the changes
  of one account wait for each other. `Entitlements` reads the same table and enforces the limits: a change holds at once.
- A company has the `limitsId` of its owner, so its plans (`COMPANY_PLANS` of `plans.ts`) and those the owner had alone stand side by
  side there. A change touches one kind only (`planCodes`), and `heldPlans` reads the kind that fits. `assertPlanFits` refuses
  (409) a plan of the other kind; only the owner gets one for the company. An invitation is the exception: a person without a
  company accepts a plan of one too, unless companies are off (`companiesEnabled`), as the plan lets them make it. The admin
  sees such a plan and can take it away; no link for a company is made while companies are off.
- Anyone of a company may ask for a plan of it (`PlanRequest`), at the price without VAT; only its owner gets one.
- Who has a company says `companyMembershipsOf`: ask it in the transaction that gives the plan.
- An account has at most one row of each plan, by `limitsId`. The best one that has not ended counts, and the next takes
  over at its end, so ending a plan needs no job. What the admin sets replaces all of them.
- An invitation (`PlanInvitationsService`) only adds: `extend` starts its time after this plan and every better one, and
  moves what was left of a lower one behind it, so nothing gets shorter or lower. The row of the invitation is written last,
  as everyone who accepts waits for it. A person is known by `limitsId`, so `PlanInvitationUse` outlives the account.
- A plan given or extended is a new row of `AccountPlan` with an empty `seenAt`: `GET /api/auth/me` names it in `newPlans`
  until the person closes the window about it (`seen-plan`). A change that must not be announced keeps the row.
- Prices are in `plans/plans.ts` only; the workplace reads them from `GET /api/auth/plan-requests`. The site's FAQ
  repeats them with what the plans promise (`plans` of the workplace's texts): change all of them together, in every
  language.
- A `PlanRequest` keeps the price of its day: never update it when a price changes. Any plan the account or its company
  gets, by the admin or by an invitation, closes all their requests (`closeRequests`): `closedAt` hides them from the
  admin and from the person. Asking again opens the row anew, with the price and the date of that day.

## Requests of companies

- `business-requests`: the form of the site asks for a plan of a company without an account, as making a company is not open
  to everybody. It is the one public route that stores what a stranger typed: the captcha, the limit by IP address and
  `BUSINESS_REQUESTS_A_DAY` for everyone together keep floods out.
- The email about a new one goes to us (`CONTACT_EMAIL`) and says nothing of who asked. None goes to the address in the
  request: nobody has proved it is theirs, and we would mail whomever a stranger names.
- The admin answers by email and gives the plan with a link (`PlanInvitationsService`). A request belongs to no account, so
  deleting an account does not reach it: it goes after a year (`BUSINESS_REQUEST_TTL_MS`, in the privacy policy) or by hand.
- The site repeats the prices and limits of `COMPANY_PLANS`: change them together.

## Feedback

- Only signed-in users write (`feedback`), `FEEDBACK_A_DAY` messages a day: this is what keeps bots out. A public
  route for it would need a captcha, as the requests of companies have.
- It never holds data of a resume: the page comes as a pattern without ids, and the DTO refuses anything else.
- The daily limit counts rows, so deleting an account empties its feedback and the cleanup deletes the rows a day later.
  A row without a `text` is never shown. A new field that tells about the person is emptied there too.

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

- Texts are in `mail/email-texts.ts`, in every language of the interface; the layout is `mail/email-layout.ts`.
  The language is that of the request (`@RequestLanguage()`, from `Accept-Language`, which the workplace sets to the
  language of its interface); it is not stored.
- Mail programs find the code for autofill by guessing, so nothing may confuse them: the sentence before the code calls it
  a code, the digits are one piece of text (space them with CSS only), and no other six digits in a row stand anywhere in
  the HTML, colours included. `code-emails.spec.ts` checks it.
- No code in the subject: it shows on locked screens.
- Pictures are links to files of the site at fixed addresses (`/apple-icon.png`), never attachments, and an email must
  read well without them.
- The HTML does not escape its texts: never put anything a user wrote into it, the name of a company included.
- A link that opens the workplace is made by `workplaceUrl`, so that each stack leads to itself (`SITE_URL`).

## Nothing reveals an account

- `resend-verification` and `forgot-password` answer success for any email (or the 503 of the daily limit, for any
  email too).
- A public route that looks an account up by email needs `@HoldEveryAnswer()` or `@HoldErrors()`
  (`answer-time-floor.ts`), and must not await slow work that happens only for an existing account, such as mail.
  `register` is the exception: it answers 409 for a taken email anyway.

## Configuration

- Every variable is described in `.env.example`. In production the service does not start without `SMTP_HOST`
  and `OWN_SMTP_HOST`. Without one of them elsewhere the emails of that server are only logged;
  locally point both at Mailpit.
- The sign-up captcha is off without its two keys, in production too. When Cloudflare cannot be asked the sign-up goes
  through; a refused or missing token never does.
- Public routes count their rate limits by client IP; routes with an access token are also limited per user by
  `CommonJwtAuthGuard` (root `AGENTS.md`). Client IPs are taken from `X-Forwarded-For` of private networks only (`configure-app.ts`).
