# 36. Accounts without orders

Accounts were a service of their own, `auth`, and became `src/auth` of `api` with the same database in December 2026 (why:
[Architecture](../architecture.md)). The module still tells the rest of `api` of every change over HTTP, with orders repeated until
confirmed. One transaction can do each of these. Clients must notice nothing: the generated API client stays the same.

## Steps

One PR each, in this order. The first four stop using a table; the last one drops it.

1. **Deleting an account.** Done: `AccountErasure`. Until the table goes: once a release with this step has replaced the last
   container without it, give the ids left in `AccountDeletion` to `dist/delete-accounts-again.js` (`deploy/README.md`, Restore a
   dump), as nothing reads the table any more.
2. **Plans.** Done: `Entitlements` reads `AccountPlan`. Each change still writes an `AccountPlansOrder`, for the previous release
   and as the lock: it goes with the table, and `lockPlans` then takes an advisory lock.
3. **Companies.** Inviting, accepting, stopping and deleting an account of an employee are one transaction each. No
   `CompanyTurnsService`, no undoing, no question to `api` about who has a company. `Company` of `src/auth` goes.
4. **Admin.** Resetting limits, blocking from sharing and the totals of the steps call the services directly. Then
   `InternalApiService`, `InternalListener`, the routes under `/internal` and the strategies of `@repo/common-auth` for one purpose go.
5. **Leftovers.** Drop the tables and columns nothing reads, `AccountDeletion` only when it is empty on staging and in production.
   Correct the documents.

## Decisions

- `Account` (email, password hash, role) stays apart from `User` (state, company, relations), so that a query for a person does not
  load a password hash by accident.
- Every transaction locks in one order: the user, then the company, then the rest. Today both parts have an order of their own.
- `src/auth` is closed by an ESLint rule: others import only what it exports for them.
- `renderer` stays apart and verifies tokens by itself.
- Deploys are rolling, so a table is dropped only once the release that does not use it runs in production: a release between
  steps 4 and 5.
