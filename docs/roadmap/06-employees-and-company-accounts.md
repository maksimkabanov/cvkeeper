# 6. Company accounts

The first version is built: [cvkeeper for companies](../companies.md) says what it does and which decisions are behind it, the
`AGENTS.md` of `api` and `workplace` hold the rules.

## Next: clearer suggestions for uploaded resumes

Decided on 2026-12-25, one small PR in the workplace:

- A row says why its employee is suggested: the same email, which is exact, or only the same name, which the manager is asked
  to check, as two people may share it.
- When the employee already has profiles, the row asks visibly whether to add a profile or to replace one. Adding stays the
  default: replacing overwrites a document, so it is never chosen for the manager.

## When companies ask: notifications by email

The bell in the app is done. Mail is in `src/auth` of `api` today and would move to a module of its own. Managers are not told
of proposed levels of skills yet, neither in the app nor by email.

## Open questions

- The sizes and prices of the plans: check the estimates with the first companies.
- Find and replace names a profile by its title alone: the preview of `api` has to give the employee first.
