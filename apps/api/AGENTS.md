# apps/api

NestJS core API with Prisma (port 3002). Repository-wide rules are in the root `AGENTS.md`.

## HTTP setup

- `src/configure-app.ts`: cookie parser, JSON body limit `REQUEST_BODY_LIMIT` = 1 MB (must match the gateway's `client_max_body_size`), global `ValidationPipe` with `whitelist` + `forbidNonWhitelisted`.
- `nest-cli.json` copies `src/generated/client` into `dist` (as `auth` does): the generated Prisma client is JavaScript, which `tsc` does not emit.
- `PrismaService` is provided once by the global `PrismaModule`; feature modules must not list it in their own `providers`.

## Organizations

- Data belongs to an **organization**, never directly to a user. Every user has one `PERSONAL` organization (created on the first `GET /api/orgs`); companies are `COMPANY` organizations with several members (`Membership`: `OWNER` / `ADMIN` / `MEMBER`).
- A new entity gets `orgId` (FK to `Organization`) plus `createdById`. Its routes live under `api/orgs/:orgId/...` with `@UseGuards(CommonJwtAuthGuard, OrgMemberGuard)` and `@ApiParam({ name: 'orgId', type: String })`, and handlers take the org from `@CurrentOrgId()`, not from the raw param. Queries filter by `orgId`. A non-member gets 404.
- Protected controllers use `@UseGuards(CommonJwtAuthGuard)` and `@CurrentUserId()` from `@repo/common-auth`; the JWT comes from the `access_token` cookie or a Bearer header.
- Patterns to follow: `src/profile-data` (CRUD module) and `src/organizations`.

## JSON Resume content

- `ProfileData.content` is a JSON Resume v1.0.0 document, validated field by field by the DTOs in `src/profile-data/dto/json-resume.dto.ts` (length and item-count limits in `JSON_RESUME_LIMITS`). Only fields of the specification are accepted: anything else, at any depth, gets 400. The exceptions are cvkeeper fields the spec allows as additional properties: the link between projects and work, `work[].id` (unique in the document) and `projects[].workId` (must name a `work[].id`), both `[A-Za-z0-9_-]` of at most `JSON_RESUME_LIMITS.linkId` characters; and `work[].keywords`, the technologies used at a place of work (same limits as other `keywords`). Do not add other custom fields to these DTOs.
- `PATCH` replaces `content` as a whole; `POST .../profile-data/:id/duplicate` copies a record within its organization.
- `basics.image` takes an http(s) URL or the photo itself as a PNG/JPEG base64 `data:` URL of at most `JSON_RESUME_LIMITS.imageDataUrl` characters.
- The workplace reads these limits from the OpenAPI document, so changing a DTO means running `pnpm api:generate`.

## Resumes

- `Resume` (`src/resumes`, routes `api/orgs/:orgId/resumes`, CRUD + `duplicate`) ties profile data of the same
  organization (`profileDataId`, else 400) to a built-in template of the renderer (`templateId`, the template's
  folder name, not checked here: the renderer answers 404 for an unknown one) and render settings (`settings`,
  `ResumeSettingsDto`, the same rules as the renderer's `RenderSettingsDto`: change both together). `PATCH` replaces
  `settings` as a whole.
- Profile data a resume shows cannot be deleted: `DELETE .../profile-data/:id` answers 409. The foreign key is
  `NoAction` rather than `Restrict`, so deleting an organization still cascades to both tables.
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
