# 34. Search by skills

A manager looks for people of the company for a project: "Go, at least 3 years, free from March".

- Search in the profiles of the company the manager may see (item 6): technologies, job titles, languages with a level,
  and free text.
- **Years with a technology** are counted from the jobs and projects that name it in `keywords`, overlapping periods
  once. The answer shows from which entries they come, as a number alone cannot be checked.
- Postgres does it (`jsonb`, `pg_trgm`), without a service of its own. Spellings of one technology ("Postgres",
  "PostgreSQL") are matched by a short list in the code. Meaning comes later, see [Vector database](vector-database.md).
- The people found can be added to an offer to a client (`POST /api/company/offers/:id/people`).
