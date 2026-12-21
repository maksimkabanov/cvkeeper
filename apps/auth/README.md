# auth

Accounts, email codes and tokens. The only service that can issue a token. NestJS, Prisma, PostgreSQL.

## Sign-in

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as auth
    participant S as api
    B->>A: register
    A-->>B: code by email
    B->>A: verify-email with the code
    A-->>B: access and refresh tokens in httpOnly cookies
    B->>S: request with the access token
    S-->>B: 401 once it expires (15 minutes)
    B->>A: refresh
    A-->>B: a new pair, and the old refresh token is revoked
    B->>S: the same request again
```

## Behaviour worth knowing

- **Keys.** Access tokens are signed with RS256. Other services get only the public key, and the algorithm is pinned, so a
  token forged with that public key is refused. A missing or wrong key stops the service at startup.
- **Refresh.** The old token is revoked with a conditional update. Of two parallel requests with one token, only one gets a
  new pair.
- **Codes.** Six digits, stored as a hash, valid for 15 minutes and 5 attempts. An account gets at most one a minute and 10 a day
  of each kind, so a reset code cannot be guessed over weeks. The price: someone who knows an email can use up its codes
  for the day. All accounts together get 300 a day, so our own mail server does not suddenly send so much that inboxes
  stop trusting it. When those are used up, every
  route that would send a code answers 503 with the time they go out again, before it looks the account up: sign-up then
  makes no account that could not be confirmed, and the answer is the same for any email.
- **Two mail servers.** Sign-up codes go through Resend, which inboxes trust, but only 90 a day: its free plan sends 100.
  The rest, and every code Resend fails to take, goes through our own Postfix, which costs nothing per email but lands
  in spam more often. So the answer says `checkSpam` and the client asks the user to look there. `register` waits for
  Resend (at most 10 s) to know whether it took the code; the anonymous routes must not wait for mail, so they tell
  only what holds for every email: whether sign-up codes go through our own server now.
- **Unconfirmed accounts.** An account whose email is not confirmed in 7 days is deleted, so it does not hold someone
  else's address for good.
- **Nothing reveals an account by time.** The answers that could are held until 500 ms after the request began. The floor is
  fixed because random noise averages out. Mail is sent without waiting for it.
- **Changing the email.** The code goes to the new address and confirms only that address. The old one works until then
  and is told afterwards. The unique column decides when two accounts want one address. It changes at most once in 30
  days (`User.emailChangedAt`).
- **Deleting an account.** One transaction clears the name, email and password, marks the row deleted, deletes the
  sessions, ends the codes and writes an order for `api`, repeated every minute until `api` confirms. The row keeps an
  HMAC of the email for 30 days: an account made again with that email gets a new id and none of the old data, but its
  token carries the first account's id as `limitsId`, so the limits it already used do not start anew. The HMAC key is
  derived from `JWT_REFRESH_SECRET`; a new secret only makes deleted accounts unrecognizable.
- **Requests for paid plans.** No plan is on sale yet; a user may ask for one, from the window that opens at a limit or from
  the account page. The request keeps the price that was shown and what led to it, so demand is known before payments are
  built. It lives here and not in `api`, because only `auth` knows whom to write to. It changes no limit.
- **Captcha.** Sign-up is checked with Cloudflare Turnstile. If Cloudflare is down, sign-up still works; a refused token
  never passes.

## Known limits

- `register` answers 409 for a taken email, so it does reveal an account. The captcha and the rate limit make probing slow.
  `change-email` does too, to a signed-in user who gave the password.
- Using a revoked refresh token is refused but does not end the other sessions of that user.
- Rate limits are counted in the memory of one process.

## Run and test

```bash
pnpm --filter auth dev
pnpm --filter auth test
```

It listens on port 3001. Conventions for changing the code are in [`AGENTS.md`](AGENTS.md).
