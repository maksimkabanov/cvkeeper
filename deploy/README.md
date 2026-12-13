# Production deployment

CVKeeper runs on a home server (a Mac with Docker Desktop) at **https://cvkeeper.maxkab.com**.
Every service runs in its own container of the `cvkeeper-prod` compose project (`deploy/docker-compose.yml`).
Nothing on the server listens to the internet: a Cloudflare Tunnel connects out to Cloudflare, which serves HTTPS.

## How a change reaches production

1. A PR is merged into `main`.
2. CI (`.github/workflows/ci.yml`) builds and tests it, then the `images` job builds arm64 images of `auth`, `api`,
   `renderer`, `web`, `workplace` and `gateway` and pushes them to GHCR as
   `ghcr.io/maksimkabanov/cvkeeper-<app>:main` and `:sha-<commit>`.
3. The `deployer` container on the server checks every minute: it resets its checkout to `origin/main`, pulls the
   images and, when something changed, runs `docker compose up -d`, which recreates only the changed services.
   `auth` and `api` apply their Prisma migrations on start.

So a merge goes live a few minutes after CI turns green. `docker compose logs -f deployer` shows each deploy.

## Containers

| Service       | What it is                                                                     |
| ------------- | ------------------------------------------------------------------------------ |
| `postgres`    | The production database (volume `cvkeeper-prod_postgres_data`), not published   |
| `backup`      | Daily dumps of `cvkeeper_api` and `cvkeeper_auth` into `deploy/backups/`       |
| `mailpit`     | Catches mail while no `SMTP_HOST` is set; inbox at http://localhost:8026        |
| `auth`, `api`, `renderer`, `web`, `workplace`, `docs`, `gateway` | The app, as in `docker-compose.prod.yml` |
| `cloudflared` | The tunnel; sends all its traffic to `http://gateway:80`                       |
| `deployer`    | Keeps everything above at the latest `main`                                    |

The dev stack (`docker-compose.dev.yml`, `docker-compose.yml`) uses other project names and volumes, so it never
touches the production data.

## One-time setup

### 1. Cloudflare Tunnel

With `cloudflared` on the server (`brew install cloudflared`):

```bash
cloudflared tunnel login
```

```bash
cloudflared tunnel create cvkeeper
```

```bash
cloudflared tunnel route dns cvkeeper cvkeeper.maxkab.com
```

`login` opens the Cloudflare dashboard to authorize the `maxkab.com` zone; `route dns` adds the CNAME record.
`cloudflared tunnel token cvkeeper` prints the token for `TUNNEL_TOKEN` below. The container sends all tunnel
traffic to the gateway (`TUNNEL_URL` in `docker-compose.yml`), so the tunnel needs no ingress rules.

### 2. GHCR images

The `cvkeeper-*` packages are linked to the public repository and are public too, so the server pulls them without
a login. If a pull ever answers `denied`, check the package's visibility in GitHub > Packages > Package settings.

### 3. The server

```bash
git clone https://github.com/maksimkabanov/cvkeeper.git ~/cvkeeper-deploy
~/cvkeeper-deploy/deploy/setup.sh
```

Use a separate clone, not a working copy: the deployer resets it to `origin/main`. The first run writes
`deploy/.env` with a fresh database password and JWT keys. Put the tunnel token into `TUNNEL_TOKEN=` there and run
`setup.sh` again: it pulls the images and starts the stack. Keep a copy of `deploy/.env` somewhere safe; without it
the database and issued tokens cannot be used.

Keep the Mac serving:

- Docker Desktop > Settings > General > **Start Docker Desktop when you sign in**.
- System Settings > Energy > **Prevent automatic sleeping when the display is off**
  (or `sudo pmset -a sleep 0 disksleep 0`), and turn on **Start up automatically after a power failure**.

## Day to day

Run these in `~/cvkeeper-deploy/deploy`:

- Status: `docker compose ps`; logs: `docker compose logs -f <service>`.
- Real mail: set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `MAIL_FROM` in `.env`, then
  `docker compose up -d auth`.
- Roll back: set `IMAGE_TAG=sha-<commit>` in `.env`; the deployer applies it within a minute. Remove it to follow
  `main` again.
- After a change to the `deployer` service itself: `docker compose up -d deployer` (it never recreates itself).
- Restore a dump, e.g. of the api database (stop the apps first with `docker compose stop deployer auth api`):

  ```bash
  gunzip -c backups/last/cvkeeper_api-latest.sql.gz | docker compose exec -T postgres psql -U cvkeeper -d cvkeeper_api
  ```
