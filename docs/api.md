# How api behaves

The rules behind [`apps/api`](../apps/api/README.md), one by one.

- **Access.** A record belongs to a user, and every query is limited to the user of the access token. A stranger gets a
  404, which does not reveal that the record exists.
- **Changes proposed by employees.** A company may let an employee propose changes of a profile it shares with them. They are
  stored beside the profile with a copy of the version they started from, and a manager accepts all of them or none; until
  then prints, links and offers show the version of the company. The decision names both versions the manager saw: a later
  one, or a decision of another manager, gets a 409.
- **Validation.** A profile is checked field by field against JSON Resume v1.0.0. Unknown fields are refused at any depth
  instead of being dropped, so nobody loses data without noticing.
- **Save conflicts.** `PATCH` takes the `updatedAt` the edit started from. The check, the write and the answer are one
  statement, so two saves of the same version cannot both pass; the second gets a 409.
- **Limits.** One service, `Entitlements`, knows what a user may do, from the plan `src/auth` told it: 5 profiles on Free, 50
  on Plus. A plan ends by the clock, without a job; what is above the limit then stays, only new things are refused. A check takes an advisory lock per user first, so parallel requests cannot
  pass a limit together. A limit over time counts from the first use, not from the start of a calendar week or month.
  An admin can start the limits over time of one user anew.
- **Names.** Once everybody may make a company, a personal account holds profiles with at most 3 different names, in every plan: a
  person may be spelled differently in several languages, while resumes of employees and candidates belong to a company. Case and
  extra spaces make no difference, a renamed profile frees its old name, and an account above the limit keeps the names it has.
  When the names are used up, a resume with another one is not printed either.
- **PDFs.** The user asks `api`, which counts the PDF (20 in 30 days) and puts it into a queue in the same transaction.
  Two are printed at a time by `renderer`, one of a user at a time. A print that fails is tried once more, then the use
  is given back; one whose container crashed is taken over by another. The same resume downloaded again
  is not printed or counted while its PDF is kept: a week, or less when the files of all take more than 5 GB. The wait is
  told in seconds, not as a place. A print still waiting 15 seconds after its page was closed is given back too.
- **Links to resumes.** A link shows the profile as it was last saved, so a saved edit reaches readers at once, at the
  same address. So is what the resume looks like, which is saved with the profile, unless the link has a look of its own. The address holds 128 random bits. Anyone with it may read, or only
  signed-in users. The phone and the references are left out unless the owner shows them, and what is hidden is cut before
  the page is made. The page of a version is made once and kept in memory for five minutes; when many are to be
  made, readers wait for their turn in the database and are told how long it takes. The link is read on every request, so
  a closed one stops working at once. A user has at most five links; deleting the profile closes them. An admin can stop a user from sharing: the links open for nobody, as if closed, until the admin allows it again. A new account of the
  email of a deleted one keeps the block, as it does the limits.
- **Reading a resume file.** A PDF, or the text of a Word file (DOCX), goes to a Claude model, which answers in a fixed JSON format; the result is a draft the
  user checks before saving. Three files in 30 days per user; a failed reading is
  given back, but at most three files a day reach the model. As an account costs only an email, the whole service also
  sends at most 200 files a day, which bounds the bill whatever the number of accounts.
- **Queue of files.** An upload is answered at once with the time left; three files are read at a time, so twenty
  people at once all get through and the last waits a minute or two. A worker takes a job with `FOR UPDATE SKIP LOCKED`
  and a lease: two containers of a deploy never read the same file at once, and the file of a crashed one is read again. An answer that
  comes after the lease is over is dropped. The model's failures are tried twice. The file is deleted once it is read,
  the draft after 7 days, and neither gets into the backups.
- **Many files of a company.** Its managers upload many PDF, Word and JSON Resume files, each a request of its own, and
  then decide on a list whose resume each is: of an employee, of a new one, or of nobody. Nothing becomes a profile before
  that. Accounts take turns in the queue, and a company has at most two files read at once, so its long list does not hold
  up others. The list may have 200 files and 100 MB.
- **Tailoring to a vacancy.** The text of a vacancy and a profile without its contacts go to a Claude model through the same
  kind of queue, and the answer is a list of edits. `api` drops an edit that points to a field that may not change or
  states a number or a technology the profile lacks; the user decides on the rest. Three in 30 days per user, a
  failed one is given back. Once for each vacancy the model also words what the user says about requirements the profile
  lacks, without counting it. A manager of a company may send one vacancy for up to 10 profiles at once: each counts as one
  request, all are taken or none, and users take turns in the queue. It is off without `ANTHROPIC_API_KEY`.
- **Cover letters.** The same model writes a letter from a profile and a vacancy, as one request of the same limit. Every
  sentence comes with the places of the profile it is based on, and `api` leaves out one that states a number or a
  technology these places lack. The user edits the letter, and it is kept for 30 days. The vacancy sent last is offered again, so
  nobody pastes it twice for the edits and the letter.
- **Lists.** Paged by a cursor on `(updatedAt, id)` with a matching index. Summary fields are read out of the JSONB
  document in SQL; the document and the photo stay in the database.
- **Preferences.** How the user arranges the list of profiles, the look they chose last (a new profile starts with it), the language and whether to ask before
  readers of a shared resume see a change are one row per user, so they are the same on every device. A change
  replaces one part and leaves the others; of two devices, the last change wins.
- **PDFs of shared resumes.** A reader has no counter: an unchanged resume is printed once and its PDF is kept for the
  next readers. New PDFs are limited to 20 a day for all links of an owner, so changing a profile again and again does
  not keep the printer busy. They are printed one at a time, apart from the prints of users.
- **Counts of the site.** The browser sends one word for the source of a visit (Google, LinkedIn, "other", ...), without cookies, and
  `api` adds one to a total of the day; opening the sign-up form is counted the same way. Nothing recognizes a visitor, so
  these are visits, not people. The list of sources is fixed, crawlers are left out, and an IP address may add 20 a minute.
- **Find and replace.** A preview lists every match in the chosen profiles, then those that are kept change in one transaction. If a profile was
  edited in between, nothing is changed.
- **Deleted accounts.** The data goes in the transaction that deletes the account. The id of the deleted user is kept, because their access token stays valid for up to 15 minutes and
  must not create the data again. Usage counters are kept: they are counted under the `limitsId` of the token, which
  a new account of the same email shares with the deleted one.
