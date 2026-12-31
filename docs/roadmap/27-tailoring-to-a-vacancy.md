# 27. Tailoring to a vacancy

Edits for a vacancy, cover letters, the page of vacancies, one vacancy for many profiles and tailoring by employees are built.
How they work is in [How api behaves](../api.md#language-model), why in [Requests to a language model](../language-model.md).

## Steps

Each is a PR of its own. Steps 1 and 2 were agreed on 2026-12-31.

1. **Order and leaving out:** edits that move a bullet up, hide a bullet and order the skills. They bring no new facts, so they
   are safe, and without them a resume cannot get shorter or open a job with what matters.
2. **Skills anyone in the profession has,** such as Git or HTML: one click adds a missing one to the skills, without choosing a
   place and typing.
3. **The limit of AI actions opens the plans,** as the limit of files does: `PlanRequestSource` needs a value of its own for it.

## Left out on purpose

- A link to the vacancy instead of its text: job sites refuse such requests, and fetching addresses of users is a risk for
  the server.
- Statuses of an application and reminders (2026-12-29): there are whole services for that.
- A PDF or a Word file of a letter, and a letter in several versions. For companies: letters by employees, for several
  profiles at once and in the name of the company.
