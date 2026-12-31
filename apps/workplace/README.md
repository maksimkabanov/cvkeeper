# workplace

The app behind sign-in: profiles, the editor, templates, tailoring, letters, sharing, the workspace of a company and the
account. React and Vite, served under `/workplace`.

## Highlights

- **Two ways to edit.** A form, or a click on the page of the resume itself. Both change the same document.
- **A guide for a new resume.** It leads through the sections every resume needs, one at a time, to the finished page.
- **Live preview.** It shows the pages of the PDF and runs in an iframe without access to the app.
- **Forgiving import.** Dates, links and field names from other tools are repaired where possible, and every change is listed.
- **Import of a PDF or Word file.** The result is kept if the tab is closed, and the menu tells on every page when it is ready.
- **Tailoring and cover letters.** Edits for a vacancy are accepted or rejected one by one beside their evidence, and saved as a
  copy. A letter for the same vacancy needs no second paste.
- **My experience.** All a person has done and their skills with levels, kept apart from the resumes and copied into them by choice.
- **Vacancies.** Each one sent is kept, and starts edits or a letter for any profile.
- **Sharing.** A link shows the profile as last saved; the owner chooses who may open it and what it hides, and is asked
  before a save that readers will see.
- **Companies.** People, uploads of many resumes, search, a table that compares skills (also as an
  Excel file), tailoring for several people at once, offers to clients and the review of
  what employees propose ([cvkeeper for companies](../../docs/companies.md)).
- **Conflicts.** If the profile was saved elsewhere, the user keeps editing, loads the stored version or overwrites it.
- **Nothing lost by accident.** Links, "back", a reload and closing the tab ask about unsaved changes first.
- **Quiet sessions.** An expired session is refreshed once and the request repeated. Tabs take turns.

## Structure

| Path | Contents |
| --- | --- |
| `src/pages` | One component per route |
| `src/features/<feature>/model` | Logic without React, where most of the tests are |
| `src/features/<feature>/components` | The interface of the feature |

Validation limits are not written here. They come from the OpenAPI document of `api`, so the form and the server cannot
disagree.

## Known limits

- `profile-editor.tsx` holds loading, saving and layout together and is due to be split.
- Two component libraries, Mantine and shadcn, cost bundle size ([why](../../docs/architecture.md#known-limits)).

## Run and test

```bash
pnpm --filter workplace dev
pnpm --filter workplace test
```

It needs the gateway, `api` and `renderer`, so `pnpm dev` from the root is usually easier. Conventions are in
[`AGENTS.md`](AGENTS.md).
