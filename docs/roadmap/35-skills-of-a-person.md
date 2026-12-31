# 35. Skills of a person

A person describes once what they know, each technology with a level of its own. A resume shows a part of it to one reader;
this holds all of it. Companies compare their people by it, and tailoring finds in it what a resume leaves out. What a person
has done is [item 39](39-my-experience.md).

**Today** a person has one list of skills with levels and groups in `api` (`src/skills`) and keeps it on the page "My skills".
The editor puts single skills or whole groups of it into a resume, which shows their levels if the person wants it.
In a company an employee proposes levels, a manager approves or sets them, and the search of people asks for the least level of
each technology. A table compares chosen people by chosen technologies and is downloaded as an Excel file.

## Decided

Agreed on 2026-12-26, how resumes show levels on 2026-12-29.

- **It is kept apart from the resumes,** in tables of its own, not as new fields of `ProfileData.content`:
  - a person has several profiles, and the same skill would get a different level in each;
  - `keywords` of JSON Resume are plain texts, and we add no fields to the format;
  - a level inside a resume could reach a client by mistake.
- **It is for everyone,** not only for companies. It belongs to the user, in a company to the `Employee`, who may have no account.
  Personal and company data stay apart, as in [item 6](06-employees-and-company-accounts.md).
- **A level is for one technology,** from 1 to 5, shown in words: basics, elementary, confident, advanced, expert. It may stay unset.
- **All profiles of an individual fill their list,** also when these are of several people: one name is written differently in each
  language, so choosing by it would lose skills. What is not theirs they take off once.
- **Nothing starts empty.** The list is filled with the technologies the person's profiles name, and only the levels are left
  to set. Few people would fill in a long form.
- **Levels never get into a resume, a link or an offer by themselves.** The person or a manager puts them there.
- **A resume takes the levels from the list when it is shown,** by the name of the skill, only with a setting that is off by
  default: in words or as dots. So a changed level reaches open links that show levels. A profile stores none.
- **A skill may be in several groups.** In the editor of a resume one adds single skills or a whole group; the groups of a
  resume are its own, and changing them does not change the list.

## Skills

- A skill has a name, a level (may be unset) and, if the person likes, whether they want to work with it.
- Spellings of one technology are one skill, by the same rules as the search of people (`SPELLINGS` of `api`).
- Years and the last use are not typed: they are counted from jobs and projects, as the search does.
- In a company an employee with an account proposes a level and a manager approves or changes it from the profile; a manager also sets
  levels at once, as many employees have no account (decided on 2026-12-31). The search knows only approved levels. The employee sees
  both, the proposed one and the approved one.

## Comparing people

For managers of a company: people in rows, the chosen technologies in columns. A cell shows the level, whether it is
confirmed, the years and the last use. Its Excel file has the same table and a second one with a line for each person and
technology, to filter. The search of people gets "at least this level". It has no "at least so many years"
(taken out on 2026-12-30): that dropped, unseen, whoever names a technology only in the list of skills. A person without a level is shown as such, never as a low one.

In the search each technology may ask for a level of its own. Those whose level is not set are a second list below those who
fit, where a manager may set it at once; those with a lower level are left out. A profile without an employee has no level.

## Facts

Replaced on 2026-12-29 by [My experience](39-my-experience.md): one full profile of a person instead of separate short records.

## In tailoring

- A requirement the profile does not show, but a skill does, becomes a suggestion to add it, instead of "not in your profile".
- A level tells what to stress. It is no evidence of experience, and the model must not write it into the text.

## Steps

1. Skills in tailoring.

## Open questions

- Whether a company may describe the five levels in its own words.
- Whether levels need a reminder to look at them again, and how often.
- What happens to the skills of an individual who makes a company: their profiles move into it.
