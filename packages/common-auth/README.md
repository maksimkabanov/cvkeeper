# @repo/common-auth

Verifies access tokens in `api` and `renderer`. `api` issues them; `renderer` checks one by itself, without asking `api`.

- **Verification.** A Passport strategy and a guard check RS256 tokens with the public key.
- **Rate limit.** The guard also limits each signed-in user and answers 429 with `Retry-After`. Counters live in the memory
  of one process.
- **Keys.** They are read in one place. A missing key or one of the wrong kind stops the service at startup.
- **Tokens for one purpose.** A token made for a call between services is not accepted as an access token.

```bash
pnpm --filter @repo/common-auth test
```
