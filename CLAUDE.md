@AGENTS.md

# Working agreement for agents

## Language

Everything in the project is in English: code, identifiers, comments, commit messages, branch names, PR titles and descriptions, review comments, docs and config files. Tasks may be given in another language (e.g. Russian); translate them, never copy them into the project.

The only exception is translation files (locale dictionaries under `packages/i18n`), which hold text in their target language.

## Git workflow

- One task = one branch, created from up-to-date `main`: `git switch main && git pull && git switch -c <type>/<short-name>`.
  Types: `feat/`, `fix/`, `chore/`, `test/`, `docs/`.
- Never commit or push to `main`. Changes reach `main` only through a pull request with green CI.
- Split a PR into commits by kind, so each can be reviewed alone: code with its tests, generated code, translations,
  infrastructure (compose, nginx, `deploy/`, CI, `.env.example`), docs (`AGENTS.md`, `README.md`, `docs/`). Skip empty
  kinds; a PR of a few files stays one commit. Split by whole files, never by hunks, and run the checks once, before
  the first commit. Fixes after a review go in one commit. Messages are imperative (`add template CRUD`, not `fixes`).
- Keep a PR under about 500 changed lines, not counting generated code, translations and lock files. Split a larger task
  into PRs that each work on their own, already in the plan; when it cannot be split, say why in the PR.
- Before opening a PR, rebase on `origin/main` if it moved.
- Before turning on auto-merge, `git fetch` and look at what `main` got since the branch left it
  (`git diff --name-only HEAD...origin/main`). Merge `origin/main` into the branch and push first, so that CI checks both
  together, when either holds:
  - `main` changed a file of this PR, or the same module (a folder such as `apps/api/src/<module>` or
    `apps/workplace/src/features/<feature>`) or code this PR imports;
  - `main` moved at all, and this PR changes a migration, authentication, `deploy/`, a shared package, the API contract
    (controllers, DTOs, the generated client) or dependencies.

  Otherwise turn it on at once, without waiting for a fresh `main`.
- When CI of `main` is red, nothing is deployed: fix that before merging anything else.
- Open PRs with `gh pr create`, filling in `.github/pull_request_template.md`.
- When a task is done, commit, push and open its PR without asking. Where the app offers Auto-fix for a PR, turn it on.
  Merging is up to the owner.

## Definition of done

A task is done only when all of these hold:

1. `pnpm build` passes.
2. `pnpm lint`, `pnpm check-types` and `pnpm test` pass.
3. New or changed backend logic has unit tests (`*.spec.ts` next to the code).
4. The PR description lists the acceptance criteria and how each was verified.
5. If a convention, command or architecture fact changed, the nearest `AGENTS.md` that covers it (root or app) is updated in the same PR.

Run `/verify` (`.claude/skills/verify`) to check all of this before opening a PR.

When a PR changes a migration, authentication, access to data or `deploy/`, also run `/code-review medium` before opening
it, fix the real findings and name in the PR those left as they are. Run it once per PR: check the fixes with tests, not
with a second review. For any other PR the owner asks for a review when one is needed.

Never weaken a check to make it pass: no skipped tests, no `any` or `@ts-ignore` to silence errors, no edits to CI to dodge a failure. If something cannot be made to pass, stop and say why.

## Tests

- Test behaviour through the public interface (a route, an exported function, what is on the screen), not the
  implementation: no assertions on private methods, on calls between our own classes or on the text of a query.
- Put equal cases into one table (`it.each`).
- Mock only the outer boundaries: the network, time, the database.
- Do not add a test unless you can name the bug it would catch.
- In the PR description list the scenarios that were tested and what is not covered.

## How to work

- For anything larger than a small fix, propose a short plan first and wait for approval.
- One PR = one session, as every step reads the whole conversation again. When the PR is open and the next task is a new
  one, suggest starting it in a new session; what it needs to know belongs in `docs/roadmap/`, not in the conversation.
- Fix a bug by first writing a test that fails because of it. Where a test is not possible, say why in the PR.
- When the same mistake happens twice, prevent it with a test, a lint rule or the guard hook. Add a rule to `AGENTS.md`
  only when none of these can catch it.
- Follow an existing module as the pattern instead of inventing a new structure (e.g. `apps/api/src/profile-data` for a CRUD module).
- Do not read or edit generated code (`src/generated/**`, `packages/api-client/swagger*.json`); regenerate it with the commands in `AGENTS.md`.
- Do not read `.env` files; they hold local secrets.

## Guard hook

`.claude/settings.json` runs `.claude/hooks/guard.mjs` before shell and file tools. It blocks commits and pushes to `main`,
reading `.env` files and editing generated code. When it blocks a call, follow the reason it prints instead of looking for
a way around it. It knows only the common forms of these commands, so the rules above hold even where it stays silent.
