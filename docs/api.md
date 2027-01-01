# How api behaves

The rules behind [`apps/api`](../apps/api/README.md), one by one. Accounts, sign-in and plans have a page of their own:
[How auth behaves](auth.md).

## Access and saving

- **Access.** A record belongs to a user, or to the company of the user, and every query is limited to who holds the access
  token. A stranger gets a 404, which does not reveal that the record exists.
- **Validation.** A profile is checked field by field against JSON Resume v1.0.0. Unknown fields are refused at any depth
  instead of being dropped, so nobody loses data without noticing.
- **Save conflicts.** `PATCH` takes the `updatedAt` the edit started from. The check, the write and the answer are one
  statement, so two saves of the same version cannot both pass; the second gets a 409.
- **Find and replace.** A preview lists every match in the chosen profiles, then those that are kept change in one
  transaction. If a profile was edited in between, nothing is changed.
- **Lists.** Paged by a cursor on `(updatedAt, id)` with a matching index. Summary fields are read out of the JSONB document
  in SQL; the document stays in the database.
- **Photos.** A document is sent with its photo as a `data:` URL; the api stores the photo apart, once for each owner, and puts
  its address into `basics.image`. Only the user and their company can open it, and one that no resume names is deleted after
  a week.
- **Preferences.** How the user arranges the list of profiles, the look they chose last (a new profile starts with it), the
  language and whether to ask before readers of a shared resume see a change are one row per user, so they are the same on
  every device. A change replaces one part and leaves the others; of two devices, the last change wins.
- **Skills of a person.** One list for all profiles: a skill has a level from 1 to 5, if the person sets one, and may stand in
  several groups. Reading the list first adds what the profiles name and it has never had, each spelling of a technology once
  and with the groups of the resume; what the person took off does not come back. A profile holds no level.
- **My experience.** All a person has done, more than fits into a resume: one document per user in a table of its own, so it counts
  against no limit and no link, print or search can reach it. It has no name or contacts. `PUT` takes the `updatedAt` it started
  from, as `PATCH` of a profile does.
- **Deleted accounts.** The data goes in the transaction that deletes the account. The id of the deleted user is kept,
  because their access token stays valid for up to 15 minutes and must not create the data again. Usage counters are kept
  too: they are counted under the `limitsId` of the token, which a new account of the same email shares with the deleted one.

## Limits

- **Plans.** One service, `Entitlements`, knows what a user may do, from the table in which `src/auth` keeps who has which
  plan. A plan ends by the clock, without a job; what is above the limit then stays, only new things are refused.
