# Requests to a language model

Rules for every feature that asks a model: reading a file, tailoring and cover letters (item 27) and later ones.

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
