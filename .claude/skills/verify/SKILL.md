---
name: verify
description: Check the current branch against the definition of done in CLAUDE.md (build, tests, specs, generated code, docs) and report what is missing. Use before opening or updating a pull request, or when asked to verify the work.
---

Check the work on this branch and report. Do not commit, push or open a pull request as part of this skill.

1. **Scope.** Run `git fetch -q origin main`, `git status --short` and `git diff --stat $(git merge-base origin/main HEAD)`.
   Read the untracked files too: the diff does not show them. Stop and say so if the branch is `main` or nothing changed.
2. **Generated code.** If a controller, a DTO or a `schema.prisma` changed, run the matching generate command from
   `AGENTS.md`. Files that change because of it were out of date: name them in the report.
3. **Build and tests.** Run `pnpm build && pnpm lint && pnpm check-types && pnpm test` as one command.
   Send the output to a file in the scratch folder and read only
   the summary, or the failing part, so a green run costs few tokens. Check the exit code of the command itself, not
   of a `tail` after it. When only Markdown files changed, skip this step and step 4: CI runs the checks anyway.
4. **Specs.** Every new or changed piece of backend logic needs a `*.spec.ts` next to the code that covers the change.
5. **No weakened checks.** Look in the diff for skipped or deleted tests, new `any`, `@ts-ignore`, `eslint-disable`, and
   CI edits that dodge a failure.
6. **Docs and language.** If a command, convention or architecture fact changed, the nearest `AGENTS.md` must say so.
   All text is English, except the translation files.

If something fails because of this branch, fix it and repeat the failed step. If it cannot be fixed without weakening a
check, stop and say why.

Report one line per step that applies: passed or failed, with the evidence (command and result). Name anything that
was not checked, such as a browser check. These lines go into the pull request description.
