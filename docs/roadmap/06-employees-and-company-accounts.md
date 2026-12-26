# 6. Employees and company accounts

**Done:** the access policy; a company an individual can make, with its owner, shared profiles, limits and links; the page
for its employees, whose names lead in the lists of profiles; accounts of a company, which its owner makes by an invitation, stops
and deletes; managers; profiles shown to their employee, who reads, prints and downloads them, and changes to them proposed by the
employee and decided on by a manager; new profiles employees offer the company; notifications in the app of these and of a profile the company shows its employee or changes. The rules are in the `AGENTS.md` of
`api`, `auth` and `workplace`. A company has a plan of its own, which an admin gives by hand or by a link; its people see it and its
end, and are led to the larger ones at a limit. **Next:** clearer suggestions for uploaded resumes, the import of
employees from CSV, then notifications by email.

Managers see, change and close the links to all profiles of the company, and are warned of the readers of each other's.

An **employee** is a person the company keeps profiles of; they may have no account. A **manager**
(`OrganizationManager`) is an employee whom the company has allowed to work in its workspace: to edit and print the
resumes of other employees. The owner is a manager too. The other users of the company have no row there.

**Personal and company data never mix.** Companies usually give an employee a work email, so an employee signs in with
an account of their own for that company. A personal account is never invited or linked, and
becomes a company account only when its user creates a company.

- **A company account belongs to exactly one company** (`User.organizationId` in `api`). It has no personal data beside
  it and cannot leave the company or be turned into a personal account. Someone who also wants a
  personal account signs up with another email.
- **The owner belongs to the company too.** A company is created together with its owner's account at sign-up, or later
  by an individual, whose account then becomes the owner's. So nobody chooses an organization at sign-in: the account
  decides it. The profiles an individual already has move into the company, after a warning the user
  confirms (decided on 2026-12-24).
- **Working on other people's resumes is a permission,** not another kind of account. The company gives it to some of its
  employees and can take it back; the employee's account and own profiles stay as they are.
- **A personal account is for one person** (decided on 2026-12-26). Its profiles may have at most 3 different names, enough for
  the spellings of one name in several languages; case and extra spaces do not count. The limit works while companies are
  on, is the same in every plan, and takes nothing from an account that has more names already.
- **Recruiters (HR) use company accounts too** (decided on 2026-12-26), as the resumes they keep are of other people. A process of
  their own (candidates, a pipeline) is not part of this item (see [One app for every audience](../roadmap.md#one-app-for-every-audience)).
- **An invitation is a one-time link** sent to the employee's email. It does one of two things:
  - creates a new account for that email, with a password the employee chooses;
  - reactivates the deactivated account this same company already has for that email.
- **Warning before accepting.** The page names the company and the email and says that the account will belong to the
  company, that the company can delete it with everything in it, and that the employee should check that this is not
  their personal email. They confirm it explicitly; nothing is created before that.
- **The email is already taken** (by a personal account or by another company): the invitation is refused, and the
  company sees that the email is in use, not by whom. It can use another email or ask the employee to delete that
  account themselves. Both the sending and the accepting of an invitation check this. Verifying a company's
  domain could solve it later (see [Later ideas](../roadmap.md#later-ideas)); it is too complex for now.
- **When an employee leaves,** the company either:
  - **deactivates** the account: sessions are revoked and sign-in is refused, the profiles stay, and a new invitation
    from the company brings the account back;
  - **deletes** it: the account and the employee's profiles are removed for good and the email is free again. The
    employee was warned of this when they joined.
- **The employee sees the email of the company account but cannot change it:** the company chose it. `auth` refuses
  `change-email` and `confirm-email-change` for such an account, and the Account page shows no form for it. `auth` does
  not know of companies today, so this item must also tell it which accounts belong to one.
- **Only the company deletes a company account:** "Delete account" is not offered to the employee, who is told
  to ask the company. Deleting the company deletes its company accounts. The privacy policy and terms describe these
  accounts before the first invitation is sent.
- **What the employee sees:** the profiles the company shared with them, without their `project`; read-only, or with
  the right to propose changes (`employeeAccess`). They may offer the company a new profile (decided on 2026-12-26), three
  at a time. Nobody sees one before it is sent; a manager accepts it, or refuses it with a comment. An accepted one belongs to
  the company, and its employee may propose changes of it. While a manager has what they sent open for review, and only then,
  the employee cannot change it (decided on 2026-12-26); the review shows what is different beside the whole resume. Without the permission above they see nothing else of the company.
- **One access policy** (`canSee` / `canEdit` for a profile and a user) used by profiles, links to resumes, printing,
  find and replace, tasks and files, instead of checks in each controller. It lands before company batch uploads.
- **Notifications by email** come later: mail is in `auth` today and would move to a shared module. The bell in the app is done.
- **Clearer suggestions for uploaded resumes** (decided on 2026-12-25), one small PR in the workplace:
  - a row says why its employee is suggested: the same email, which is exact, or only the same name, which the manager
    is asked to check, as two people may share it;
  - when the employee already has profiles, the row asks visibly whether to add a profile or to replace one. Adding
    stays the default: replacing overwrites a document, so it is never chosen for the manager.
- **Import of employees from CSV** (decided on 2026-12-25): names and work emails, which most HR services can export.
  - Before anything is saved, a preview shows who is new, who is there already and who does not fit into the plan.
  - People are matched by the rules of uploaded resumes: by the email, else by the name, which the manager checks.
  - It only adds employees: nobody is deleted for missing from the file, and no invitation is sent.
  - Imported before the resumes, the emails make the suggestions for uploaded files exact.

- **Plans of companies** are sized by the number of employees and written down already, limits in `COMPANY_PLANS` of `api`,
  prices in `COMPANY_PLANS` of `auth`: up to 25 employees €29 a month, up to 100 €89, up to 300 €219, without VAT. Limits
  are of the whole company, about six profiles for an employee. They are estimates: check them with the first companies.
  Until they are sold, the people of a company leave requests for them, and a company that is not here yet asks on the site
  (`BusinessRequest`).
- **A company without a plan, or after its end,** keeps everything and has the limits of `COMPANY_PLANS.FREE`: 5 employees,
  1 manager besides the owner, 10 profiles, 5 files and 5 AI actions in 30 days, the rest as a person on Free (decided on 2026-12-26). That is one
  try for each employee, and too little to make a company only for more model calls.
- **The plan an owner had alone sleeps** while the account belongs to a company, and its time goes on. The owner is warned of it
  before it is made.
- **Names in a company's list:** the employee's name leads, then the project, the job title and the profile's title
  (`profileHeading`). The title is filled in by default ("Resume"), as companies will hardly use it. Find and replace still
  names a profile by its title alone: the preview of `api` has to give the employee first.
