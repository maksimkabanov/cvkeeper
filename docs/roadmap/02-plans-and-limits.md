# 2. Plans and limits

Done: `api` applies the limits of Free, Plus and Plus with AI (`apps/api/src/entitlements/plans.ts`) to what `auth` tells it
an account has. Next: an admin gives a plan by hand, the admin page and the plan on the account page, then links that invite
people to a plan for a time. Payments come later (item 12).

- One service, `Entitlements`, used by every feature. A refusal is a structured error
  (`LIMIT_REACHED`, `metric`, `limit`, and `availableAt` for a limit over time) that the workplace turns into an upgrade prompt.
- **Stock limits** (profiles, presets, custom templates, fonts, employees, managers, storage) are counted from the
  tables. **Flow limits** (prints, parses) use `UsageCounter`, incremented in the same transaction that
  creates the job and given back when the job fails.
- A daily cap on attempts to parse (3) stays as abuse protection on top of the quota: failed ones cost money too.

Limits for features that are not built yet (a first draft, to be tuned):

| Limit                      | Free   | Plus   | Plus with AI |
| -------------------------- | ------ | ------ | ------------ |
| Presets / custom templates | 2 / 0  | 10 / 3 | 10 / 3       |
| Print batch size           | 1      | 20     | 20           |
| Storage                    | 100 MB | 1 GB   | 1 GB         |

**Requests come before plans** (`PlanRequest` of `auth`, in use): a limit that a plan raises opens a window with Plus and
Plus with AI, neither on sale yet, where a person asks for one; the admin sees who asked, at which price and what led
them there. Their number decides whether this item and item 12 are worth building. The first ones may get Plus by hand.

- Prices are shown to consumers with VAT.
- An AI action is one changed resume or one cover letter; editing five resumes takes five. Its cost is measured (item 27)
  before the plan is sold.
- `SERVICE_READS` (200 files a day for everyone) must grow with the number of plans sold.
