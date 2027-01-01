# 39. My experience

One place where a person keeps all they have done, far more than fits into a resume. The history itself and "From my
experience" in the editor are built ([How api behaves](../api.md#access-and-saving)). Both steps below need a plan of their own.

## 1. Picking a resume for a vacancy

[Tailoring](../language-model.md#tailoring-and-letters) starts from a resume, and a whole history would become one of many pages. A step goes
before it: the model proposes what to take, the person checks it, and a new profile is made of it.

- Every edit still needs evidence, checked in code. The evidence may be anywhere in the history.
- What the person writes under "I have this" goes into the history too, so the next vacancy does not ask again.
- `profileForModel` cuts names and contacts; the history needs the same care. The privacy policy and the text of the form
  name what is sent before this is switched on.

## 2. Telling it freely

A large field for free text, as `summary` holds 5,000 characters and is printed. The model splits the text into entries, and
nothing is added before the person confirms it.

## Open questions

- What happens to a history longer than tailoring sends to the model (`INPUT_TOKENS_MAX`).
- Whether the free text is kept after it was split.
- Which of the requests to the model use the limit of AI actions.
- Whether companies get a history for their employees: today it is for personal accounts only.
