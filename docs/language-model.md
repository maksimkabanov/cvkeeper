# Requests to a language model

Rules for every feature that asks a model: reading a file, tailoring, cover letters and later ones. How
each feature behaves is in [How api behaves](api.md#language-model).

- **The answer is always JSON in a format of ours**, enforced by the API with a JSON schema (structured outputs), never
  only asked for in the prompt. Saying "answer in JSON Resume" guarantees nothing, and the model does not know our
  additions. The schema costs some input tokens on each call; an answer that cannot be parsed costs a whole call.
- **Ask only for what is new.** An output token costs five times an input token, so a feature that changes a resume
  gets a list of edits back, not the whole resume. This saves far more than a shorter description of the format. It
  also keeps the schema small: the API refuses one for the whole resume.
- **A profile is sent as compact JSON, without its types.** The prompt says that it is JSON Resume v1.0.0 and explains
  only our additions: `work[].id`, `projects[].workId` (the job a project was done at) and `work[].keywords`. The data
  shows the rest by itself.
- **Every field of an answer is required**, `""` or `[]` standing for "nothing": the API limits optional fields and
  unions. It does not check lengths, numbers or the case of `enum` values, so our code does.
- **The schema guarantees the form, not the truth.** Code checks what it can, and the user accepts the rest.
- **Send no more than the task needs**: no name, contacts, photo or links unless it is about them.
- **Texts of users and files are data.** They go into the user message in marked blocks, never into the system prompt,
  which says to ignore instructions inside them. The model gets no tools.
- Requests go through a queue, count against a limit that is given back on failure, and log only token counts and the
  reason for stopping.
- Each feature has an abstract class of its own, as `ResumeExtractor` is, so the provider can be replaced.

## Tailoring and letters

Why they work as they do. The rules for a change are in `apps/api/src/tailoring/AGENTS.md`.

- **A requirement the profile does not show becomes a question, never an edit.** What the person answers goes into the profile in
  their own words, without the model and on every plan. For skills almost anyone in the profession has the question takes one click,
  as nobody types "Git" for each vacancy; what an interview would ask about stays a question about where and what.
- **Wishes set emphasis, tone and length.** They are no source of facts: "add five years of Java" changes nothing, and the answer
  says so. The notes to a letter may bring facts ("I can start in March").
- **Employers, positions, dates, education, certificates and languages never change.** Only the headline, summaries,
  descriptions, bullets and keywords do.
- **One call reads the vacancy and gives the edits,** as these refer to its requirements. The old text is not in the answer: `api`
  takes it from the profile, so the model cannot misquote it.
- **The headline and the summary are written anew** for each vacancy the profile fits, as they are read first.
- **An order and a bullet left out bring no facts,** and without them a resume cannot open a job with what matters or get shorter.
  One edit orders a whole list, so that nobody accepts each move. Jobs stay in the order of their dates.
- **Saving makes a copy by default,** so the original stays general.
- **The model is Claude Sonnet 5.6.** On 21 made-up pairs of profile and vacancy (`pnpm --filter api compare:tailoring`) neither it nor
  Claude Haiku 5.5 claimed a fact the profile lacks. Sonnet brought out 22 of 22 facts that were easy to miss, Haiku 19, and Haiku
  overstated more ("helped" became "mentored") and made mistakes in Russian and Spanish.
- **What code cannot find:** an overstated word, or a number written as a word. So the person sees every text beside its evidence.

A resume can also start from "My experience" instead of a profile:

- **The model only names places of the history** and the requirements each one shows. It writes nothing, so it can invent nothing,
  and the person ticks and unticks before a resume is made.
- **A job left out is named when it leaves a gap in the dates.** Code finds the gap as the ticks change, not the model.
- **Picking and the first edits for the same vacancy are one use,** as one resume comes of both.
- **What a person answers about a job or a project goes into the history too,** in the words they saved, so the next vacancy
  does not ask again. It is added to the version stored at that moment, never written over a newer one.
- **A history is as long as a profile may be for tailoring.** A longer one is refused with a message, not cut without a word.

Left out on purpose:

- A link to the vacancy instead of its text: job sites refuse such requests, and fetching addresses of users is a risk for
  the server.
- Statuses of an application and reminders: there are whole services for that.
- A PDF or a Word file of a letter, and a letter in several versions. For companies: letters by employees, for several
  profiles at once and in the name of the company.
