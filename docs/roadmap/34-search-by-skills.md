# 34. Search by skills

A manager looks for people of the company for a project: "Go, at least 3 years, free from March".

**Done:** `api` finds them (`apps/api/AGENTS.md`, Search of people): by technologies with years, a job title, a language with a level and
any text. **Next:** the page of the workplace, then the way from the people found to an offer (`POST /api/company/offers/:id/people`).

- The answer shows from which entries the years come, as a number alone cannot be checked.
- Whether somebody is free is stored nowhere: an offer has it for its own people only. Ask companies first how they keep it.
- Meaning comes later, see [Vector database](vector-database.md).
