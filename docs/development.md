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
whole stack in Docker instead, see the command reference in [`AGENTS.md`](../AGENTS.md).

`pnpm build` and `pnpm test` build and test everything. The tests need no database; those of `renderer` print with a real
Chromium.
