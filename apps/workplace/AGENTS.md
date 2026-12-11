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
