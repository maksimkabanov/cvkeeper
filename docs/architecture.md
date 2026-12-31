# Architecture

How the parts of cvkeeper work together, which decisions were made and what each of them costs. The short version is in the
[main README](../README.md).

```mermaid
flowchart LR
    browser([Browser]) --> gateway[gateway: Nginx]
    gateway --> web[web: Next.js, public site]
    gateway --> workplace[workplace: Vite + React, signed-in app]
    gateway -->|/api| api[api: NestJS, accounts included]
    gateway -->|/api/render| renderer[renderer: NestJS + Chromium]
    api --> apidb[(Postgres cvkeeper_api, with the job queue)]
    api -->|resume files, vacancies and letters from the queue| claude[Claude API]
    api -->|PDFs and shared pages| renderer
```

## How the services talk

**`renderer` checks access tokens by itself.** `api` signs them with its private key; `renderer` holds only the public key
and checks a token in memory, so it can verify one but never issue one, and asks `api` nothing.

**`api` asks `renderer` for the PDFs and the pages of shared resumes.** A PDF is counted against the user's limit and
waits in a queue in the database of `api`, as `renderer` has none. A worker of `api` sends the print to `renderer` with
a secret only the two know, as the user's own access token may run out while the print waits.

**Accounts are a module of `api`, `src/auth`.** It was a service of its own until December 2026 (see the decision
below). What concerns both parts, such as deleting an account or letting an employee in, is one transaction. The rest of
`api` imports only what the module exports for it, so that the password hashes and the keys stay in one place.

**An access token cannot be taken back** and stays valid for up to 15 minutes after its account is deleted, in another
browser too. It cannot store anything: `api` checks the mark of the deletion in the same transaction that would write, and
answers 401. A request that starts at the same moment as the deletion waits for it, so it is either deleted with the rest or
refused.

## Decisions and their price

**Two backend services, after three.** `renderer` is alone because it runs Chromium on user input: it has no database, holds
only the public key that verifies tokens, has no network while printing, and a crash there leaves editing untouched.

Accounts were a service too, `auth`, with a database of its own. It began as an exercise in services that verify tokens
independently, and it did keep the signing key away from the rest. But almost every feature about people, plans or
companies needed both databases. What one transaction does was done by orders repeated until confirmed, copies of plans
kept in step by versions, and a table that made changes of one company wait for each other. Neither part was ever
scaled, deployed or worked on without the other. So `auth` became a module of `api` with the same database. The price is
that a hole in `api` now reaches the password hashes and the signing key, and that a crash of `api` stops sign-in too. A
service of its own would be right again with a team of its own, or with other products that sign in with the same
accounts.

**A table instead of a message broker.** Work that must not get lost is a row written in the transaction that asks for
it, and repeating it is harmless. The whole stack runs on one machine with 8 GB of memory, where RabbitMQ or Redis would
be one more thing to run, back up and monitor for very little traffic. A broker becomes worth it when several consumers
need the same events.

**Work for the model is a job in a Postgres queue.** A PDF, or the text of a Word file (DOCX), goes to a Claude model,
which answers in a fixed JSON format; the result is a draft profile the user checks before saving. A reading takes tens
of seconds and costs money, so an upload is answered at once with the time left, and workers take jobs with `FOR UPDATE
SKIP LOCKED` and a lease: three files are read at a time, two containers of a rolling deploy never read the same file,
and a file of a crashed worker is read again. The job, the file and the counter of the user's limit share one
transaction. A failed reading is given back, and the whole service has a cap of 200 files a day, as accounts are cheap.
The file is deleted once it is read and never gets into the backups. Edits for a vacancy and cover letters go the same
way. The price is a worker that polls every 2 seconds, and a text that leaves the server for the model.

**The model proposes, code and the person decide.** A prompt that forbids inventing guarantees nothing. So the model
must name the places of the resume each edit or sentence is based on, and code drops one with a number or a technology
that these places lack. An overstated word ("helped" became "led") cannot be found by code, so the person sees every
edit beside its evidence. The price is that a good suggestion is sometimes dropped.

**Printing goes through the same queue.** A burst of prints or a restart loses none of them: they wait in the table,
two are printed at a time, and a user has one running print and up to five in all, so many prints of one person do not
hold up the others. A print nobody waits for any more, as the page was closed, leaves the queue and is given back.
A failed print is tried once more, then given back. The price is that a copy of the resume and the PDF lie in the
database for a while, the PDF for a week at most.

**The same resume is printed once.** A print is known by a hash of all its PDF is made of, so a user who downloads an
unchanged resume again gets the PDF that is there, and it is not counted, even when the limit is used up. The price is
that the PDFs are kept longer.

**Files of jobs have a limit of space, not only of age.** They lie in Postgres, which must never stop because a cache
has filled its disk. Before a file is stored, finished PDFs make room for it, those of users before those of readers and
the longest unused first, until all files take at most 5 GB, those of one user 100 MB and those of a company 300 MB. A
PDF can be printed again; an upload or work that is not over is never deleted, and nobody is refused. The price is that
a PDF may be gone earlier than its time.

