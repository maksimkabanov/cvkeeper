# workplace

The app behind sign-in: profiles, the editor, templates, printing, sharing and the account. React and Vite, served under
`/workplace`.

## Highlights

- **Two ways to edit.** A form, or a click on the page of the resume itself. Both change the same document.
- **Live preview.** It shows the pages of the PDF and runs in an iframe without access to the app.
- **Forgiving import.** Dates, links and field names from other tools are repaired where possible, and every change is listed.
- **PDF import.** A file waits for its turn and the page shows about how long. The result is kept if the tab is closed.
- **Sharing.** A link shows the profile as last saved; the owner chooses who may open it and what it hides, and is asked
  before a save that readers will see.
- **Companies.** People, uploads of many resumes, search, tailoring for several people at once, offers to clients and the review of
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

- The dictionaries of all three languages are loaded at the start ([roadmap](../../docs/roadmap.md), item 18).
- `profile-editor.tsx` holds loading, saving and layout together and is due to be split.

## Run and test

```bash
pnpm --filter workplace dev
pnpm --filter workplace test
```

It needs the gateway and the services, so `pnpm dev` from the root is usually easier. Conventions are in
[`AGENTS.md`](AGENTS.md).
