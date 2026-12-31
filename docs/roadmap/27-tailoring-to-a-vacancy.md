# 27. Tailoring to a vacancy

Edits for a vacancy, cover letters, the page of vacancies, one vacancy for many profiles and tailoring by employees are built.
How they work is in [How api behaves](../api.md#language-model), why in [Requests to a language model](../language-model.md).

## Next step

- **The limit of AI actions opens the plans,** as the limit of files does: `PlanRequestSource` needs a value of its own for it.

## Left out on purpose

- A link to the vacancy instead of its text: job sites refuse such requests, and fetching addresses of users is a risk for
  the server.
- Statuses of an application and reminders (2026-12-29): there are whole services for that.
- A PDF or a Word file of a letter, and a letter in several versions. For companies: letters by employees, for several
  profiles at once and in the name of the company.
