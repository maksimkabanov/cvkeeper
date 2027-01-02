# Reading resume files

Rules of `src/resume-import` and `src/resume-uploads`.

## Reading resume files

- Owners take turns (`ParseQueue.claim`): a person has one file, a company many (`Job.organizationId`), and whoever was served
  longest ago is next, with at most `OWNER_READS` files at once. Files of a company are not the import of who sent them:
  every query of the latter says `organizationId: null`. They stay when the sender's account is deleted.
- The file is deleted when the job ends. The privacy policy promises it and the 7 days of a draft (`RESULT_KEPT_MS`).
- `src/resume-import` logs nothing of a file, its name or its text. Only `ResumeExtractor` knows the model's provider.
- `EXTRACTION_PARTS` have only fields of `JsonResumeDto`, all required (the API limits optional ones). After changing
  them, read a file with the real API: it refuses a format that is too large, and no test shows it. The model's
  values are not validated here: the client repairs them as it does for an imported document, and saving validates.
- The model takes no DOCX, so `docx/docx-text.ts` takes the text out. The file is a stranger's: what is unpacked, the
  entries, the nesting and the length of the text are bounded, nothing in it is opened or loaded, and errors are not
  passed on, as they may quote it.
- `RESUME_FILE_MAX_BYTES` has its counterparts in both gateway configs. `READ_TIMEOUT_MS` must stay below `LEASE_SECONDS`
  and `stop_grace_period` of `deploy/docker-compose.yml`.

## Many files of a company

- A profile is made only by `UploadsService.confirm`, in one transaction with taking the job away and adding the employee, so a
  refusal changes nothing and two managers cannot use one file twice.
