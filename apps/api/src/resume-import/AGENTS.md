# Reading resume files

Rules of `src/resume-import` and `src/resume-uploads`. The rest of `api` is in `apps/api/AGENTS.md`.

## Reading resume files

- A file goes through the queue: `ParseQueue` holds the state, `ParseWorker` reads (see Queues).
- Owners take turns (`ParseQueue.claim`): a person has one file, a company many (`Job.organizationId`), and whoever was served
  longest ago is next, with at most `OWNER_READS` files at once. Files of a company are not the import of who sent them:
  every query of the latter says `organizationId: null`. They stay when the sender's account is deleted.
- A busy model (`ModelBusyError`: 429, 5xx, no connection) costs a file no attempt: `ParseQueue.postpone` puts it back for
  as long as the API asks. The client of the model does not retry by itself, as that would use up `READ_TIMEOUT_MS`.
- The file is deleted when the job ends. The privacy policy promises it and the 7 days of a draft (`RESULT_KEPT_MS`).
- `src/resume-import` logs nothing of a file, its name or its text. Only `ResumeExtractor` knows the model's provider.
- Without `ANTHROPIC_API_KEY` the feature is off; the server gets the key only once the privacy policy names Anthropic.
- `EXTRACTION_PARTS` have only fields of `JsonResumeDto`, all required (the API limits optional ones). After changing
  them, read a file with the real API: it refuses a format that is too large, and no test shows it. The model's
  values are not validated here: the client repairs them as it does for an imported document, and saving validates.
- The model takes no DOCX, so `docx/docx-text.ts` takes the text out. The file is a stranger's: what is unpacked, the
  entries, the nesting and the length of the text are bounded, nothing in it is opened or loaded, and errors are not
  passed on, as they may quote it.
- A file is known by its content (`kindOf`), never by its name.
- `RESUME_FILE_MAX_BYTES` has its counterparts in both gateway configs. `READ_TIMEOUT_MS` must stay below `LEASE_SECONDS`
  and `stop_grace_period` of `deploy/docker-compose.yml`.

## Many files of a company

- `src/resume-uploads`: each file is a request and a `PARSE` job of its own with the `organizationId`; there is no
  record of a batch. JSON costs nothing.
- A profile is made only by `UploadsService.confirm`, in one transaction with taking the job away and adding the employee, so a
  refusal changes nothing and two managers cannot use one file twice.
- Nothing deletes these files for room, so they are limited: by number and size for a company, by size for all of them.
  `COMPANY_SERVICE_READS` leaves a part of the readings of a day to people.
