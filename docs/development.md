# Run it locally

You need Node 22, pnpm, Docker and Nginx (`brew install nginx`).

```bash
pnpm install
pnpm --filter renderer exec playwright-core install chromium-headless-shell
docker compose -f docker-compose.dev.yml up -d
pnpm keys:generate
```

Create the `.env` files of `apps/api`, `apps/auth` and `apps/renderer` from their examples with `pnpm env:sync`, and fill in
the keys and the two database addresses. `pnpm dev` stops when a variable was added since; the same command adds it.

```bash
# apps/api/.env
DATABASE_URL=postgresql://admin:admin_password@localhost:5432/cvkeeper_api
# apps/auth/.env
DATABASE_URL=postgresql://admin:admin_password@localhost:5432/cvkeeper_auth
SMTP_HOST=localhost
SMTP_PORT=1025
OWN_SMTP_HOST=localhost
OWN_SMTP_PORT=1025
```

```bash
pnpm db:migrate
pnpm dev
```

The site is at `http://localhost:8000`, and the mail it sends (sign-up codes) at `http://localhost:8025`. To run the
whole stack in Docker instead, see [below](#other-commands).

`pnpm build` and `pnpm test` build and test everything. The tests need no database; those of `renderer` print with a real
Chromium.

## Other commands

The commands used every day are in [`AGENTS.md`](../AGENTS.md).

- Whole stack in Docker: root `.env` from `.env.example` (keys from `pnpm keys:generate`), then `docker compose up --build`;
  site at `http://localhost`, Mailpit at `http://localhost:8025`, Swagger UI at `http://localhost/docs/`. Stop the
  containers of `docker-compose.dev.yml` first: both publish port 8025. Wipe its database: `docker compose down -v`.
- Headless Chromium for PDF printing and the renderer's tests (once per machine, after `pnpm install`):
  `pnpm --filter renderer exec playwright-core install chromium-headless-shell`
- Names of variables missing in the local `.env` files: `pnpm env:check` (also run by `pnpm dev`); add them, empty, with
  the comments of the examples: `pnpm env:sync`. Neither prints a value. Unit tests: `pnpm test:env`.
- Generate JWT keys and `RENDERER_KEY` for `.env`: `pnpm keys:generate`
- Local gateway: `pnpm dev` also starts it, with the host's nginx (`brew install nginx`) and `apps/gateway/nginx.dev.conf`,
  at `http://localhost:8000` (macOS lets only root bind ports below 1024). It proxies to the apps on `127.0.0.1`.
- Local mail catcher for verification and reset codes: `docker compose -f docker-compose.dev.yml up -d mailpit` (inbox at `http://localhost:8025`)
- Local databases: `docker compose -f docker-compose.dev.yml up -d postgres` (creates `cvkeeper_api` and `cvkeeper_auth`), then `pnpm db:migrate`

## Tests of single packages

- Unit tests of the API client: `pnpm --filter @repo/api-client test` (Vitest, `*.spec.ts` next to the code)
- Unit tests of the choice of a language: `pnpm --filter @repo/i18n test` (Vitest)
- Unit tests of the paginator: `pnpm --filter @repo/resume-paginator test` (Vitest; the DOM side has no unit tests, check
  page breaks in a browser)
- Unit tests of the fingerprint that decides whether CI repeats the browser tests: `pnpm --filter e2e test` (Node's test
  runner)
- Unit tests of the agent guard hook (`.claude/hooks`): `pnpm test:hooks` (Node's test runner; also part of `pnpm test`)
- Tests of the deployer and the off-site backup script (`deploy`): `pnpm test:deploy` (Node's test runner with stand-ins
  for docker, git, wget, rclone and age; also part of `pnpm test`)
- Unit tests of the per-user rate limit: `pnpm --filter @repo/common-auth test` (Vitest)
- Unit tests of the error reports: `pnpm --filter @repo/error-reporting test` (Vitest, with a stand-in for Sentry)

## Merging pull requests

A pull request merges only when its branch is up to date with `main`, so that two changes that pass alone cannot break
`main` together. After every merge the workflow `Update the next pull request` merges `main` into the one that has waited
longest for its auto-merge; the others wait for their turn. A pull request without auto-merge, with a conflict or with
failed checks is left alone.

It needs a token, as GitHub starts no checks for a push made with the token of a workflow:

1. On GitHub: Settings > Developer settings > Personal access tokens > Fine-grained tokens, only for this repository, with
   the permissions Contents, Pull requests and Workflows, each "Read and write".
2. In the repository: Settings > Secrets and variables > Actions, a new secret `PR_UPDATE_TOKEN`.

Without the secret the workflow only warns, and with an expired token it fails. Then press "Update branch" on the pull
request.
