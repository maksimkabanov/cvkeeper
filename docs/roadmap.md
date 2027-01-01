# Roadmap

What comes next in cvkeeper and why, the decisions already made and the questions still open. Every item becomes one or more
PRs of its own, each with a short plan agreed before the work starts (see `AGENTS.md`).

Item numbers are permanent names, not the order. A finished item is removed and its number is not used again. How finished
things work is in the other documents: [architecture](architecture.md), [`api`](api.md), [accounts](auth.md),
[companies](companies.md), [requests to a language model](language-model.md) and the `AGENTS.md` of each app.

## Next, in this order

| | Item | What is left | Why here |
| --- | --- | --- | --- |
| 1 | [27. Tailoring to a vacancy](roadmap/27-tailoring-to-a-vacancy.md) | Order and leaving out, common skills by one click, plans at the limit of AI actions | The main reason to come; without the first a resume cannot get shorter |
| 2 | [6. Company accounts](roadmap/06-employees-and-company-accounts.md) | Clearer suggestions for uploaded resumes | Small, and the first thing a company does is upload its resumes |
| 3 | [15. Monitoring](roadmap/15-monitoring.md) | Readable errors of the workplace, errors of `web` | Small, and needed before more people come |
| 4 | [39. My experience](roadmap/39-my-experience.md) | Picking a resume for a vacancy | What a chat with an AI does not do: it keeps no history ready for the next vacancy |
| 5 | [35. Skills of a person](roadmap/35-skills-of-a-person.md) | Skills in tailoring | Uses the levels people have already set |
| 6 | [39. My experience](roadmap/39-my-experience.md) | Telling it freely | Fills the history faster, once there is a use for it (4) |

What visitors and new users do (Cloudflare Web Analytics, the accounts in the admin pages) may change the order:

| What we see | What comes first |
| ----------- | ---------------- |
| Many visitors, few accounts | The sign-up form: what stops people there |
| Accounts without a profile | The first minutes in the app: the empty list, the import of a file |
| Profiles without a PDF | The templates and the way to the download |
| Requests for a paid plan | Item 12 |
| Nobody comes back in two weeks | Talk to those who tried, before building anything |

## When people ask for it

- [12. Payments](roadmap/12-payments.md). A lawyer reviews the privacy policy and the terms before anything is sold.
- [6. Company accounts](roadmap/06-employees-and-company-accounts.md): notifications by email.
- [4. Batches of prints, file storage and the Tasks screen](roadmap/04-job-queue-file-storage-and-tasks-screen.md)
- [8. Own templates and fonts](roadmap/08-own-templates-and-fonts.md)

## How companies open

What the first version needs is built. It stays behind `COMPANIES_ENABLED` of `api`, on in staging:

1. The first 2–3 companies come by an invitation to a plan, given for a month (`invited`): only its holder can make a company,
   and everybody else sees nothing of companies.
2. Others ask for a plan on the site (`/business`). An admin answers by email and gives a link to a plan.
3. Everybody: a company without a plan stays free, with small limits. Then the flag is removed.

While the flag exists, migrations of companies only add tables and columns, as they reach production before the feature
does. A change of shared code, such as who owns a profile, is not hidden by it: it goes in a PR of its own, with tests that
nothing changed for individuals.

## Constraints that shape the plan

- **Production is one server** (4 vCPU, 8 GB of RAM, 100 GB of disk, no GPU) that also runs staging. There is no room for a
  local language model, and printing stays at 2 Chromium pages at once.
- **Postgres is the only stateful service.** Queues and the counters of the plans live in tables, rate limits against floods
  in the memory of a process.
- **Deploys are rolling:** for a few seconds two `api` containers run side by side. Workers must be safe to run twice, and
  migrations must work with the previous release.
- **`renderer` stays stateless and offline when printing.** It gets all it needs with the request, or from `api` by content hash.
- **The gateway body limit is 1 MB.** Endpoints that take files get their own, larger limit.
- **One app for every audience.** Individuals, companies and, perhaps later, recruiters share one `workplace` and one `api`, split
  into modules. A new audience gets modules, not a service. A separate app makes sense only for a public portal, a team with
  its own releases or a very different interface, such as recruiting. Until then recruiters keep resumes in a company account.

## Later ideas

Not planned; each needs its own decision before it gets a number.

- **Individuals:** many resume files at once, as companies have it; translating a profile between the languages of the app;
  export to DOCX.
- **Links to resumes:** an expiry date, a count of views without IP addresses, a note on whom a link is for, a password, letting
  search engines in.
- **Companies:** reminders to update an old profile; synchronization with an HR service (BambooHR, Personio, HiBob or another). Ask the
  first companies where they keep their list of employees and start with one service. To decide: how its keys are kept, and
  what happens to those who left; they are never deleted automatically.
- **Offers to clients:** an answer of the client on the page, a notice that an offer was opened, people suggested from the text
  of the request, one PDF instead of a ZIP, the plans of companies where the limit of offers is reached.
- **Search of people:** who is free and from when, which nothing stores today: ask companies first how they keep it.
- **People for a vacancy by its meaning,** among hundreds of profiles: the only case that needs embeddings. Then pgvector in the Postgres
  we have, one vector per job or project, compared with the search of today on real queries first. Anthropic has no embedding model,
  so it means a second provider in the privacy policy.
- **Verified company domain:** a company proves it owns a domain and may then claim emails of it used by other accounts. To decide:
  what happens to the personal data in such an account, and how its holder is warned.

## Open questions

- The payment provider (item 12).
- Prices and limits of the plans, of companies too: the numbers in use are estimates, to be tuned by what people do and by the measured cost of an AI action.
