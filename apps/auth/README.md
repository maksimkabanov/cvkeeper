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

## Highlights

- **One holder of the private key.** Tokens are signed with RS256. Other services get the public key and can only verify.
- **Refresh tokens work once.** They are stored as hashes. Of two parallel requests with one token, only one succeeds.
- **Codes cannot be guessed.** Six digits, 15 minutes, 5 attempts, and a daily limit per account.
- **Time tells nothing.** The answers to a sign-in or a password reset take the same time whether the account exists or not.
- **Mail has a fallback.** Codes that Resend does not take go through our own mail server.
- **Accounts of companies.** An invitation makes an account that belongs to the company; its owner can stop or delete it.
- **Requests of companies.** The form of the site asks for a plan without an account ([cvkeeper for companies](../../docs/companies.md)).
- **Deletion reaches every service.** The order for `api` is written in the same transaction and repeated until confirmed.

Each rule in detail, with the known limits: [How auth behaves](../../docs/auth.md).

## Run and test

```bash
pnpm --filter auth dev
pnpm --filter auth test
```

It listens on port 3001. Conventions for changing the code are in [`AGENTS.md`](AGENTS.md).
