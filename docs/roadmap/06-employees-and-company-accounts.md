# 6. Company accounts

The first version is built: [cvkeeper for companies](../companies.md) says what it does and which decisions are behind it, the
`AGENTS.md` of `api` and `workplace` hold the rules.

## When companies ask: notifications by email

The bell in the app is done. Mail is in `src/auth` of `api` today and would move to a module of its own. Managers are not told
of proposed levels of skills yet, neither in the app nor by email.

## Open questions

- The sizes and prices of the plans: check the estimates with the first companies.
- Find and replace names a profile by its title alone: the preview of `api` has to give the employee first.
