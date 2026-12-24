# 5. Printing through the queue

Single prints go through the queue already (`apps/api/AGENTS.md`, Printing); this item adds batches: the user
picks a template and the profiles to print.

```
POST /api/print-batches
{ template: { builtin: id, settings } | { userTemplateId },
  profileIds: [...]
  language }
```

- It starts with built-in templates; `userTemplateId` comes with presets (item 3), which this item does not wait for.
- `api` builds the render request from the stored profile and template, so clients no longer send arbitrary content
  to the renderer. A job stores references (profile id, template id and version), not the data; the profile is read
  when the job runs.
- Until then the job of a single print holds the request the client sent, unsaved changes included.
- A batch shows on the Tasks screen and ends as a ZIP of PDFs in the file manager.
- Limits: batch size and prints per month by plan (a batch of 1 on Free and 20 on Plus as a first draft); at most 200 queued jobs per account.
- Only profiles the user may see can be printed (item 6).
