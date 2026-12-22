# 11. Batch upload

Many files in one upload become one batch of `PARSE` jobs. What happens next depends on the account:

- **Individual:** each parsed file becomes a new profile marked "imported, please review"; the batch ends
  `DONE` (or `PARTIAL`).
- **Company:** the batch goes to `NEEDS_REVIEW` and a matching screen opens:
  - suggestions: exact email match with `Employee.email` first, then a similar name (normalized, ru↔en
    transliteration);
  - per row: attach to employee X, create a new employee, or skip; if the employee already has a profile, add a new
    one or replace it;
  - visibility is chosen on confirm (`INTERNAL` by default);
  - profiles are created only on confirm, so parse errors leave nothing behind.
- Importing JSON Resume files needs no model and can ship earlier, without parse limits.
