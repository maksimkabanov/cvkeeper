# 7. Employee revisions

The company always has its own version of a profile, and that is what it prints. Changes from the employee arrive as
proposals.

```
ProfileRevision: id, profileDataId, authorUserId, baseUpdatedAt, content Json,
                 status (PENDING | ACCEPTED | REJECTED), decidedById?, decidedAt?
```

- Finding that the company's version has changed builds on the version check of a save (`updatedAt`, 409).
- With `EDIT` access the employee edits their working copy; saving creates a revision and notifies the company.
- A profile from the employee's personal account is never linked. They can export it there as JSON and import it into
  the company account themselves.
- **Review screen:** a diff by JSON Resume section, matching array items by meaning (company and start date), not by
  position. The company **accepts all or keeps its version**; there is no partial accept: if the company wants part of
  it, it talks to the employee directly. If the company's version changed after the revision's base, the diff shows all
  three (base, company, employee).
