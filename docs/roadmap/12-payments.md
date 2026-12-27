# 12. Payments

Open (international) market through a payment aggregator; the provider is not chosen yet. A merchant of record
(which also handles sales tax/VAT) fits a small team best.

Plans work without payments: Free, Plus and Plus with AI with their limits (`apps/api/src/entitlements/plans.ts`), given by
an admin or by an invitation link (`apps/api/src/auth/plans`). Paying becomes a third way to get one:

- The provider's webhooks only change the plans of an account, through `AccountPlansService`, so nothing else depends on the
  provider.
- **To decide:** what an admin's change does to a paid plan. Today it replaces all the account has.
- People can already ask for a plan (`PlanRequest`): how many do, and at which price, decides whether this item is worth
  building. The first ones may get Plus by hand.
- Prices are shown to consumers with VAT.
- An AI action is one changed resume or one cover letter; editing five resumes takes five. Its cost is measured (item 27)
  before the plan is sold. Cover letters are promised in the texts of the plan but not built.
- `SERVICE_READS` (200 files a day for everyone) must grow with the number of plans sold.
- Plans of companies have estimated prices; an admin gives them for free, and requests for them are collected, in the workplace and on the site (item 6).
