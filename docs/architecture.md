# Architecture

How the parts of cvkeeper work together, which decisions were made and what each of them costs. The short version is in the
[main README](../README.md).

```mermaid
flowchart LR
    browser([Browser]) --> gateway[gateway: Nginx]
    gateway --> web[web: Next.js, public site]
    gateway --> workplace[workplace: Vite + React, signed-in app]
    gateway -->|/api/auth| auth[auth: NestJS]
    gateway -->|/api| api[api: NestJS]
    gateway -->|/api/render| renderer[renderer: NestJS + Chromium]
    auth --> authdb[(Postgres cvkeeper_auth)]
    api --> apidb[(Postgres cvkeeper_api, with the job queue)]
    api -->|resume PDF from the queue| claude[Claude API]
    api -->|PDFs and shared pages| renderer
    auth -.->|delete user data, retried until confirmed; tell plans; reset limits; totals for the admin| api
```

## How the services talk

**A request does not go to `auth`.** `auth` signs access tokens with its private key; `api` and `renderer` hold only the
public key and check a token themselves, in memory. The browser calls `auth` only to sign in, to ask who it is when the
app opens and to renew the access token every 15 minutes. So a busy `api` puts no load on `auth`, and while `auth` is
down, editing goes on until the access token runs out.

**`api` asks `renderer` for the PDFs and the pages of shared resumes.** A PDF is counted against the
user's limit and waits in a queue in the database of `api`, as `renderer` has none. A worker of `api` sends the print to `renderer` with a secret only the two know,
as the user's own access token may run out while the print waits.

**Deleting an account goes from `auth` to the others.** Each service keeps its own database, so a deletion must reach
every service that holds data of the user. Today that is `api`:

1. `auth`, in one transaction, clears the name, email and password, marks the user deleted, ends their sessions and
   writes an order into its table `AccountDeletion`. Either all of it happens or none: the order cannot get lost.
2. `auth` sends the order to `api` right away, over the internal network to a route the gateway does not expose, with a
   token made for this purpose only. If `api` does not confirm, the order stays in the table and is sent again every
   minute, also after a restart.
3. `api` deletes the user's profiles, links, jobs and preferences and keeps a mark that the user is deleted. Doing it twice changes
   nothing, so repeating an order is safe.
4. `auth` deletes the order once `api` confirms.

An access token cannot be taken back and stays valid for up to 15 minutes after the deletion, in another browser too.
It cannot store anything: `api` checks the mark in the same transaction that would write, and answers 401. A request that
starts at the same moment as the deletion waits for it, so it is either deleted with the rest or refused.

**`auth` makes the accounts of employees, `api` keeps the companies.** So `auth` tells `api` whose account is new or stopped, with a
token for this purpose, and waits for the answer: the account works only once `api` knows its company, and never as one of an
individual. When `api` does not confirm, the person sees an error and tries again.

**`auth` asks `api` who has a company** before it gives a plan, as a plan of a company and one of a person are of no use to each
other. The plans themselves are told to `api` as an order that is repeated until confirmed, like a deletion.

**An admin resets the limits of a user through `auth`.** Only `auth` knows who is an admin, and only `api` counts prints and
read files. So `auth` checks the role and sends `api` an order the same way as a deletion, with a token for this purpose. It is
not repeated: if `api` does not confirm, the admin sees an error and tries again.
Blocking a user from sharing resumes goes the same way; `api` enforces it, and `auth` keeps a copy only to show it.

**The plan of an account goes from `auth` to `api` as a deletion does:** written as an order in the transaction that changes
it and repeated until `api` confirms. The order names everything the account has with the dates and a version, so a late
one changes nothing, and `api` needs neither `auth` nor a job to end a plan in time.

**The steps of the admin page come from both databases.** `auth` knows when an account was made and confirmed, `api` what it did.
`auth` sends the ids of the accounts by day or week, and `api` answers how many of them have a profile, imported a file, made a
PDF or came back. Nothing is recorded for it, so what was deleted is not counted.

## Decisions and their price

**Three backend services, not one and not ten.** Each split has a reason beyond size. `auth` is alone because it is the
only holder of the key that signs tokens; the others can verify a token but never issue one. `renderer` is alone because
it runs Chromium on user input: it has no database, holds only the public key that verifies tokens, has no network while
printing, and a crash there leaves editing untouched. Everything else is modules inside `api`. The price is that `auth` and `api` share no transaction, so
deleting an account needs the next point.

**A table instead of a message broker.** Deleting an account writes an order for `api` in the same transaction that
deletes the user (a transactional outbox). The order is sent at once and then every minute until `api` confirms, and
repeating it is harmless. The whole stack runs on one machine with 8 GB of memory, where RabbitMQ or Redis would be one
more thing to run, back up and monitor for very little traffic. A broker becomes worth it when several consumers need the
same events.

