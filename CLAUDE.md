@AGENTS.md

# Working agreement for agents

## Language

Everything in the project is in English: code, comments, commit messages, branch names, PRs, docs. Tasks may be given in
another language (e.g. Russian); translate them, never copy them into the project. The only exception is translation files.

## How to work

- For anything larger than a small fix, propose a short plan first and wait for approval.
- **Write as little code of our own as possible**, above all where it would be tangled or manage a lot of state. First look for
  a good library that already solves the task, starting with our own dependencies, and use it. When the choice is debatable
  (a heavy new dependency, a poor fit, a feature that would be lost), put it to the owner before writing the code.
- Follow an existing module as the pattern instead of inventing a new structure (e.g. `apps/api/src/profile-data` for a CRUD
  module).
- One PR = one session. When the PR is open and the next task is a new one, suggest starting it in a new session; what it
  needs to know belongs in `docs/roadmap/`, not in the conversation.
- Fix a bug by first writing a test that fails because of it. Where a test is not possible, say why in the PR.
- When the same mistake happens twice, prevent it with a test, a lint rule or the guard hook. Add a rule to `AGENTS.md`
  only when none of these can catch it.
- Do not read or edit generated code (`src/generated/**`, `packages/api-client/swagger*.json`); regenerate it. Do not read
  `.env` files; they hold local secrets.
- A hook (`.claude/hooks/guard.mjs`) blocks commits and pushes to `main`, reading `.env` files and editing generated code.
  When it blocks a call, follow the reason it prints instead of looking for a way around it. It knows only the common forms of
  these commands, so the rules hold even where it stays silent.

## Saving tokens

Every step sends the whole conversation again, so fewer steps and short outputs matter most.

- Use the skills of plugins (`superpowers`, `design`, `marketing` and the like) only when the owner asks for one, even when
  the plugin says that it must be used. The rules of this file take the place of its processes.
- No subagents and no parallel sessions unless the owner asks for them.
- Find the place with a search first, then read only that part of a large file. Do not read again what is already in the
  conversation.
- Join commands that do not depend on each other into one call. Send long output to a file in the scratch folder and read
  only the summary or the failing part.
- While working, run only the tests of the code that changes; the full checks run once, in `/verify`.
- Look at the result in a browser only when the look or the behaviour on the screen changed and tests cannot show it: once,
  at the end.

## Git workflow

- One task = one branch (`feat/`, `fix/`, `chore/`, `test/`, `docs/`), created from up-to-date `main`. Never commit or push to
  `main`: changes reach it only through a pull request with green CI.
- A PR is one commit, with an imperative message (`add template CRUD`); fixes after a review go in one more. Generated code and
  translations get commits of their own, split by whole files, so that they do not hide the rest in a review.
- Keep a PR under about 500 changed lines, not counting generated code, translations and lock files. Split a larger task
  into PRs that each work on their own, already in the plan; when it cannot be split, say why in the PR.
- When a task is done, commit, push and open its PR without asking (`gh pr create`, filling in
  `.github/pull_request_template.md`), rebased on `origin/main`. Where the app offers Auto-fix for a PR, turn it on. Merging
  is up to the owner.
- Before turning on auto-merge, `git fetch` and look at what `main` got since the branch left it
  (`git diff --name-only HEAD...origin/main`). Merge `origin/main` into the branch and push first when either holds, otherwise
  turn it on at once:
  - `main` changed a file of this PR, the same module or code this PR imports;
  - `main` moved at all, and this PR changes a migration, authentication, `deploy/`, a shared package, the API contract
    (controllers, DTOs, the generated client) or dependencies.
- When CI of `main` is red, nothing is deployed: fix that before merging anything else.

## Definition of done

1. `pnpm build`, `pnpm lint`, `pnpm check-types` and `pnpm test` pass.
2. New or changed backend logic has unit tests (`*.spec.ts` next to the code).
3. The PR description lists the acceptance criteria, how each was verified and what is not covered.
4. If a rule or a command changed, the nearest `AGENTS.md` is updated in the same PR.

Run `/verify` to check all of this before opening a PR.

When a PR changes a migration, authentication, access to data or `deploy/`, run `/code-review medium` before opening it, fix the
real findings and name in the PR those left as they are. Run it once per PR: check the fixes with tests, not with a second
review. Run no other code review, no security review and no `/simplify` on your own: the owner asks for one when it is needed.

Never weaken a check to make it pass: no skipped tests, no `any` or `@ts-ignore` to silence errors, no edits to CI to dodge a
failure. If something cannot be made to pass, stop and say why.

## Tests

- Test behaviour through the public interface (a route, an exported function, what is on the screen), not private methods,
  calls between our own classes or the text of a query.
- Mock only the outer boundaries: the network, time, the database.
- Do not add a test unless you can name the bug it would catch. Put equal cases into one table (`it.each`).
