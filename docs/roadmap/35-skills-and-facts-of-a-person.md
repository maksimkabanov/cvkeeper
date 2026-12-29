# 35. Skills and facts of a person

A person describes once what they know and have done, each technology with a level of its own. A resume shows a part of
it to one reader; this holds all of it. Companies compare their people by it, and tailoring finds in it what a resume
leaves out.

**Today** a person has one list of skills with levels and groups in `api` (`src/skills`); the page of it, choosing from it in the
editor and levels in resumes are being built (steps 1 to 3). In a resume only a whole entry has a level (`Frontend (Expert)`).
The search of people counts the years of a technology from jobs and projects, but knows no levels, and there is no table to
compare people.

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
- **Levels and facts never get into a resume, a link or an offer by themselves.** The person or a manager puts them there.
- **A resume takes the levels from the list when it is shown,** by the name of the skill, only with a setting that is off by
  default: in words or as dots. So a changed level reaches open links that show levels. A profile stores none.
- **A skill may be in several groups.** In the editor of a resume one adds single skills or a whole group; the groups of a
  resume are its own, and changing them does not change the list.

## Skills

- A skill has a name, a level (may be unset) and, if the person likes, whether they want to work with it.
- Spellings of one technology are one skill, by the same rules as the search of people (`SPELLINGS` of `api`).
- Years and the last use are not typed: they are counted from jobs and projects, as the search does.
- In a company the level is what the employee says of themselves, and a manager may confirm it. The two are
  shown apart, as people judge themselves differently. A changed level is no longer confirmed.

## Comparing people

For managers of a company: people in rows, the chosen technologies in columns. A cell shows the level, whether it is
confirmed, the years and the last use. The search of people gets "at least this level" beside "at least so many years". A
person without a level is shown as such, never as a low one.

## Facts

Short separate records, not one large text: what was done, where and when, with which technologies and with what result. They
hold what did not fit into a resume. They also come from the answers under "I have this" in
[tailoring](27-tailoring-to-a-vacancy.md), which today stay only in the resume that was saved, so the next vacancy asks again.

## In tailoring

- A requirement the profile does not show, but a fact or a skill does, becomes a suggestion to add it, instead of
  "not in your profile".
- Facts are one more source of `evidence`, so the rule stays: no edit without evidence, checked in code.
- A level tells what to stress. It is no evidence of experience, and the model must not write it into the text.
- `profileForModel` cuts names and contacts today; facts need the same care. The privacy policy and the text
  of the form name what is sent before this is switched on.

## Steps

Each is useful without the next one.

1. The page "My skills" for individuals.
2. Choosing from it in the editor of a resume.
3. Levels in resumes, PDFs and links.
4. For companies: skills of an employee, levels in the search, the table, confirmation by a manager.
5. Facts, and both in tailoring.

## Open questions

- Whether a company may describe the five levels in its own words.
- Whether an employee sees that a level was confirmed or changed by a manager, and who else in the company sees levels.
- Whether levels need a reminder to look at them again, and how often.
- What happens to the skills of an individual who makes a company: their profiles move into it.
- Whether facts are part of the paid plan, as tailoring is.
