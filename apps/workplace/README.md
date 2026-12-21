# workplace

The app behind sign-in: profiles, the editor, templates, printing and the account. React and Vite, served under
`/workplace`.

## Behaviour worth knowing

- **Editing.** Each section is a form, and any section or card can be edited as JSON instead. What the form manages itself,
  such as links between jobs and projects, is left out of that text and kept.
- **Editing on the page.** The mode "Page" shows the resume as it will be printed; a click on a text, dates or tags opens just
  their fields beside them, and buttons beside an entry add, move and remove (with an undo). Both modes change the same unsaved document.
- **Import repairs.** A JSON file from another tool is not refused for its values. Dates, links and field names from other tools are repaired where possible, and the dialog lists
  every change and everything left out.
- **PDF import.** `api` reads the file with an AI model; the file waits in a queue, and the page asks for its place every
  2 seconds. The result gets the same repairs. With the dialog still open it becomes a new profile at once; after a closed
  dialog or tab the button says that it is ready, and the user saves or deletes it. The button is hidden while `api` cannot read files.
- **Printing.** The PDF waits in a queue of `api` and downloads by itself. A connection lost meanwhile does not lose it,
  and a print that takes over 3 seconds says that it waits.
- **Conflicts.** If the profile was saved elsewhere, the text on the screen stays and the user picks: keep editing, load the
  stored version or overwrite it. An equal stored version counts as a save whose answer got lost.
- **Save as a new profile.** The menu of the save button puts what is on the screen into another profile and opens it; the
  stored version of the first one does not change. At the account's limit nothing is created and the changes stay in the form.
- **Unsaved changes.** Links, "back", a reload and closing the tab all ask first.
- **Preview.** The document comes from `renderer` and runs in an iframe without access to the app. It reports its height
  with `postMessage`; messages from any other window are ignored. After a change the last page stays until the new one is
  laid out.
- **Sessions.** On a 401 the API client refreshes the session once and repeats the request.

## Structure

| Path | Contents |
| --- | --- |
| `src/pages` | One component per route |
| `src/features/<feature>/model` | Logic without React, where most of the tests are |
| `src/features/<feature>/components` | The interface of the feature |

Validation limits are not written here. They come from the OpenAPI document of `api`, so the form and the server cannot
disagree.

## Known limits

- Pages are not split into chunks yet; only the JSON editor loads on demand ([roadmap](../../docs/roadmap.md), item 18).
- `profile-editor.tsx` holds loading, saving and layout together and is due to be split.

## Run and test

```bash
pnpm --filter workplace dev
pnpm --filter workplace test
```

It needs the gateway and the services, so `pnpm dev` from the root is usually easier. Conventions are in
[`AGENTS.md`](AGENTS.md).
