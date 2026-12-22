# 10. Reading a resume file

One PDF can be read already (`apps/api/AGENTS.md`, Reading resume files). Left, together with item 11: many files at once, and
DOCX, for which it is still open how to turn it into something the model reads.

The decisions below hold for both.

- **External model, not local:** the server has no memory to spare for one (see constraints). Claude Haiku 5.5 reads a
  PDF directly and answers in a fixed JSON schema (structured outputs); it refuses a format for the
  whole resume as too large, so the file is sent twice, for two groups of sections. Measured on made-up resumes of 1–2
  pages: 8–16k input and 2–4k output tokens, $0.002–0.004 and 8–13 s a file.
- A `ResumeExtractor` interface keeps the provider replaceable (for example by a local OpenAI-compatible server on
  other hardware).
- **Upload limits** (defaults; per plan in item 2): a file is PDF or DOCX (checked by content, not extension), up to
  5 MB and about 10 pages (counted as 30,000 input tokens, so no PDF parser meets an unknown file); one upload holds up to 20 files and 50 MB; pending files of an account up to 200 MB. Files
  over a limit are refused at upload with a reason each. The upload endpoint gets its own body limit at the gateway;
  the global 1 MB stays.
- **A cap of the whole service** (`SERVICE_READS`, 200 files a day): new accounts get around the limits of a user, this
  one keeps the model's bill bounded. Over it the upload gets 503 with the time files are read again.
- The stored file is deleted right after parsing, whatever the result.