- **What Free has.** 5 profiles and 5 links; in 30 days 20 PDFs, 3 files read and 3 requests to the model for a vacancy (a
  tailored resume or a letter). The other plans are in [`plans.ts`](../apps/api/src/entitlements/plans.ts), those of
  companies also in [cvkeeper for companies](companies.md#plans).
- **Counting.** A check takes an advisory lock per user first, so parallel requests cannot pass a limit together. A limit
  over time counts from the first use, not from the start of a calendar week or month. What fails is given back, but
  attempts have a limit of a day, so failures are not free. An admin can start the limits over time of one user anew.
- **Names.** Once everybody may make a company, a personal account holds profiles with at most 3 different names, in every
  plan: a person may be spelled differently in several languages, while resumes of employees and candidates belong to a
  company. Case and extra spaces make no difference, a renamed profile frees its old name, and an account above the limit
  keeps the names it has. When the names are used up, a resume with another one is not printed either.

## Queues

Prints and everything a model does wait in one table of Postgres.

- **One job, one worker.** A worker takes a job with `FOR UPDATE SKIP LOCKED` and a lease: two containers of a deploy never do
  the same job at once, and the job of a crashed one is done again. An answer that comes after the lease is over is dropped.
  A failure is tried once more, then the use is given back.
- **Fair turns.** Three files are read and three vacancies answered at a time, two histories read, two letters written and two PDFs printed. One
  user, or a company with a long list, does not hold up the others. A company has at most six files read at once.
- **Waiting.** The page is told about how long it takes, never a place in the queue.
- **What is kept.** The uploaded file is deleted once it is read, and the text sent to a model once it has answered. A draft
  and the edits or picks for a vacancy stay for 7 days, a letter for 30, a PDF for up to 7. None of it gets into the backups.

## Language model

Without `ANTHROPIC_API_KEY` all of this is off. A cap of the whole service a day bounds the bill whatever the number of
accounts, as an account costs only an email.

- **Reading a resume file.** A PDF, or the text of a Word file (DOCX), goes to a Claude model, which answers in a fixed JSON
  format; the result is a draft the user checks before saving. The text of a Word file is taken out by `api` itself, with bounds on
  what is unpacked, as the file is a stranger's.
- **Many files of a company.** Its managers upload many PDF, Word and JSON Resume files, each a request of its own, and then
  decide on a list whose resume each is: of an employee, of a new one, or of nobody. Nothing becomes a profile before that.
  The list may have 200 files and 100 MB.
- **Tailoring to a vacancy.** The model gets the text of the vacancy and the profile without its contacts, and answers with a
  list of edits: new texts, keywords, a new order of bullets or skills, and bullets to leave out. `api` drops an edit that
  points to a field that may not change, states a number or a technology the profile lacks, or leaves out a bullet that
  shows a requirement or one of the last two of a job; the user decides on the rest. For a requirement the profile
  lacks the model may name plain skills almost anyone in the profession has, such as Git: `api` keeps only names from the
  vacancy, and one click of the user adds them. Once for each vacancy the model also words what the user says about
  requirements the profile lacks, without counting it. A manager of a company may send one vacancy for up to 10 profiles at
  once: each counts as one request, and all are taken or none.
- **Picking from My experience.** The model gets a vacancy and the whole history of a person, without links and references, and names
  the jobs, projects and bullets that suit, with the requirements each one shows. It writes no text, and `api` drops a place
  the history does not have. It is for personal accounts and counts as one request, which also covers the first tailoring of
  the resume made this way to the same vacancy, as long as the picks are kept.
- **Cover letters.** The model writes a letter from a profile and a vacancy, as one request of the same limit. Every sentence
  about the person comes with the places of the profile it is based on, and `api` leaves out one that states a number or a technology
  these places lack. The user edits the letter. The vacancy sent last is offered again, so nobody pastes it twice for the
  edits and the letter.
- **Vacancies.** Each vacancy the model has read is kept once for its user, with its title, the profiles its edits were saved into and
  the letters for it, until the user deletes it. In a company too only its user sees it.

## Prints and links

- **PDFs.** The user asks `api`, which counts the PDF and queues it in the same transaction. `renderer` prints it, one of a user
  at a time. The same resume downloaded again is not printed or counted while its PDF is kept: a week, or less when the
  files of all take more than 5 GB. A print still waiting 15 seconds after its page was closed is given back too.
- **Links to resumes.** A link shows the profile as it was last saved, so a saved edit reaches readers at once, at the same
  address. So does its look, unless the link has a look of its own. The address holds 128 random bits. Anyone with it may
  read, or only signed-in users.
- **What a link hides.** The phone and the references are left out unless the owner shows them, and what is hidden is cut
  before the page is made.
- **Closing a link.** The link is read on every request, so a closed one stops working at once; deleting the profile closes its
  links. An admin can stop a user from sharing: the links open for nobody, as if closed, until the admin allows it again. A
  new account of the email of a deleted one keeps the block, as it does the limits.
- **Many readers.** The page of a version is made once and kept in memory for five minutes; when many are to be made, readers
  wait for their turn and are told how long it takes.
- **PDFs of shared resumes.** A reader has no counter: an unchanged resume is printed once and its PDF is kept for the next
  readers. New PDFs are limited by a number a day for all links of an owner (20 on Free), so changing a profile again and
  again does not keep the printer busy. They are printed one at a time, apart from the prints of users.

## Companies

What a company gets is in [cvkeeper for companies](companies.md).

- **Changes proposed by employees.** A company may let an employee propose changes of a profile it shares with them. They are
  stored beside the profile with a copy of the version they started from, and a manager accepts all of them or none; until
  then prints, links and offers show the version of the company. The decision names both versions the manager saw: a later
  one, or a decision of another manager, gets a 409.
- **Offers to clients.** An offer holds copies of the resumes, so a later edit reaches the client only when a manager renews
  the copy. Closed, over and unknown offers are the same 404.

- **Levels of skills.** An employee proposes a level, a manager approves it or sets one at once. The search and the comparison
  count only approved levels, and show who has none apart, never as a low one.
- **Years of a technology.** Counted from jobs and projects that name it: in the search of the profile that fits best, in the
  comparison of all profiles of a person together. The search asks for no least number of years, as that would drop, unseen,
  whoever names a technology only in the list of skills.

## Counts of the site

The browser sends one word for the source of a visit (Google, LinkedIn, "other", ...), without cookies, and `api` adds one to a
total of the day; opening the sign-up form is counted the same way. Nothing recognizes a visitor, so these are visits, not
people. The list of sources is fixed, crawlers are left out, and an IP address may add 20 a minute.
