# 27. Tailoring to a vacancy

A person pastes the text of a vacancy and gets a list of edits to their profile, each accepted or rejected on its own.
It is more useful than a general "improve the text" button, and every edit can be checked against the profile, so the
model is easier to keep from inventing experience.

## What the user sees

"Tailor to a vacancy" in the profile editor and in the menu of a profile in the list opens a page of its own,
`/profiles/:id/tailor`, with three steps.

```
1. Vacancy                           2. Waiting          3. Edits
+----------------------------------+                     +---------------------------------------+
| Vacancy text *                   |   progress of       | Backend developer, Acme               |
| [ paste the whole text        ]  |   the job; the      | Requirements: 6 shown, 2 hidden,      |
|                                  |   page can be       |               1 not in the profile    |
| Your wishes (optional)           |   left              |---------------------------------------|
| [ "stress team leadership,    ]  |                     | Work > Globex > bullet 2              |
| [  keep it to one page"       ]  |                     |  - Worked on services in Go           |
|                                  |                     |  + Built Go services with a gRPC API  |
| What is sent, and where          |                     |  Why: asks for gRPC; it is in project |
| [ Suggest edits ]   2 left       |                     |  "Billing"                            |
+----------------------------------+                     |  [ Accept ] [ Edit ] [ Reject ]       |
                                                         |---------------------------------------|
                                                         | Not in your profile: Kafka            |
                                                         |  [ I have this ]                      |
                                                         |---------------------------------------|
                                                         | [ Save as a copy ] [ Change this one ]|
                                                         +---------------------------------------+
```

- **The vacancy is one text field**, not a form: people copy the whole page, and the model finds the parts. No
  link to the page either: job sites refuse such requests, and fetching addresses of users is a risk for the server.
- **Wishes are a second, optional field.** They set emphasis, tone and length. They are no source of facts:
  "add five years of Java" changes nothing, and the answer says so in `notes`.
- Edits are grouped by section, with the changed words highlighted. Nothing is accepted beforehand. "Edit" opens the
  new text for changes by hand. On a phone the cards go one under another.
- **A requirement the profile does not show becomes a question, never an edit.** Under "I have this" the user says where and
  what, and their own words go into the profile with the accepted edits. This asks no model and uses no limit, so it is for
  everyone, on Free too. "Word it with AI" offers a text of the model beside each answer, once for each vacancy.
- **Saving makes a copy by default**, with the vacancy in `project`, so the original stays general (item 19 is
  postponed). The copy counts against the limit of profiles; at the limit only "Change this one" is offered.
- After saving the editor opens, with printing one click away.

## Request

```
POST /api/tailorings
{ profileId, updatedAt,           -- 409 if the saved profile is newer
  vacancy,                        -- up to 20,000 characters
  wishes,                         -- up to 1,000 characters, may be ""
  language }                      -- of the interface, for `reason` and `notes`
```

It answers with the status, as `GET /api/tailorings?profileId=` does: the limit, what is left of it and the last job of
the profile. `GET /api/tailorings/:id` gives the edits, `DELETE` forgets them.

A manager of a company may send one vacancy for up to 10 profiles: `POST /api/company/tailorings` with `profileIds` instead of
`profileId` and `updatedAt`. Each profile uses one AI action, on the free plan too, and all are taken or none. `GET` lists the
last requests with how each goes; the edits of each are decided on its own page.
The menu of the list of profiles starts the choice of them, also by groups, and then `/profiles/tailor`, where the form says how many are chosen and how many uses are left.

`api` reads the profile itself and sends the model three marked blocks: the profile (compact JSON Resume without name,
contacts, photo, links and references), the vacancy and the wishes.

## Answer of the model

One call gives both the vacancy as JSON and the edits: the vacancy is read once, and the edits refer to its requirements.

```
{ isVacancy,                      -- false: nothing else is filled in, the use is given back
  vacancy: { title, company, language,
             technologies: [name],   -- only for the checks of api
             requirements: [{ id, text, kind: MUST | NICE,
                              status: SHOWN | HIDDEN | MISSING,
                              evidence: [path] }] },
  edits: [{ kind: REPLACE | ADD_KEYWORD,
            path,                 -- "/work/0/highlights/2", a JSON Pointer into the profile that was sent
            text,                 -- the new text, or the keyword
            requirementIds, evidence: [path],
            reason }],            -- one short sentence
  notes: [text] }                 -- wishes that could not be followed, and why
```

- `HIDDEN`: the profile has it, but not where a reader would notice. This is what edits are for.
- The old text is not in the answer: `api` takes it from the profile by `path`. This saves output, and the model cannot
  misquote it.
- The vacancy and the edits are written in their own languages: edits in the language of the profile even when the
  vacancy is in another one; `reason` and `notes` in the language of the interface.
- About 15 edits at most, the most useful first.
- The headline and the summary are written anew for each vacancy the profile fits, without what the employer did not ask about: they are
  read first. When the profile proves little of what is asked, both stay.

## Keeping the model from inventing

