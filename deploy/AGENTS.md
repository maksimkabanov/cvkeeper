# Docker images and production

Repository-wide rules are in the root `AGENTS.md`.

These rules cover the Dockerfiles, the compose files in the root and `deploy/`.

## Rules

- Every app image except the gateway builds from the repository root (`docker build -f apps/<app>/Dockerfile .`) the
  way `apps/renderer/Dockerfile` does: `turbo prune <app> --docker`, `pnpm install`, `pnpm --filter "<app>..." run build`
  (not turbo: the root `turbo.json` names packages the pruned repository lacks), then a Debian slim runner with a
  production-only install and the build output, running as `node`. So whatever an app imports at runtime (`dotenv`
  included) must be in `dependencies`, not `devDependencies`. The root `.dockerignore` keeps `node_modules`, build
  output and `.env` files out of every image.
- `api` runs `prisma migrate deploy` on start, then the app: the compose stacks need no separate migration
  step (`pnpm db:migrate` is for databases on the host). `init-dbs.sql` creates the database on Postgres' first start.
- `api` signs in with a role of its own (`db-roles.sql`), which owns its database: never give an app service `POSTGRES_USER`. A migration can do only what the owner of a database may, so an
  extension that is not trusted needs the superuser. Whatever makes a database anew runs `deploy/db-roles.sh` after it.
- Production deploys are rolling (`deploy/deployer.sh`, see `deploy/README.md`): the new container starts next to the
  old one and the old one stops once the new one is healthy. So every app service has a healthcheck in
  `deploy/docker-compose.yml` (a new service needs one too), and a migration must work with the previous release's
  code: add in one release, drop in a later one. A NestJS service has `init: true`: Nest ends the process with a signal
  to itself, which does nothing to PID 1. If it finishes work on SIGTERM for longer than Docker's 10 seconds, it also
  has a `stop_grace_period`. A release is a promotion of `main` to the branch `production`, not a
  merge: before a PR drops a column, check that `origin/production` has the code that does not use it.
- Never run, or tell the user to run, `docker compose up` on the production server: it recreates the database and may
  start an old image (`deploy/README.md`, Day to day). An edit of `deploy/.env` is applied by the deployer. The default
  of `IMAGE_TAG` in `deploy/docker-compose.yml` is a tag that does not exist, so that such an `up` fails: keep it.
- The source maps of `web` and `workplace` stay out of their images, in the stage `maps` that CI uploads to Sentry
  (`deploy/README.md`, Error reports).
- Images of others in `deploy/docker-compose.yml` are pinned by digest (`name:tag@sha256:...`), or a new push of the tag
  would restart the database unasked; `pnpm test:deploy` checks it.
- Staging is `deploy/docker-compose.yml` with `deploy/docker-compose.staging.yml` over it (`deploy/README.md`, Staging). A
  new service needs limits (`mem_limit`, `cpus`) there, or the profile `production-only`; `pnpm test:deploy` checks it.
  Anything that would reach real people or real data (mail, backups, keys of others) must be replaced or off there.
- `deployer.sh` runs both stacks: what differs between them comes from `.env`, with production as the default.
- UptimeRobot watches production from outside through the gateway (`deploy/README.md`, Uptime monitoring): the site,
  `/workplace/`, `/api/health` of `api` (503 when its database does not answer) and `/api/auth/health`,
  `/api/render/health`. These routes answer with `Cache-Control: no-store` and no data. A new service gets such a route
  and a monitor; keep the container healthchecks off the database, so a database outage does not stop deploys.
- `api` warns about a short disk through Sentry (`apps/api/src/health/disk-space.ts`), and the deployer keeps unused images
  for a shorter time before that: keep `DEPLOY_DISK_SHORT_AT` below the level of the warning. Whatever is new and grows on
  the disk needs a clean-up of its own.
- `workplace` is the static Vite build served by nginx on 8080 (`apps/workplace/nginx.conf`), which answers every app
  route with the index page of its language. `web` runs `next start` on 3000.
- `docker-compose.yml` (project `cvkeeper-stack`, with Mailpit) and `docker-compose.prod.yml` (project `cvkeeper`, real
  SMTP) list the same services; change both together.

## Commands

- Server: `docker compose -f docker-compose.prod.yml up -d --build` (real SMTP, no Mailpit, TLS in front of port 80).
- One image: `docker build -f apps/<app>/Dockerfile -t cvkeeper-<app> .` from the root (`api`, `renderer`, `web`,
  `workplace`; the gateway builds from `apps/gateway`).
- Production: `deploy/docker-compose.yml` on a Contabo VPS (Ubuntu, x86), at https://cvkeeper.maxkab.com via a Cloudflare
  Tunnel. CI pushes amd64 images to GHCR after every green push to `main`; staging
  rolls them out by itself, production once the workflow Promote moves the branch `production`; setup and operations, off-site backups included, in `deploy/README.md`. A new app service needs its image in the
  `images` matrix of `ci.yml` and a service in `deploy/docker-compose.yml`.
