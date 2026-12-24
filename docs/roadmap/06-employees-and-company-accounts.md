# 6. Employees and company accounts

**Done:** the access policy, and in `api` a company an individual can make, with its owner, shared profiles and shared limits
(`apps/api/AGENTS.md`, Companies); the account page makes and renames it. The workplace has a page for the employees
and shows whose resume a profile is: the name leads in the lists, which are filtered and grouped by it, and it is chosen for a
new profile and in the editor. `auth` knows accounts of a company: the owner stops and deletes them, and they go with the
account of the owner. **Next:** invitations that make such accounts, managers, a plan given to a company (an invitation to a plan of a person is of no use to one).

Before a company gets a second person:

- managers must see and close each other's links to a profile, and be warned of their readers before a change: today a user
  gets only the links they made.

An **employee** is a person the company keeps profiles of; they may have no account. A **manager**
(`OrganizationManager`) is an employee whom the company has allowed to work in its workspace: to edit and print the
resumes of other employees. The owner is a manager too. The other users of the company have no row there.

**Personal and company data never mix.** Companies usually give an employee a work email, so an employee signs in with
an account of their own for that company. A personal account is never invited or linked, and
becomes a company account only when its user creates a company.

```
Employee:    + userId?                                     -- comes with the invitations
ProfileData: + visibility (INTERNAL | SHARED_WITH_EMPLOYEE)     -- INTERNAL by default
             + employeeAccess (READ | EDIT)                     -- for a shared profile
Notification: id, userId, organizationId?, type, payload Json, readAt?
auth User:   + deactivatedAt?
```

- **A company account belongs to exactly one company** (`User.organizationId` in `api`). It has no personal data beside
  it and cannot leave the company or be turned into a personal account. Someone who also wants a
  personal account signs up with another email.
- **The owner belongs to the company too.** A company is created together with its owner's account at sign-up, or later
  by an individual, whose account then becomes the owner's. So nobody chooses an organization at sign-in: the account
  decides it. The profiles an individual already has move into the company, after a warning the user
  confirms (decided on 2026-12-24).
- **Working on other people's resumes is a permission,** not another kind of account. The company gives it to some of its
  employees and can take it back; the employee's account and own profiles stay as they are.
- **Recruiters (HR) are not part of this.** They are a separate audience with a process of their own, not tied to an
  outsourcing company, and may use personal accounts (see [One app for every audience](../roadmap.md#one-app-for-every-audience)).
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
- **What the employee sees:** the profiles the company shared with them; read-only, or editable with `EDIT` access
  (item 7). Without the permission above they see nothing else of the company.
- **One access policy** (`canSee` / `canEdit` for a profile and a user) used by profiles, links to resumes, printing,
  find and replace, tasks and files, instead of checks in each controller. It lands before company batch uploads.
- **Notifications** start in-app (bell with a list). Email comes later: mail is in `auth` today and would move to a
  shared module.

- **Plans of companies** are sized by the number of employees and written down already, limits in `COMPANY_PLANS` of `api`,
  prices in `COMPANY_PLANS` of `auth`: up to 25 employees €29 a month, up to 100 €89, up to 300 €219, without VAT. Limits
  are of the whole company, about six profiles for an employee. They are estimates: check them with the first companies.
  This item gives them to a company (`AccountPlans` is by `limitsId`, which for these accounts becomes the company's id)
  and shows them.
- **Names in a company's list:** the employee's name leads, then the project, the job title and the profile's title
  (`profileHeading`). The title is filled in by default ("Resume"), as companies will hardly use it. Find and replace still
  names a profile by its title alone: the preview of `api` has to give the employee first.
