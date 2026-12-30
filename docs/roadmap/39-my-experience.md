# 39. My experience

One place where a person keeps all they have done, far more than fits into a resume. Resumes are picked from it, by hand or
for a vacancy. A chat with an AI does not keep this history ready for the next vacancy.

## Decided

Agreed on 2026-12-29. Each step below still needs a plan of its own before it is built.

- **It is edited as a profile, but it is no resume:** it has no template, PDF or links, and only the form, no page.
- **It is a table of its own in `api`** (`src/experience`), not a marked profile: every list, limit, link, print and search of
  profiles would have to leave it out, and one forgotten filter would show it to others. So it does not count against the
  limit of profiles.
- **It has no name, contacts, photo or summary of the person,** and no skills: these are in their own list, which reads the
  technologies of the history too.
- **Its entries have the limits of a profile** (50 in a section, 30 bullets), so whatever it holds fits into a resume.
- **It does not start empty.** It begins as a copy of a profile the person chooses; what is missing is added from the others.
- **The same job in several profiles is known by its company and dates.** Whole entries the history lacks are ticked for the
  person; bullets missing in a job it has are shown but not ticked, as most of them say the same in other words or in another language.
- **Resumes take copies.** "From my experience" in the editor of a resume adds entries, as "From my skills" does with skills.
  A later change of the history does not change a resume that was already sent.
- **It is kept apart from the skills** ([item 35](35-skills-of-a-person.md)): a skill has a level, experience has a
  place, dates and a result. In the menu both are one item, "My experience", with the tabs "Experience" and "Skills".
- **It replaces the "facts"** once planned in item 35, so there is no third place for the same things.
- **Personal accounts first,** without companies.

## For a vacancy

[Tailoring](27-tailoring-to-a-vacancy.md) only changes texts and leaves nothing out, so a whole history would become a resume of
many pages. A step goes before it: the model proposes what to take, the person checks it, and a new profile is made of it.

- Every edit still needs evidence, checked in code. The evidence may be anywhere in the history.
- What the person writes under "I have this" goes into the history too, so the next vacancy does not ask again.
- `profileForModel` cuts names and contacts; the history needs the same care. The privacy policy and the text of the form
  name what is sent before this is switched on.

## Telling it freely

A large field for free text, as `summary` holds 5,000 characters and is printed. The model splits the text into entries, and
nothing is added before the person confirms it.

## Steps

Each is useful without the next one.

1. The history, its place in the menu, and "From my experience" in the editor. The history and its place in the
   menu are ready; next are adding from the other profiles and the button in the editor.
2. Picking a resume for a vacancy.
3. Telling it freely.

## Open questions

- What happens to a history longer than tailoring sends to the model (`INPUT_TOKENS_MAX`).
- Whether the free text is kept after it was split.
- Which of the requests to the model use the limit of AI actions.
