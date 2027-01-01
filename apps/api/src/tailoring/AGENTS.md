# Asking a language model

Rules of `src/tailoring`, `src/vacancies` and whatever else asks a model. The rest of `api` is in `apps/api/AGENTS.md`.

The rules and their reasons are in `docs/language-model.md`.

- The answer is JSON enforced by a schema (`output_config.format`), all fields required, and holds only what is new:
  never a whole resume that `api` already has. Check in code what the schema cannot.
- Texts of users and files go into the user message as data, never into the system prompt.
- Wrap every call of the API in `tellingUnpaid` (`src/language-model`) and end its job with `failUnpaid` on `UnpaidModelError`: the
  owner gets a report that names the reason, and nobody loses an attempt while the model is not paid for.
- `src/tailoring`: `profileForModel` lists the sections a model may see, so a new field with personal data must be cut
  there. An edit reaches the user only through `checkAnswer`: a new kind of edit needs its checks there first.
  Check changes with stubs: unit tests of the checks and made-up answers. `pnpm --filter api compare:tailoring` asks the
  real, paid API for every case on two models: run it only when the question is about the model itself, and only after
  the owner has agreed to its price. Then read the edits it writes to a file. Say in the PR what was not measured.
- The profile and the wishes (`Job.input`) are deleted when the job ends, the edits after `RESULT_KEPT_MS`, with their
  profile, or when the next ones for it are asked for. `src/tailoring` logs nothing of a vacancy, a profile or an
  edit.
- A manager asks for up to `TAILORINGS_MAX` profiles at once (`/api/company/tailorings`): one job and one AI action
  for each, all or none, up to `COMPANY_SERVICE_TAILORINGS` of the day.
- An employee tailors only what `ProfileAccess.tailorable` and `Entitlements.mayTailor` allow. A use counts in three
  counters (the company, all its employees, the employee), so `Job.shareOfId` must be stored with whatever is paid by
  `spend`, or a failure gives only the first back. The profile never changes: the result is saved as a draft.
- `WordingQueue` words what a person says about requirements their profile lacks: one job for each tailoring (`Job.tailoringId`),
  paid by it, so it spends only the cap of the service, and `aiAttempts` when asked for again after a failure. A text reaches
  the user only through `checkWording`.
- `LetterQueue` writes cover letters, each one AI action, for who may edit the profile (no employees). `checkLetter`
  drops a sentence about the person whose evidence lacks its number or name, and those after it that `followsOn`
  marks. The notes are a source of facts too, for the sentences marked `fromNotes`. The name is added by `api` and
  never sent. `LETTER_KEPT_MS` is in the privacy policy.
- `PickQueue` asks what of `Experience` suits a vacancy, for individuals only. The model writes no text of a resume: it names places,
  and `checkPicking` keeps those that are there. The workplace makes the resume of them.
- A PICK also pays for one tailoring, and only `TailorQueue.coveringPick` decides which: the first one to the same text of a profile
  made after the pick and named among those of its vacancy (`VacancyProfile`). `Job.cover` of the PICK tells what became of it, not
  the TAILOR, which the user may delete. A failure gives back the cover, never an AI action, and another try takes `aiAttempts`.
- `src/vacancies`: `keepVacancy` stores a vacancy in the transaction that ends its job as done, once for each user and text, until
  the user deletes it; the privacy policy says so. Only its user reads it: never show one to a manager or to another employee.
  Take the jobs before the vacancies, as the end of a job locks both in this order.
- Every other paid use of a model spends `aiActions`, `aiAttempts` and a cap of the whole service (`SERVICE_TAILORINGS`), in the
  transaction that adds the job. `TAILOR_TIMEOUT_MS` must stay below `LEASE_SECONDS` of `TailorQueue` and
  `stop_grace_period` of `deploy/docker-compose.yml`.
- Without `ANTHROPIC_API_KEY` tailoring is off. The workplace follows `enabled` of the status, never a value of its build.