The prompt forbids new facts, but the guarantees are in code. `api` drops an edit that:

- points to nothing, or to a field outside the list of fields that may change: `basics.label`, `basics.summary`,
  `summary`, `description` and `highlights` of jobs and projects, and `keywords` of jobs, projects and skills. Employers,
  positions, dates, education, certificates and languages never change;
- has no `evidence`, or evidence that points to nothing;
- serves only requirements the profile does not show;
- adds a keyword found nowhere in the profile (synonyms aside);
- breaks the length limits of `JsonResumeDto`.

An edit with a number, or with a technology from the vacancy, that its evidence lacks is dropped too. In the headline and
the summary, which are about all jobs at once, `api` looks for a technology the model gave no evidence of in the jobs, projects,
skills and certificates, and adds the place to the evidence. Other invented
claims ("led", "designed") cannot be found by code: the card shows the evidence beside the new text, and the user decides.

## How it is built

- A `TAILOR` job in the queue of item 4. Its texts (`Job.input`) are deleted when the job ends. The edits are kept for
  7 days, or until the next ones for the same profile. One running request per user, as for parsing.
- The edits are applied in the workplace to the version they were made for (`updatedAt`). If the profile changed
  meanwhile, edits whose old text is still there remain and the others are marked as outdated.
- The vacancy is a record of its own (`/api/vacancies`), made when its edits or a letter are ready and kept until the user deletes it,
  so that a letter or edits of another profile need no second paste. It names the profiles the edits were saved into. The page
  "Vacancies" (`/vacancies`) lists them and starts edits or a letter from one. Decided on
  2026-12-29: no statuses of an application and no reminders until people ask, as there are whole services for that.
- **Limits:** a metric of its own, AI actions, 3 in 30 days on Free as a first draft, plus a daily cap on attempts.
- **Model:** Claude Sonnet 5.6. On 21 made-up pairs of profile and vacancy (`pnpm --filter api compare:tailoring`) neither it nor
  Claude Haiku 5.5 claimed a fact the profile lacks. Sonnet brought out 22 of 22 facts that were easy to miss, Haiku 19, and
  Haiku overstated more ("helped" became "mentored") and made mistakes in Russian and Spanish. Both take about 9 seconds, 15 at most.
- **The privacy policy** names this use of the model, what is sent and how long it is kept. The page also says before
  sending what goes to the model.

- **What the profile lacks** may be worded by the model too (`POST /api/tailorings/:id/wording`): one request for all answers, once
  for each tailoring, on every plan and without using an AI action. The model gets only the requirements, the answers and the
  jobs or projects they are about. `api` drops a text with a number or a name that neither the answer nor the entry has.
  The tests cannot tell an overstated text or a number written as a word: the person sees each before accepting it.

## Cover letter

"Cover letter" in the menu of a profile and beside the edits opens `/profiles/:id/letter`. The form has the vacancy sent last and an
optional field for what to mention.

- One letter is one AI action, given back when it fails (`/api/letters`). A profile may have several letters, each kept for 30 days,
  longer than edits, as employers take weeks to answer. The person edits, copies and deletes them there.
- The letter is in the language of the vacancy, 120 to 220 words, and says nothing of what the profile lacks.
- The answer comes in sentences, those about the person with `evidence`. `api` drops one with a number or a technology its
  evidence lacks. Unlike the wishes of tailoring, the notes may bring facts ("I can start in March"). Technologies that
  only the vacancy has are named under the letter for the person to check.
- The name is not sent: `api` signs the letter.
- Managers of a company have it for the profiles they edit, as it costs nothing to offer. Left out for companies: letters
  by employees, for several profiles at once and in the name of the company.
- Left out for everybody: a PDF or a Word file of the letter, and letters in several versions.

## Employees of a company

Decided on 2026-12-26. The company pays, so it decides:

- It is off until the owner switches it on, and only on a paid plan. After the end of the plan it sleeps, and the setting stays.
- The owner says how many times in 30 days each employee may use it. All employees together get at most half of the AI actions
  of the company, so that managers are never left without.
- Managers see how many each employee has used, and never the text of a vacancy. The employee is told both.
- The result is saved only as a new profile offered to the company (item 6): a profile of the company does not change.
  Its project stays empty there, as it would name the vacancy.

## Steps

`api` (`apps/api/src/tailoring`), the pages of the edits and of the letter (`apps/workplace/src/features/tailoring`) and the
privacy policy are done. Both are off unless `api` has a key of the model: the page asks `api`. The texts of
the site (`home`, `tailoring`, `about` and the features) name them as something one can use.

1. The limit of AI actions opens the plans, as the limit of files does: `PlanRequestSource` needs a value of its own for it.
2. Order and leaving out, agreed on 2026-12-31: edits that move a bullet up, hide a bullet and order the skills. They bring no
   new facts, so they are safe, and without them a resume cannot get shorter or open a job with what matters.
3. Skills anyone in the profession has, such as Git or HTML, agreed on 2026-12-31: one click adds a missing one to the skills, without
   choosing a place and typing.
