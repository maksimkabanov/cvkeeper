# apps/workplace

The signed-in app (Vite + React, served under `/workplace`). Repository-wide rules are in the root `AGENTS.md`.

## UI

- Pages use shadcn components from `@repo/ui`.
- The profile editor (`src/features/profile-data`, pages `profiles` and `profile-editor`) uses Mantine (`@mantine/core`, `modals`, `notifications`, loaded as the CSS layer `mantine` between Tailwind's `base` and `utilities`) and `@dnd-kit` for sortable lists and tags.

## Profile editor validation

- Every limit of a JSON Resume document (lengths, item counts, URL/email formats, date patterns) comes from the API's OpenAPI document, exported as `@repo/api-client/openapi-schema.json` (`swagger-api.json`), so a change to the DTOs reaches the client with `pnpm api:generate`. Do not copy the limits into frontend code; add a rule to `EXTRA_FORMATS` in `src/features/profile-data/model/validate.ts` only for what OpenAPI cannot express.
- Before saving, the client drops blank strings, `null` and empty objects/arrays (`cleanResume`), because the API rejects them.
- Uploaded photos are shrunk to a 400 px JPEG before saving.
- Import never rejects a file for its values: `repairResume` (`model/repair.ts`) rewrites dates such as `Apr 2022` and links without a scheme, cuts texts and lists to their limits, leaves out what it cannot fix, and the import dialog reports every change.
- First, `hoistNestedProjects` (`model/nested-projects.ts`) moves projects other tools nest in work entries (`work[].projects`) to `projects[]`, linked by `workId` to their entry (which gets an id if it has none) and placed after the other projects of that company; the dialog lists each one.
- Then `renameAliases` (`model/aliases.ts`) moves fields other tools name differently to their JSON Resume name instead of dropping them: `technologies` of `work[]` and `projects[]` becomes `keywords` (for `work[]` a cvkeeper extension, shown as Technologies in the work card). Add new aliases to its `ALIASES` list.

## Projects of a work entry

- Projects done at a place of work stay in `projects[]` (as JSON Resume keeps them) and point at their entry by `projects[].workId` = `work[].id`; `entity` mirrors the company name for other JSON Resume tools. Projects without `workId` are the user's own ("My projects").
- Every change that touches the link goes through `src/features/profile-data/model/employer-projects.ts` (`renameWork`, `addWorkProject`, `removeWork`, `moveProject`), so ids stay unique and no `workId` points nowhere; the API rejects both.
- `linkProjects` runs on load and on import: it gives work entries ids and drops broken links. Only a document whose work entries have no ids at all (another tool, or saved before the link existed) has its projects linked by company name; after that `workId` alone decides. Ids the import gave to entries with nested projects (`assignedIds`) do not count as ids of the file, so its other projects are still linked by name.
