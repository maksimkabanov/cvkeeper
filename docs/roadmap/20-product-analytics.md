# 20. Product analytics

Shows where people stop.

**Decided:** counters of our own, not Cloudflare Web Analytics: totals of a day in the database of `api`, without cookies,
identifiers or another company. Visits by source and openings of the sign-up form are counted already (`apps/api/AGENTS.md`,
Counts of the site).

**What is missing** is a page for the admin with the steps by day or week: visits, sign-up form, accounts, confirmed ones, first
profile, PDF import, first print, return after a week.

- The databases know the steps after the sign-up without new data (`UsageCounter`). `Job` rows are deleted, so they cannot be
  used for this. An account that is not confirmed is deleted after 7 days: its total must be kept.
- Counts only, never resume content.
