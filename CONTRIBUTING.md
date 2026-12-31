# Making a change by hand

The short way from an idea to production, without an agent. The details are where the links lead. How to set up a machine:
[Run it locally](docs/development.md).

## An ordinary change

1. Start from fresh `main`. The types of branches are `feat/`, `fix/`, `chore/`, `test/` and `docs/`.

   ```bash
   git switch main && git pull && git switch -c fix/short-name
   ```

2. Make the change with `pnpm dev` running, at `http://localhost:8000`. The rules of the part you change are in the
   `AGENTS.md` of its folder.
3. Check it. CI does the same and also runs the browser tests (here: `pnpm test:browser`, needs Docker).

   ```bash
   pnpm build && pnpm lint && pnpm check-types && pnpm test
   ```

4. Commit in English, as an order: `add template CRUD`, not `fixes`. Then push and open the pull request.

   ```bash
   git push -u origin HEAD
   gh pr create --web
   ```

5. Let it merge by itself once CI is green:

   ```bash
   gh pr merge --auto --squash
   ```

A merge reaches [staging](deploy/README.md#staging) by itself a few minutes later: look at it there. People get it with a
[release](deploy/README.md#releases):

```bash
gh workflow run promote.yml -f commit=<id>
```

## If you change this, do that too

| Change                              | Also                                                                                                                          |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `schema.prisma` of `api`            | [A migration](#a-change-of-the-database), then `pnpm --filter <app> db:generate`                                                |
| A controller or a DTO               | `pnpm api:generate`, and commit what it changes                                                                               |
| A text of the interface             | The same key in all three languages: `en`, `es`, `ru`                                                                         |
| A new environment variable          | `.env.example` of the app and all three compose files; `pnpm test:env` checks it ([Keys and secrets](AGENTS.md#keys-and-secrets)) |
| What is stored about a user         | The privacy policy (`apps/web/locales`) and `LEGAL_UPDATED` in `apps/web/lib/legal.ts`                                        |
| Backend logic                       | A unit test next to it, `*.spec.ts`                                                                                           |
| A rule, a command, the architecture | The nearest `AGENTS.md`, and `docs/` or a `README.md` that says otherwise                                                      |

### A change of the database

With the local Postgres running and its address in `apps/<app>/.env`, change `schema.prisma`, then:

```bash
pnpm --filter api exec prisma migrate dev --name add_something
```

Read the SQL it wrote to `apps/api/migrations/`. For some seconds of a deploy the old code works with the new database. So
add in one release, and remove or rename only in a later one, when no running code uses the old column.

## When something is stuck

- **The pull request is behind `main`.** It can be merged as it is, unless both touch the same things: then press "Update
  branch" and wait for CI. Before the next push take that commit: `git pull --rebase`.
  ([Merging pull requests](docs/development.md#merging-pull-requests))
- **There is a conflict.** `git fetch && git merge origin/main`, fix the files, commit, push. Do not merge a generated file
  or `pnpm-lock.yaml` by hand: take either side, then run `pnpm api:generate`, `db:generate` or `pnpm install`.
- **CI is red.** `gh pr checks` names the job; its log is a click away, and a failed browser test keeps its report there. Fix
  the cause: a test that is skipped or a type silenced with `any` comes back later.
- **`pnpm dev` stops at once.** A variable is missing in an `.env`: `pnpm env:sync` adds it, and you fill it in.
- **Production broke after a release.** Press "Revert" on the merged pull request, merge the new one and release it. Faster: put the last
  good version into `IMAGE_TAG` on the server ([Day to day](deploy/README.md#day-to-day)). Neither undoes a migration.

## Never

- Push to `main`: only pull requests reach it.
- Run `docker compose up` on the production server: it recreates the database.
- Edit generated code (`src/generated`, `packages/api-client/swagger*.json`): the next generation overwrites it.
- Commit an `.env`, a key or data of a user. The repository is public, and so is its whole history.
- Write about weak spots or the state of production in a pull request or the roadmap.

What a finished change needs is in the [definition of done](CLAUDE.md#definition-of-done). How production works, and what
to do on the server, is in [`deploy/README.md`](deploy/README.md).
