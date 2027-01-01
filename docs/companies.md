# cvkeeper for companies

An outsourcing company that bids for a contract has to send the resumes of its team: fitted to the requirements, in one style and
sometimes without names. It gets them from its people in different styles. cvkeeper helps to choose who fits, tailors the
resumes, gives them one look and keeps them up to date between bids.

![The page for outsourcing companies: requirements of a client and the resumes of a team prepared for them](images/companies.jpg)

Companies join by request: the [page for companies](https://cvkeeper.maxkab.com/business) has a form, and access is given by
hand. Everything a company can do is on the [page of features](https://cvkeeper.maxkab.com/business/features).
An individual never needs any of this and sees nothing of it.

## From a folder of resumes to a bid

1. **Bring the team.** Names and work emails from a CSV file, which Excel and most HR services can save. A manager sees who is
   new, who is there already and who looks like somebody else before anything is saved.
2. **Upload.** Many PDF, Word (DOCX) and JSON Resume files at once. A Claude model reads each PDF and Word file into a draft, and a manager decides whose it is:
   of an employee, of a new one, or of nobody. Nothing becomes a profile before that.
3. **Search and compare.** By technology (the most experienced come first), its least level, job title, language or any word. A table
   shows chosen people side by side by their technologies and is downloaded as an Excel file.
4. **Tailor.** One vacancy or set of requirements against up to 10 profiles at once, and a cover letter for one of them if needed. The model suggests edits with evidence from the
   resume, and a manager accepts or rejects each. The result is saved as a copy, and find and replace changes a word in
   many copies at once.
5. **Send.** Chosen resumes are downloaded as PDFs in one file; those without names one by one. Or an offer: one link with the
   chosen people, when they are free and, if wanted, their rates. The client opens each resume or downloads all of them in one
   file. The link closes on a date.

## Resumes without names

One switch leaves out the name, photo, contacts, links, publications and references. The company's logo and contacts and
a code of the person stand there instead, and the names of clients become descriptions such as "a large retail bank". The profile itself
does not change. Names inside free text are found only as they are spelled in their own fields, so a person looks through the
pages before sending them.

The same logo and contacts can stand above the resumes with names too: a switch of the company, off at first.

## One style

The owner chooses the look of the company: a template, its colour, font and other settings. New and uploaded profiles start with
it, and one button gives it to all the others. Under every page but the first stand the company, the person and the number of
the page.

## Who does what

| Who | May |
| --- | --- |
| Owner | Everything a manager may; invite people, stop or delete their accounts, choose the managers, set the look of the company |
| Manager | See, change, print and share all profiles of the company; decide on what employees propose; make offers |
| Employee | See the profiles shared with them; if allowed, propose changes, offer new profiles and tailor to a vacancy |

- An account made by an invitation belongs to the company. A personal account is never linked to it.
- Profiles belong to the company and stay when a person leaves.
- The company decides how the resumes are used (it is their controller), and cvkeeper processes them on its behalf.

## Why it works this way

- **Personal and company data never mix.** An account belongs to one company for good, or to none. Who also wants a personal
  account signs up with another email. Nobody chooses an organization at sign-in: the account decides it.
- **A company is made by an individual,** whose account becomes the owner's and whose profiles move into it, after a warning.
  Their own plan sleeps meanwhile, and its time goes on.
- **Managing is a permission,** not another kind of account: the owner gives it to an employee and can take it back.
- **A person is warned before joining** that the company can delete the account with everything in it, and that the email should
  not be a personal one. Nothing is made before they confirm.
- **An email that is in use is refused** without a word on whose it is.
- **When a person leaves,** the owner stops the account (the profiles stay, and an invitation brings it back) or deletes it with the
  profiles of the employee.
- **A personal account is for one person,** so it holds at most 3 different names once everybody may make a company. Recruiters
  use a company too, as their resumes are of other people.
- **Tailoring by employees is off** until the owner turns it on, on a paid plan only. All employees together get at most half of
  the AI actions, so that managers are never left without. Managers see how often it was used, never a vacancy. The result is only
  a new profile offered to the company.
- **Free is one try for each employee:** more would make it worth making a company only for the model calls.

## Plans

Planned prices a month, without VAT. They are estimates and may change; nothing is sold yet.

| | Up to 25 employees | Up to 100 | Up to 300 |
| --- | --- | --- | --- |
| Price | €29 | €89 | €219 |
| Managers | 3 | 10 | 25 |
| Profiles | 150 | 600 | 1,800 |
| Resumes read in 30 days | 100 | 300 | 900 |
| Tailored resumes in 30 days | 200 | 600 | 1,500 |

A company without a plan has up to 5 employees and small limits. The source of these numbers is `COMPANY_PLANS` in
[`api`](../apps/api/src/entitlements/plans.ts) (limits) and in [`src/auth`](../apps/api/src/auth/plans/plans.ts) (prices).

## What is not there yet

- a connection to an HR system: employees come from a CSV file, by hand, with their resumes or from profiles that are there;
- download as a Word file, and filling in a form of the client: resumes are read from PDF and DOCX, and leave as PDF;
- templates of a company's own;
- stages of hiring and notes on candidates.

What comes next is in the [roadmap](roadmap/06-employees-and-company-accounts.md).

## In the code

| Part | Where |
| --- | --- |
| Companies, employees, offers, uploads, search | [`apps/api`](../apps/api/README.md), rules in [How api behaves](api.md) |
| Accounts of a company, invitations, plans, requests | [`src/auth`](../apps/api/src/auth) of `api`, rules in [How auth behaves](auth.md) |
| The workspace of a company | [`apps/workplace`](../apps/workplace/README.md), `src/features/company` |
| The page for companies and the page of an offer | [`apps/web`](../apps/web/README.md), `/business` and `/o/<code>` |

`COMPANIES_ENABLED` of `api` opens companies to nobody, to those with a plan for one (`invited`) or to everyone.