**Reading a resume file is a job in a Postgres queue.** A PDF goes to a Claude model, which answers in a fixed JSON
format; the result is a draft profile the user checks before saving. A reading takes tens of seconds and costs money, so
an upload is answered at once with the time left, and workers take jobs with `FOR UPDATE SKIP LOCKED` and a
lease: three files are read at a time, two containers of a rolling deploy never read the same file, and a file of a
crashed worker is read again. The job, the file and the counter of the user's limit (three files in 30 days, a failed reading
given back, and a cap of 200 files a day for the whole service, as accounts are cheap) share one transaction. The file is deleted once it is read and never gets into the backups. The price is a
worker that polls every 2 seconds, and a file that leaves the server for the model.

**Printing goes through the same queue.** A burst of prints or a restart loses none of them: they wait in the table,
two are printed at a time, and a user has one running print and up to five in all, so many prints of one person do not
hold up the others. A print nobody waits for any more, as the page was closed, leaves the queue and is given back.
A failed print is tried once more, then given back. The price is that a copy of the resume and the PDF lie in the
database for a while, the PDF for a week at most.

**The same resume is printed once.** A print is known by a hash of all its PDF is made of, so a user who downloads an
unchanged resume again gets the PDF that is there, and it is not counted, even when the limit is used up. The price is
that the PDFs are kept longer.

**Files of jobs have a limit of space, not only of age.** They lie in Postgres, which must never stop because a cache has
filled its disk. Before a file is stored, finished PDFs make room for it, those of users before those of readers and the longest unused first, until
all files take at most 5 GB and those of one owner 100 MB. A PDF can be printed again; an upload or work that is not over
is never deleted, and nobody is refused. The price is that a PDF may be gone earlier than its time.

**The browser decides page breaks, and the PDF reuses them.** CSS printing breaks pages in places the preview cannot
show. Here one script lays the resume out on A4 pages; the preview runs it in an iframe and the PDF is the same document
printed by headless Chromium. The price is a browser on the server, so printing is limited: two
at a time, and 20 PDFs in 30 days per user. Readers of a shared resume may print without an account, but only that resume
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
only their summary fields in SQL, so large documents and photos stay in the database. The price is that a search by
skill across many profiles will need indexes of its own.

**Saves never overwrite silently.** A save names the version it started from. The check and the write are a single
statement; a stale version gets a 409 and the editor lets the user choose. This is simpler than merging documents, which
nobody has needed so far.

**Visits are counted by ourselves, as totals of a day.** A tool of another company would see every visitor and need a place in the
privacy policy. A counter needs neither a cookie nor a consent banner: the browser says where the visit came from in one
word of a fixed list. The price is that nobody knows how many people the visits are, nor which visit became an account.

**Next.js for the site, Vite for the app.** The public pages need static HTML, metadata and languages in the address.
The editor is a client-side app behind a login, where server rendering would only add a server to run. They deploy
separately and share components and translations through packages.

**One source of truth for limits.** Field lengths, formats and list sizes are declared once, on the DTOs of `api`. They
travel through OpenAPI into the generated client and into the validation of the form.

**Data belongs to a user directly.** There is no organization around an individual. A company is an entity of its
own: an account belongs to one or to none, and in a company the profiles are the company's. What companies get is in
[cvkeeper for companies](companies.md).

## Security and privacy

- `api` and `auth` sign in to Postgres with roles of their own, and neither can connect to the database of the other. So a
  hole in `api`, which reads files of strangers, opens neither the key that signs tokens nor the accounts.
- Tokens travel only in `httpOnly` cookies. Access tokens (RS256) live 15 minutes; refresh tokens are stored as hashes
  and replaced on every use.
- Sign-in, codes and mail are rate-limited, and the time of a sign-in or password reset answer does not tell whether the
  account exists.
- Every route of `renderer` but its font files needs an access token, like those of `api`, or the key of `api`: it is not
  a free rendering service for anyone. The routes for the PDF, the page and the picture of a shared resume take only the key, and the
  gateway closes them: `api` first counts the PDF against the user's limit and checks who may see the resume.
- The preview runs in a sandboxed iframe with an opaque origin. The printed page cannot reach the network, so resume
  data cannot make the server request a URL.
- A resume file is sent to the model only for reading and deleted after it; nothing of it is logged.
- Error reports are built from a list of allowed parts; the text of a resume or an email is never among them.
- Asking for another user's record gets a 404, not a 403.

## Delivery

Every change goes through a pull request. A green `main` builds amd64 images, and staging rolls them out by itself.
Production gets the same images by a command, which moves the branch `production`. In both a
new container starts next to the old one and takes over once it is healthy, otherwise the old one stays. Under constant
load this dropped none of 44,713 requests. It also means that a migration has to work with the previous release.
One job dumps the databases daily, and an optional one sends encrypted copies off-site. Details are in [`deploy/README.md`](../deploy/README.md).

## Known limits

- Rate limits (per IP on public routes, per user on every route with an access token) live in the memory of one process.
- The HTTP tests of `api` and `auth` run against in-memory stand-ins for Prisma. What only a real Postgres can show (raw
  SQL, locks, requests at the same moment) is in their e2e tests, which need a database and so run in CI, not in `pnpm test`.
- `workplace` uses two component libraries, shadcn for the shell and Mantine for the editor's forms. It was faster to
  build and costs bundle size.
