# apps/api

NestJS core API with Prisma (port 3002). Repository-wide rules are in the root `AGENTS.md`.

## HTTP setup

- `src/configure-app.ts`: cookie parser, JSON body limit `REQUEST_BODY_LIMIT` = 1 MB (must match the gateway's `client_max_body_size`), global `ValidationPipe` with `whitelist` + `forbidNonWhitelisted`.
- `nest-cli.json` copies `src/generated/client` into `dist` (as `auth` does): the generated Prisma client is JavaScript, which `tsc` does not emit.
- `PrismaService` is provided once by the global `PrismaModule`; feature modules must not list it in their own `providers`.

## Ownership

- Data belongs to a **user** directly: a record's `createdById` is its owner, the id the auth service issued. The `User`
  table holds only that id and `deletedAt`; name, email and password live in `auth`. Companies come later as a separate
  `Organization` that a user may belong to (item 6 of `docs/roadmap.md`): add nothing for them before that.
- A new entity gets `createdById` and an index that starts with it. Its routes live under `api/...` with
  `@UseGuards(CommonJwtAuthGuard)`, handlers take the user from `@CurrentUserId()` (both from `@repo/common-auth`; the JWT
  comes from the `access_token` cookie or a Bearer header), and every query filters by it. A record of another user
  gets 404.
- Creating a record that needs no other record of the user starts its transaction with `UsersService.lockActive`: it
  stores the user on first use and refuses a deleted one.
- Pattern to follow: `src/profile-data` (CRUD module).

### Leftovers of organizations

Until this release every user had a personal `Organization`. Kept for one release, because the previous one runs next to
this one during a deploy, and to be removed in the next:

- the tables `Organization`, `Membership`, `DeletedUser` and the `orgId` columns, which nothing writes any more. The
  migration that drops them first adds the users, and the deletions from `DeletedUser`, that the previous release stored
  during the deploy; then `createdById` can get its foreign key to `User`;
- `src/users/legacy-orgs.controller.ts`: `GET /api/orgs` and the paths `/api/orgs/:orgId/...` for workplace tabs opened
  before the deploy.

## Deleted accounts

- `DELETE /internal/user-data` is called by `auth` only, when a user deletes their account. Routes under `/internal` are
  outside `/api`, so the gateway never reaches them; they take only the auth service's own token
  (`AccountDeletionGuard`), never an access token, and are left out of Swagger.
- `UsersService.deleteUserData` deletes everything the user owns: add every new entity to it. It must stay safe to
  repeat: `auth` asks until it gets an answer.
- The `User` row stays with `deletedAt` set, so a still valid access token cannot store data again. Creating and deleting
  take the same per-user lock (`lockUser` in `users.service.ts`).

## Lists

- Every list endpoint of something a user can have many of is paged by cursor with `src/pagination/pagination.ts`:
  query `PageQueryDto` (`limit`, default `PAGE_LIMIT_DEFAULT` = 50, at most `PAGE_LIMIT_MAX` = 100; `cursor`),
  answer `{ items, nextCursor }` (`nextCursor` null on the last page). The order is always `updatedAt desc, id desc`
  (`LIST_ORDER`, `afterCursor`, `toPage`), backed by a `(createdById, updatedAt desc, id desc)` index. A malformed cursor
  gets 400.
- List items are summaries: select only the fields a list shows, never the whole row (`GET /:id` gives that).
  `GET .../profile-data` reads its summary fields out of the JSONB document in SQL (`summaryQuery`), so neither the
  document nor the photo leaves the database; keep the parameters of that query in the order the HTTP test's fake
  reads them (createdById, text pattern for title and project, cursor, row count). It also takes `q`, a case-insensitive search in the
  title and the project.
- An uploaded photo (`basics.image` as a `data:` URL) is served by `GET .../profile-data/:id/photo`; the list links
  it as `imageUrl` with `?v=<updatedAt>` and the answer is cached as immutable. A photo given as a link stays the
  link.

## JSON Resume content

- `ProfileData.content` is a JSON Resume v1.0.0 document, validated field by field by the DTOs in `src/profile-data/dto/json-resume.dto.ts` (length and item-count limits in `JSON_RESUME_LIMITS`). Only fields of the specification are accepted: anything else, at any depth, gets 400. The exceptions are cvkeeper fields the spec allows as additional properties: the link between projects and work, `work[].id` (unique in the document) and `projects[].workId` (must name a `work[].id`), both `[A-Za-z0-9_-]` of at most `JSON_RESUME_LIMITS.linkId` characters; and `work[].keywords`, the technologies used at a place of work (same limits as other `keywords`). Do not add other custom fields to these DTOs.
- A user has at most `PROFILE_LIMIT` (10) records (`src/profile-data/profile-limit.ts`):
  creating or duplicating one more gets 403 with `{ code: 'LIMIT_REACHED', metric: 'profiles', limit }`. Every new way to
  add a record must go through `insert` of `ProfileDataService`.
- `PATCH` replaces `content` as a whole; `POST .../profile-data/:id/duplicate` copies a record, under the `title` and `project` of the request if it has them; the source's `project` is never copied.
- `ProfileData.project` is the vacancy or project a record is meant for, the user's own note: empty by default, never
  part of the resume.
- `basics.image` takes an http(s) URL or the photo itself as a PNG/JPEG base64 `data:` URL of at most `JSON_RESUME_LIMITS.imageDataUrl` characters.
- The workplace reads these limits from the OpenAPI document, so changing a DTO means running `pnpm api:generate`.

## Save conflicts

- `PATCH .../profile-data/:id` takes the `updatedAt` the change started from; when the stored record is another version
  it answers 409 and changes nothing. `updateManyAndReturn` checks, writes and returns in one statement: never read the
  record back separately, or the caller gets the version of a later save and overwrites it unknowingly.
- `updatedAt` is compared exactly: the column is `TIMESTAMP(3)`, the milliseconds JSON has. Keep that precision.
- It is optional: workplace tabs loaded before it existed save without it, and renaming from the list sends only
  the title and the project. A new client that sends `content` must send it.

## Find and replace

- `POST .../profile-data/replace/preview` lists the matches of a text in all profile data of the user, or only
  in the records of `profileIds` (404 when one is missing, 400 for an empty list), and stores nothing;
  `POST .../profile-data/replace` takes the same text plus the records (`id`, `updatedAt`) and paths to change, and changes all of them in one transaction or none. A record changed since the preview gives 409.
- `src/profile-data/replace-text.ts` does the replacing (pure functions). It searches only the fields named there
  (`TEXT_FIELDS`, `LINE_LISTS`, `TAG_LISTS`): add a new text field of the JSON Resume DTOs to one of them, or to the
  list of unsearched fields in `replace-text.spec.ts`, which fails until you do.
- When the replacement holds the text to find (`React` to `React.js`), places that already read as the replacement are
  no matches, so nothing becomes `React.js.js`.
- A tag its list already holds and a value nothing is left of are removed. `entity` of a project linked to a work entry
  is not searched: it follows the company name.

## Resumes

- `Resume` (`src/resumes`, routes `api/resumes`, CRUD + `duplicate`) ties profile data of the same
  user (`profileDataId`, else 400) to a built-in template of the renderer (`templateId`, the template's
  folder name, not checked here: the renderer answers 404 for an unknown one) and render settings (`settings`,
  `ResumeSettingsDto`, the same rules as the renderer's `RenderSettingsDto`: change both together). `PATCH` replaces
  `settings` as a whole.
- Profile data a resume shows cannot be deleted: `DELETE .../profile-data/:id` answers 409. The foreign key is
  `NoAction` rather than `Restrict`, so one statement may delete both.
- The template catalog lives in the renderer only (`GET /api/render/templates`); the api has no template table.

## DTOs and Swagger

- Nested request DTOs need `@ValidateNested()` + `@Type(() => Dto)` so the global pipe checks and whitelists their fields.
- For a lazy Swagger type write `type: () => Dto` inline in the options object: `nestjs/swagger` recognizes a lazy type only by the function name `type`, and an anonymous thunk produces an empty `$ref` that breaks `pnpm api:generate`.
- When a JSON column needs a typed response (e.g. `ResumeDto.settings`), extend the generated DTO with `OmitType` and
  declare the field; the generated one types JSON as a bare `Object`.
- `prisma generate` does not delete DTO files of removed models: delete them by hand.
- Generated Prisma DTOs (`src/generated/dto`) hold scalar fields only (`separateRelationFields`); relation fields are in `*_relations.ts` and must not be used as Swagger response types, because circular relations break `pnpm api:generate`.

## Tests

- HTTP-level tests boot the real `AppModule` with `PrismaService` overridden by an in-memory fake (see `src/profile-data/profile-data.http.spec.ts`), so they run without a database.
