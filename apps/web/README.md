# web

The public site in English, Spanish and Russian: what the product does for people and for companies, legal pages, and the
pages of shared resumes and offers. Next.js.

## Highlights

- **Static.** Every page of the site is built ahead for every language, and the language is part of the
  address. Texts are read on the server, so the dictionaries stay out of the browser bundle.
- **Found by search engines.** `sitemap.xml`, `robots.txt`, `hreflang` links and sharing pictures come from one list of
  pages.
- **One idea first.** The first screen says what the product is for and leads a job seeker, or somebody who needs just a resume, to
  their own part. One part is a resume that changes with the job the visitor picks.
- **Features with a search.** `/faq` lists everything the product can do, and finds a feature by the words people use for it.
- **For outsourcing companies.** `/business` tells how resumes of a team are prepared for a contract bid and takes requests for a plan
  ([cvkeeper for companies](../../docs/companies.md)).
- **Real pictures.** The resumes on the site are printed by the product's own templates, not drawn by a designer.
  `pnpm --filter web capture:templates` makes them again after a template changes.
- **Shared resumes.** `/r/<code>`, or `/r/<handle>/<name>` when its owner gave it a name, shows a resume to its readers, in a
  sandboxed iframe, and lets them download the PDF. Its
  data comes from [`api`](../api/README.md) in the browser; the server of the site asks only for the short texts of the
  link preview, where messengers show who the resume is about.
- **Offers.** `/o/<code>` is the page a company sends to a client: several resumes, opened one by one or downloaded in one
  file.
- **No accounts here.** "My account" leads to the sign-in form of [`workplace`](../workplace/README.md).

## Run

```bash
pnpm --filter web dev
```

It listens on port 3000. Conventions are in [`AGENTS.md`](AGENTS.md).
