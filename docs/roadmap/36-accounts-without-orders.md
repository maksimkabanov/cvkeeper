# 36. Accounts without orders

Accounts were a service of their own, `auth`, and became `src/auth` of `api` with the same database in December 2026 (why:
[Architecture](../architecture.md)). The module told the rest of `api` of every
change over HTTP, with orders repeated until confirmed; one transaction does each of these instead. Clients must notice nothing:
the generated API client stays the same.

## Steps

One PR each, in this order. The first four stop using a table; the last one drops it.

1. **Deleting an account.** Done: `AccountErasure`. Until the table goes: once a release with this step has replaced the last
   container without it, give the ids left in `AccountDeletion` to `dist/delete-accounts-again.js` (`deploy/README.md`, Restore a
   dump), as nothing reads the table any more.
2. **Plans.** Done: `Entitlements` reads `AccountPlan`. Each change takes an advisory lock and, for the previous release, still
   writes an `AccountPlansOrder`.
3. **Companies.** Done: `src/companies/company-accounts.ts`. `Company` of `src/auth` is written, never read, for the previous
   release.
4. **Admin.** Done: direct calls. Nothing is told over HTTP any more.
5. **Leftovers,** in two PRs with a release after each, as the release before a migration must not use what it drops:
   - stop writing `AccountPlansOrder` and `Company`;
   - drop the tables and columns nothing uses, `AccountDeletion` only when it is empty on staging and in production. Correct the
     documents.

## Decisions

- `Account` (email, password hash, role) stays apart from `User` (state, company, relations), so that a query for a person does not
  load a password hash by accident.
- Every transaction locks in one order: rows of accounts, then users (`lockUser`), then the company, then the rest.
- `renderer` stays apart and verifies tokens by itself.
- Deploys are rolling, so a table is dropped only once the release that does not use it runs in production: a release between
  step 4 and each part of step 5.