**The browser decides page breaks, and the PDF reuses them.** CSS printing breaks pages in places the preview cannot
show. Here one script lays the resume out on A4 pages; the preview runs it in an iframe and the PDF is the same document
printed by headless Chromium. The price is a browser on the server, so printing is limited: two at a time, and each user
has a limit (20 PDFs in 30 days on Free). Readers of a shared resume may print without an account, but only that resume
(see the next point).

**A shared resume is a page drawn from the profile, not a copy.** Readers see what was saved last at the same address, and
closing the link takes it away at once, as `api` reads the link on every request. What the owner hides is cut out before
the page is made. A link can spread, so work is done once for all readers: the page of a version is kept in memory for five
minutes, and its PDF in the database for up to a week. Readers beyond that wait for their turn and are told how long. The
price is that an edit reaches everyone who has the link, hence a question before saving, and that an owner who keeps
changing a resume runs into 20 new PDFs a day for its readers.

**The preview of a link shows whose resume it is.** A link in a chat is opened more often when it says who it is about, so
messengers get a title, a text and a picture drawn by `renderer`. They keep what they got and pass it on, so only a link
open to anyone has such a preview, and contacts are never in it. The price is that the page of a link is no longer built
ahead: the server of `web` asks `api` for the texts on every request.

**Resumes are one JSONB document.** A profile is always read and saved whole, and JSON Resume is an existing standard,
so a table per section would add joins and no benefit. The API validates every field against the schema, and lists read
only their summary fields in SQL, so large documents and photos stay in the database. The price came with the search of
people in a company: it reads a copy of the documents without their photos, which a trigger of Postgres keeps up to date.

**Photos are kept apart from the documents.** A document names its photo by address, so a save does not send it again, copies of
a profile share one, and a browser asks for it once. They stay in Postgres: small pictures do not justify another store with
backups and access rules of its own. The price is that `renderer`, which has no access to `api`, must be given the photo
with the document, and that photos no document names have to be found and deleted.

**Saves never overwrite silently.** A save names the version it started from. The check and the write are a single
statement; a stale version gets a 409 and the editor lets the user choose. This is simpler than merging documents, which
nobody has needed so far.

**Visits are counted by ourselves, as totals of a day.** A tool of another company would see every visitor and need a
place in the privacy policy. A counter needs neither a cookie nor a consent banner: the browser says where the visit
came from in one word of a fixed list. The price is that nobody knows how many people the visits are, nor which visit
became an account.

**Next.js for the site, Vite for the app.** The public pages need static HTML, metadata and languages in the address.
The editor is a client-side app behind a login, where server rendering would only add a server to run. They deploy
separately and share components and translations through packages.

**One source of truth for limits.** Field lengths, formats and list sizes are declared once, on the DTOs of `api`. They
travel through OpenAPI into the generated client and into the validation of the form.

**Data belongs to a user directly.** There is no organization around an individual. A company is an entity of its
own: an account belongs to one or to none, and in a company the profiles are the company's. What companies get is in
[cvkeeper for companies](companies.md).

## Security and privacy

- `api` signs in to Postgres with a role that owns its database and nothing else; only dumps and people use the superuser.
- Tokens travel only in `httpOnly` cookies. Access tokens (RS256) live 15 minutes; refresh tokens are stored as hashes
  and replaced on every use.
- Sign-in, codes and mail are rate-limited, and the time of a sign-in or password reset answer does not tell whether the
  account exists.
- Every route of `renderer` but its font files needs an access token, like those of `api`, or the key of `api`: it is not
  a free rendering service for anyone. The routes for the PDF, the page and the picture of a shared resume take only the key, and the
  gateway closes them: `api` first counts the PDF against the user's limit and checks who may see the resume.
- The preview runs in a sandboxed iframe with an opaque origin. The printed page cannot reach the network, so resume
  data cannot make the server request a URL.
- A resume file is sent to the model only for reading and deleted after it. For a vacancy or a letter the model gets the profile
  without the fields for the name, contacts, photo, links and references. Nothing of these texts is logged.
- Sign-in with Google loads no script of Google and keeps none of its tokens.
- Error reports are built from a list of allowed parts; the text of a resume or an email is never among them.
- Asking for another user's record gets a 404, not a 403.

## Delivery

Every change goes through a pull request. A green `main` builds amd64 images, and staging rolls them out by itself.
Production gets the same images by a command, which moves the branch `production`. In both a
new container starts next to the old one and takes over once it is healthy, otherwise the old one stays. Under constant
load this dropped none of 44,713 requests. It also means that a migration has to work with the previous release.
A new database starts from one migration, `0_baseline`, which replaced the 43 before it
([older databases](development.md#before-the-baseline)). One job dumps the database daily, and an optional one
sends encrypted copies off-site. Details are in [`deploy/README.md`](../deploy/README.md).

## Known limits

- Rate limits (per IP on public routes, per user on every route with an access token) live in the memory of one process.
- The HTTP tests of `api` run against in-memory stand-ins for Prisma. What only a real Postgres can show (raw
  SQL, locks, requests at the same moment) is in their e2e tests, which need a database and so run in CI, not in `pnpm test`.
- `workplace` uses two component libraries, shadcn for the shell and Mantine for the editor's forms. It was faster to
  build and costs bundle size.
