# renderer

Turns resume data and a template into an HTML document laid out on A4 pages, and prints it to PDF. NestJS, Handlebars,
headless Chromium. It has no database: every request brings its data.

## From data to PDF

```mermaid
flowchart LR
    data[Resume data] --> vm[View model: dates, links, labels]
    vm --> hbs[Handlebars template]
    hbs --> doc[HTML with the paginator inlined]
    doc --> preview[Preview in a sandboxed iframe]
    doc --> chromium[Headless Chromium] --> pdf[PDF]
```

The preview and the PDF are the same document, so they have the same pages.

## Behaviour worth knowing

- **Signed-in users only.** The preview, the PDF, the template list and the sample need an access token, verified with
  the public key the same way as in `api`; only the font files are public, as the sandboxed preview loads them without
  cookies. A Chromium on the server is not a free printer for anyone on the internet.
- **Lenient input.** A preview is drawn while the user types, so a wrong value is left out of the page instead of failing
  the request. Strict validation is the job of `api`.
- **No network while printing.** Every request of the printed page is answered inside the process: the document, the font
  files, nothing else. Resume data cannot make the server fetch a URL.
- **Fair turns.** Two prints run at once and 16 wait. One user has one running print, at most 3 waiting and 30 PDFs an
  hour. Above their own limit they get a 429 with `Retry-After`; when the service is full, a 503. The limit of a plan is
  counted by `api`, which asks for the PDFs.
- **Recovery.** One browser is shared. It starts with the first print and again after a crash. A print is stopped after 20
  seconds.
- **Readable by parsers.** Applicant tracking systems read the text of the PDF, so links are printed in full and tags are
  separated by real commas.

## Why it is built this way

| Choice | Reason | Price |
| --- | --- | --- |
| Chromium instead of a PDF library | Templates are ordinary HTML and CSS, the same as the preview | Memory, hence the limits |
| `playwright-core` | Maintained, pinned to a browser version | A larger image |
| Templates as folders, no table | Reviewed and deployed with the code | Users cannot add their own yet |
| Limits in memory | The service stays stateless | They hold for one instance and reset on restart |

## Run and test

```bash
pnpm --filter renderer exec playwright-core install chromium-headless-shell
pnpm --filter renderer dev
pnpm --filter renderer test
```

It listens on port 3004. The tests print real PDFs. How to add a template is in [`AGENTS.md`](AGENTS.md).
