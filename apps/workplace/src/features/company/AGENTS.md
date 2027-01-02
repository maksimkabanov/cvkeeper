# Workspace of a company

- An employee who does not manage only reads, except in the editor (`profiles/:id`, under `KnownRole`): with `employeeAccess` `EDIT` the employee changes a copy of
  their own there (`features/company/working-copy.ts`) and proposes it. The profile itself never changes from it, so nothing
  in the editor may print, share or save elsewhere what the company has not accepted: hide such an action when `proposes`.
- A manager decides on the review page (`profiles/:id/review`) about the two versions on the screen: after a 409 show the
  latest ones, never resend. What accepting would undo of the company's later changes is marked (`undoes` of `revision-diff.ts`).
- The emails of an account and its invitation are told only to the owner; a manager sees only who has an account
  (`noAccount`).
- An invitation of a company (`pages/join.tsx`) opens outside of the app also for who is signed in. Its code is after
  `#`: never put it into a request's address. What it warns of is promised by the privacy policy and the terms: change
  them together.
- Whose an uploaded resume or an imported person is, is only suggested (`@repo/same-person`): nothing is saved before the manager
  confirms, and a match by the name alone is never ticked for them. The email of an uploaded resume never becomes the work email
  of an employee.
- Offers to clients hold copies of profiles: a change of a profile reaches the client only by `renewResume`. Each
  change answers with the whole offer (`useOffer`), and they are sent one after another.
