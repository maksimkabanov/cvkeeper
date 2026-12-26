# web

The public site: home, templates, about, FAQ, legal pages and the page of a shared resume in English, Spanish, French,
Portuguese and Russian. Next.js.

## Highlights

- **Static.** Every page of the site is built ahead for every language, and the language is part of the
  address. Texts are read on the server, so the dictionaries stay out of the browser bundle.
- **Found by search engines.** `sitemap.xml`, `robots.txt`, `hreflang` links and sharing pictures come from one list of
  pages.
- **The product shown, not told.** The first screen has one resume that changes with the job the visitor picks.
- **For companies.** `/business` tells what a company gets and takes requests for a plan
  ([cvkeeper for companies](../../docs/companies.md)).
- **Real pictures.** The resumes on the site are printed by the product's own templates, not drawn by a designer.
  `pnpm --filter web capture:templates` makes them again after a template changes.
- **Shared resumes.** `/r/<code>` shows a resume to its readers, in a sandboxed iframe, and lets them download the PDF. Its
  data comes from [`api`](../api/README.md) in the browser; the server of the site asks only for the short texts of the
  link preview, where messengers show who the resume is about.
- **Offers.** `/o/<code>` is the page a company sends to a client: several resumes, opened one by one or downloaded in one
  file.
- **No accounts here.** "Create a resume" leads to the sign-up form of [`workplace`](../workplace/README.md).

## Run

```bash
pnpm --filter web dev
```

It listens on port 3000. Conventions are in [`AGENTS.md`](AGENTS.md).
