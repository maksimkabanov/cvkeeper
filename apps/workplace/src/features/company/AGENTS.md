# Workspace of a company

The rest of the app, also what everybody sees of companies, is in `apps/workplace/AGENTS.md`.

- An employee who does not manage only reads, except in the editor (`profiles/:id`, under `KnownRole`): with `employeeAccess` `EDIT` the employee changes a copy of
  their own there (`features/company/working-copy.ts`) and proposes it. The profile itself never changes from it, so nothing
  in the editor may print, share or save elsewhere what the company has not accepted: hide such an action when `proposes`.
- The same editor under `profiles/offered/:id` (`offers`) edits a new profile the employee offers. What only a profile
  of the company can do is offered there with `owns`.
- What an employee tailors is saved only as an offered profile, and nothing offers them a plan (`mayEdit`).
- A manager decides on the review page (`profiles/:id/review`) about the two versions on the screen: after a 409 show the
  latest ones, never resend. What accepting would undo of the company's later changes is marked (`undoes` of `revision-diff.ts`).
- On such a page (also `profiles/offered/:id/review`) the changes and the resume with the changes marked are made of the
  same `comparedResume`, as the marks count its entries.
- The bell (`notification-bell.tsx`) is only for accounts of a company. A new kind of notification needs a text in
  `company.bell.types` and an address in `targetOf`.
- A decision about a proposed level of a skill (`features/company/skill-levels`) sends the proposal that is on the
  screen; after a 409 show the list anew.
- Over the list of employees stand only "Find by skills", "Add employee" and `OtherWaysMenu`, where a new way to add
  goes, and one row with the search.
- The emails of an account and its invitation are told only to the owner; a manager sees only who has an account
  (`noAccount`). An employee with an account is deleted through `/api/auth`.
- Nobody is invited by adding alone: the owner ticks it. Several are invited one request after another (`inviteAll`),
  which stops at a limit of the day.
- An invitation of a company (`pages/join.tsx`) opens outside of the app also for who is signed in. Its code is after
  `#`: never put it into a request's address. What it warns of is promised by the privacy policy and the terms: change
  them together.
- The search of people keeps what was asked in the address of its page. A new part goes through `readSearch` and
  `writeSearch`, which drop what the api would refuse.
- The table that compares employees (`features/company/comparison`) keeps who and what in its address (`comparisonAddress`), by ids and never
  by names. A level nobody has set is said in words, never shown as a low one, and a proposed one stands apart from the approved.
- Many resumes of a company (`features/company/uploads`) are one list for all its managers: another manager may decide
  on a file at any time (404: load the list again). Whose resume it is, is only suggested (`@repo/same-person`): with
  several candidates nobody is, and nothing is saved before the manager confirms. A row says what matched, and one
  matched by the name alone (`needsCheck`) is never confirmed with the others before the manager has checked it. The
  email of a resume never becomes the work email of an employee.
- That is so except in `features/company/from-profiles`, where an employee is made of a profile: the email of the resume
  is put into the field, as the manager sees it first. Who is alike is offered first; with several, none is suggested
  and the row is not ticked.
- The import of employees reads the CSV file in the browser and sends only the people the manager ticked, all in one
  request. The api leaves out known emails alone, so who is only alike (`similar`) must be shown and is never ticked
  for the manager.
- Offers to clients hold copies of profiles: a change of a profile reaches the client only by `renewResume`. Each
  change answers with the whole offer (`useOffer`), and they are sent one after another.
