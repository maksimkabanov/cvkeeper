# How auth behaves

The rules behind [`src/auth`](../apps/api/src/auth) of `api`, the module of accounts, sign-in and plans, one by one. What the rest of
`api` does is in [How api behaves](api.md).

## Sessions and passwords

- **Keys.** Access tokens are signed with RS256. `renderer` gets only the public key, and the algorithm is pinned, so a
  token forged with that public key is refused. A missing or wrong key stops the service at startup.
- **Refresh.** The old token is revoked with a conditional update. Of two parallel requests with one token, only one
  gets a new pair. Whatever starts a session, sends a code or changes the email or password locks the account's row and
  checks it again, so nothing begun with an old password or in an old mailbox outlives the change.
- **New passwords.** At least 8 characters with an uppercase letter, a lowercase letter and a digit, and no three digits
  in order (123, 987). A special character is not required: length does more. Passwords from before these rules still
  work.
- **Sign-in with Google.** Off until the stack has a Google key: then the button is not shown. The browser goes to
  Google and comes back with a code, which `api` exchanges for the identity (OpenID Connect, with `state`, `nonce` and
  PKCE). No script of Google is loaded, and none of its tokens is kept.
- **Whose account a Google sign-in opens.** The first time, the email finds the account or makes one; after that only
  the id of Google counts, so a changed email changes nothing. Google must run the mailbox itself (Gmail or Workspace):
  an address of another provider it has confirmed only once, maybe for an earlier holder, so its owner signs in with a
  password. If someone else had signed up with the email and never confirmed it, their password, codes and name are
  dropped. An account a company made is not connected. The person can disconnect Google with their password, as after
  leaving the job whose account it was.
- **Accounts without a password.** Who came from Google has none and may set one with a code from an email. Changing the
  email and deleting the account need it, so that a session left open on a shared computer is not enough for either.
- **Captcha.** Sign-up and the request of a company are checked with Cloudflare Turnstile. If Cloudflare is down, both
  still work; a refused token never passes.

## Codes and mail

- **Codes.** Six digits, stored as a hash, valid for 15 minutes and 5 attempts. An account gets at most one a minute and
  10 a day of each kind, so a reset code cannot be guessed over weeks. The price: someone who knows an email can use up
  its codes for the day. All accounts together get 2000 a day, so our own mail server does not suddenly send so much
  that inboxes stop trusting it. When those are used up, every route that would send a code answers 503 with the time
  they go out again, before it looks the account up: sign-up then makes no account that could not be confirmed, and the
  answer is the same for any email.
- **Two mail servers.** Sign-up codes go through Resend, which inboxes trust, but only 90 a day: its free plan sends
  100. The rest, and every code Resend fails to take, goes through our own Postfix, which costs nothing per email but
  lands in spam more often. So the answer says `checkSpam` and the client asks the user to look there. `register` waits
  for Resend (at most 10 s) to know whether it took the code; the anonymous routes must not wait for mail, so they tell
  only what holds for every email: whether sign-up codes go through our own server now.
- **Nothing reveals an account by time.** The answers that could are held until 500 ms after the request began. The
  floor is fixed because random noise averages out. Mail is sent without waiting for it.

## The life of an account

- **Unconfirmed accounts.** An account whose email is not confirmed in 7 days is deleted, so it does not hold someone
  else's address for good.
- **Changing the email.** The code goes to the new address and confirms only that address. The old one works until then
  and is told afterwards. The unique column decides when two accounts want one address. It changes at most once in 30
  days (`Account.emailChangedAt`).
- **Deleting an account.** One transaction clears the name, email and password, marks the row deleted, deletes the
  sessions, ends the codes and deletes all data of the person: everything goes, or nothing. The row keeps an HMAC of the
  email for 30 days: an account made again with that email gets a new id and none of the old data, but its token carries
  the first account's id as `limitsId`, so the limits it already used do not start anew. The HMAC key is derived from
  `JWT_REFRESH_SECRET`; a new secret only makes deleted accounts unrecognizable.

## Companies

- **Accounts of a company.** A company makes accounts for its employees. It chose their email, so they cannot change it,
  and only the owner of the company deletes them, or stops them for a time: that ends every session, and nobody can sign
  in. They go with the account of the owner in the same transaction.
- **Invitations to a company.** The owner enters an email, and the person gets a link that works once and for 7 days.
  Its page names the company; only accepting it, with a password of their own, makes the account. The link proves the
  email, so no code follows, and the owner never sees it: only its hash is stored. An email that has an account is
  refused without a word on whose it is. A link for a stopped account lets it in again.
- **Requests of companies.** Making a company is not open to everybody, so the site has a form: who asks, the size of
  the team and what it is for. It needs no account, and is guarded by the captcha, a limit by IP address and 100
  requests a day for all. An admin gets an email that names nobody, answers by hand and gives the plan by a link.
  Nothing is sent to the address in the request, as nobody has proved it is theirs. A request is deleted after a year.
- **Notices to an admin.** New feedback and a new request for a paid plan send such an email too. It says only what waits and
  links to the admin page, so that what people wrote has no copy in a mailbox.

## Plans

- **Plans given by an admin.** An admin can give an account Plus or Plus with AI for free, until a date or without an
  end. `src/auth` decides who has what, and `Entitlements` applies the limits, from the same table. A plan belongs to
  the `limitsId`, so a new account of the same email still has it.
- **Invitations to a plan.** An admin makes a link that gives a plan for some days or months to a set number of people,
  until a date, and can stop it. Whoever opens it sees the offer and accepts it signed in, once per person: also a new
  account of the same email counts as the same person for 30 days. The time is added after what the account already has,
  so accepting never makes a plan shorter or lower, and people who accept at once wait for each other, so the number
  holds.
- **Requests for paid plans.** No plan is on sale yet; a user may ask for one, from the window that opens at a limit or
  from the account page. The request keeps the price that was shown and what led to it, so demand is known before
  payments are built. It changes no limit by itself. Plus with AI (`FREE_MONTH_PLAN`) is promised for
  a month for free to who asks for it and has not had it: an admin gives it by hand, and the app tells the person so.

## Known limits

- `register` answers 409 for a taken email, so it does reveal an account. The captcha and the rate limit make probing slow.
  `change-email` does too, to a signed-in user who gave the password.
- Using a revoked refresh token is refused but does not end the other sessions of that user.
- Rate limits are counted in the memory of one process.
