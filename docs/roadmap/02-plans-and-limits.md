# 2. Plans and limits

Limits are enforced from the first feature that needs them; payments come later (item 12). Until then a plan is
assigned by hand. `Entitlements` and `UsageCounter` of `api` exist already, with the limits of Free for
everyone (10 profiles, 3 parses and 20 prints in 30 days, each from the first one).

```
Plan:         code, audience (INDIVIDUAL | COMPANY), limits Json
Subscription: ownerId, planCode, status, periodStart, periodEnd
UsageCounter: ownerId, metric, periodStart, value
```

- One service, `Entitlements`, used by every feature; plans change only its `limitsOf`. A refusal is a structured error
  (`LIMIT_REACHED`, `metric`, `limit`, and `availableAt` for a limit over time) that the workplace turns into an upgrade prompt.
- **Stock limits** (profiles, presets, custom templates, fonts, employees, managers, storage) are counted from the
  tables. **Flow limits** (prints, parses) use `UsageCounter`, incremented in the same transaction that
  creates the job and given back when the job fails.
- A daily cap on attempts to parse (3) stays as abuse protection on top of the quota: failed ones cost money too.

Starting limits (accepted as a first draft, to be tuned):

| Limit                      | Free         | Plus         | Plus with AI  | Team    | Business |
| -------------------------- | ------------ | ------------ | ------------- | ------- | -------- |
| Profiles                   | 10           | 50           | 50            | 200     | 2000     |
| Presets / custom templates | 2 / 0        | 10 / 3       | 10 / 3        | 20 / 10 | 50 / 30  |
| Custom font families       | —            | —            | —             | 5       | 20       |
| Employees / managers       | —            | —            | —             | 50 / 5  | 500 / 25 |
| Prints in 30 days or a day | 20           | 20 a day     | 20 a day      | 2000    | 20000    |
| Print batch size           | 1            | 20           | 20            | 50      | 100      |
| Parses in 30 days          | 3 in 30 days | 30, 10 a day | 30, 10 a day  | 300     | 3000     |
| AI actions (item 27)       | 3 in 30 days | —            | 100, 20 a day | 300     | 3000     |
| Storage                    | 100 MB       | 1 GB         | 1 GB          | 5 GB    | 20 GB    |

**Requests come before plans** (`PlanRequest` of `auth`, in use): a limit that a plan raises opens a window with Plus and
Plus with AI, neither on sale yet, where a person asks for one; the admin sees who asked, at which price and what led
them there. Their number decides whether this item and item 12 are worth building. The first ones may get Plus by hand.

- Prices are shown to consumers with VAT: €3.99 and €11.99 a month. A payment provider takes about 5% and €0.50 a
  payment (to check when one is chosen), a fifth of the cheaper plan, so it should not cost less.
- An AI action is one changed resume or one cover letter; editing five resumes takes five. With thinking counted as
  output, an action costs an estimated $0.035–0.07 with Claude Sonnet 5.5 and twenty times less with Claude Haiku 5.5, so 100 a
  month cost up to $7 or $0.4. Measure it (item 27) before the plan is sold.
- 30 files a month cost up to $0.12. `SERVICE_READS` (200 files a day for everyone) must grow with the number of plans sold.
