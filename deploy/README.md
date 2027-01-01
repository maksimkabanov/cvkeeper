# Production deployment

CVKeeper runs on a Contabo Cloud VPS (Ubuntu 24.04, x86) at **https://cvkeeper.maxkab.com**.
Every service runs in its own container of the `cvkeeper-prod` compose project (`deploy/docker-compose.yml`).
Nothing on the server listens to the internet: a Cloudflare Tunnel connects out to Cloudflare, which serves HTTPS.

## How a change reaches production

1. A PR is merged into `main`.
2. CI (`.github/workflows/ci.yml`) builds and tests it, then the `images` job builds amd64 images of `api`,
   `renderer`, `web`, `workplace`, `gateway` and `offsite` and pushes them to GHCR as
   `ghcr.io/maksimkabanov/cvkeeper-<app>:main` and `:sha-<commit>`.
3. [Staging](#staging) follows `main` by itself: a merge is there within some minutes after CI turns green.
4. A [release](#releases), started by hand, moves the branch `production` to a commit of `main` that was looked at on staging.
5. The `deployer` container on the server checks every minute: once GHCR has the `sha-<commit>` images of the
   latest commit of the branch its stack follows, it resets its checkout to that commit, pulls those images and updates every service whose
   image or configuration changed, one at a time, without downtime (below). `api` applies its Prisma
   migrations on start.

So people get a change only with a release, and production runs the very images that ran on staging. `docker compose logs -f deployer` shows each
deploy, and so does GitHub once it is [set up](#deploy-status). Until the images are there, a stack keeps its previous commit, compose file included: the compose file and the images
always come from the same commit, so a new healthcheck or variable never meets an image that predates it. If the
`images` job of a commit fails, staging stays on the previous commit until a later one has its images, and the commit
cannot be released.

### Deploys without downtime

`docker compose up -d` stops a container before it starts its replacement, so the site would be down for a few
seconds on every deploy. `deployer.sh` does a rolling update instead:

1. It starts a container of the new version next to the old one (`docker compose up --no-recreate --scale <service>=2`).
2. It waits until the new one passes its healthcheck (every service in `docker-compose.yml` has one). If it does not
   within 3 minutes, the new container is removed, the old one keeps serving, the log shows why, and the version is
   tried again after 10 rounds or on the next change.
3. It waits 10 s, longer than the gateway caches a name, then stops the old container (gracefully, then removes it).

Meanwhile a name resolves to both containers: the gateway retries a request on the other one if it hits the stopped
container (`apps/gateway/nginx.conf`), and `cloudflared` finds both gateways. A second tunnel connector is fine too:
Cloudflare sends traffic to every connected one. `postgres`, `backup`, `offsite` and `mail` must never run twice, so they are recreated
the plain way; a change to them still means a short outage.

A page and its hashed assets may then come from different versions. So the gateway asks the other container for an
asset that one lacks (`/workplace/assets/`, `/_next/static/`), and `workplace` sends its 404s with `no-store`:
otherwise Cloudflare and the browser remember the 404 (the browser for 4 hours) and the app stays a blank page. The
gateway does the same with every other error, such as the 404 of an icon asked for before its release.

Two rules follow from it:

- **Migrations must be backward compatible.** For a few seconds the old and the new `api` run against the
  migrated database together. Add first (a nullable column, a new table), remove once the code that does not use it
  **runs in production**: a merge is not enough, as one release may bring many merges at once.
- **`cloudflared` is pinned** to a version: a new image restarts the connector, so update its tag on purpose.

Measured on a copy of the stack under constant load through the gateway: the rolling update of all app services (seven then)
dropped none of 44,713 requests; recreating `web`, `gateway` and `api` the old way failed 109 requests (502, 504,
refused connections).

## Containers

| Service       | What it is                                                                     |
| ------------- | ------------------------------------------------------------------------------ |
| `postgres`    | The production database (volume `cvkeeper-prod_postgres_data`), not published   |
| `backup`      | Daily dumps of `cvkeeper_api` into `deploy/backups/`                           |
| `offsite`     | Encrypted copies of the dumps in S3 storage, see [Off-site backups](#off-site-backups) |
| `mail`        | Our own outgoing mail server (Postfix), see [Mail](#mail)                      |
| `api`, `renderer`, `web`, `workplace`, `docs`, `gateway` | The app, as in `docker-compose.prod.yml` |
| `cloudflared` | The tunnel; sends all its traffic to `http://gateway:80`                       |
| `deployer`    | Keeps everything above at the latest commit of the branch the stack follows    |

The dev stack (`docker-compose.dev.yml`, `docker-compose.yml`) uses other project names and volumes, so it never
touches the production data.

## One-time setup

### 1. Cloudflare Tunnel

With `cloudflared` on a machine of yours (`brew install cloudflared` on a Mac; the server does not need it):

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

A fresh Ubuntu 24.04 VPS, prepared once as root (Contabo mails its password; copy your key with
`ssh-copy-id root@<IP>` first):

- **A user for everything else**, `deploy`, in the `docker` group with `sudo` without a password
  (`/etc/sudoers.d/deploy`) and your public key in `~/.ssh/authorized_keys`. Membership in `docker` is as good as root
  anyway.
- **SSH by key only, no root**: `/etc/ssh/sshd_config.d/10-hardening.conf` with `PasswordAuthentication no`,
  `KbdInteractiveAuthentication no` and `PermitRootLogin no`. It must sort before `50-cloud-init.conf`, which turns
  passwords on: the first value read wins. Check with `sshd -T`, then `systemctl reload ssh`, and try a new login
  before closing the old one.
- **Firewall**: `ufw allow OpenSSH && ufw enable`. Nothing else is open: the site comes in through the tunnel, and
  `deploy/docker-compose.yml` publishes no ports (a published port would bypass `ufw`).
- **Security updates**: `unattended-upgrades` (on by default in Contabo's image).
- **No IPv6**: `/etc/sysctl.d/90-no-ipv6.conf` with `net.ipv6.conf.all.disable_ipv6 = 1` and the same for
  `default`, then `sysctl --system` and `systemctl restart docker`. Over Contabo's IPv6, downloads of image layers from
  GitHub's storage were reset every time, and port 25 did not answer; the stack needs only IPv4.
- **Swap** of 2 GB (Contabo's image has `/swapfile`), so a peak of Chromium does not wake the OOM killer.
- **Docker**: `apt install docker.io docker-compose-v2`, and log rotation in `/etc/docker/daemon.json`, as the
  default keeps container logs forever:

  ```json
  { "log-driver": "json-file", "log-opts": { "max-size": "10m", "max-file": "5" } }
  ```

Then, as `deploy`:

```bash
git clone https://github.com/maksimkabanov/cvkeeper.git ~/cvkeeper-deploy
~/cvkeeper-deploy/deploy/setup.sh
```

Use a separate clone, not a working copy: the deployer resets it to the branch it follows. The first run writes
`deploy/.env` with fresh passwords of the database, JWT keys and the secret between `api` and `renderer` (`RENDERER_KEY`). Put the tunnel token into `TUNNEL_TOKEN=` and the Resend
API key into `SMTP_PASS=` there, and set up the DNS of the own mail server (see [Mail](#mail)) and run `setup.sh` again: it pulls the images and starts the stack. Keep a copy of `deploy/.env` somewhere safe; without it
the database and issued tokens cannot be used.

Docker starts on boot and every service has `restart: unless-stopped`, so the stack comes back after a reboot of the
server (a kernel update of `unattended-upgrades` does not reboot by itself).

## Mail

`api` sends mail through two servers:

- **[Resend](https://resend.com)**, over SMTP: verification codes of sign-up only, while its quota lasts. Inboxes trust
  it, but the free plan sends at most 100 emails a day (3,000 a month); `api` sends at most 90 codes a day through it
  (`RESEND_CODES_A_DAY`).
- **The stack's own Postfix** (service `mail`): everything else (password reset and email change codes, the notice
  of a changed email), sign-up codes over the Resend quota, and every code Resend refuses or fails to take. After a
  failure `api` leaves Resend alone for 10 minutes and reports it to Sentry (`send-mail-resend`).

Mail of our own server lands in spam more often, so the answer of a route that sends a code says `checkSpam`, and the
sign-in card and the Account page then ask the user to look in the spam folder. `api` stops at 2000 codes a day over
both servers (`EMAIL_CODES_A_DAY`), as a new address that suddenly sends a lot loses trust; it reports that to Sentry
too.

### Resend

1. At resend.com > Domains, add `maxkab.com` and create the DNS records it lists in Cloudflare (it can do that
   itself): a DKIM `TXT` record `resend._domainkey` and an `MX` + SPF `TXT` record on `send.maxkab.com`. They live
   beside the iCloud records of `maxkab.com` and do not touch them. Wait until the domain shows **Verified**.
2. At API Keys, create a key with **Sending access** for `maxkab.com` only.
3. In `deploy/.env` set `SMTP_PASS=<the API key>`; `setup.sh` already wrote the rest:

   ```bash
   SMTP_HOST=smtp.resend.com
   SMTP_PORT=465
   SMTP_USER=resend
   SMTP_PASS=re_...
   MAIL_FROM=CVKeeper <no-reply@maxkab.com>
   ```

All five are required: without them `docker compose` refuses to start the stack. The sender in `MAIL_FROM` must be
on the verified domain. Resend > Emails shows what happened to every message.

### Our own server

Postfix delivers straight to the recipients' servers on port 25, so the server's IP has to look like a mail server to
them. Once, on the server:

1. **Port 25 must be open outbound.** Check it; some hosts block it until asked in a support ticket (on the
   Contabo VPS it is open over IPv4):

   ```bash
   nc -vz -w 5 gmail-smtp-in.l.google.com 25
   ```

2. **Name and reverse DNS.** In Cloudflare add an `A` record `mail.maxkab.com` with the server's IP, **DNS only** (grey
   cloud). In the hosting panel (Contabo: Customer Panel > Reverse DNS) set the PTR of the IP to `mail.maxkab.com`.
   It must be the same as `MAIL_HOSTNAME` in `deploy/.env` (default `mail.maxkab.com`): Postfix greets with it.
3. **SPF.** Add the server's IP to the SPF `TXT` record of `maxkab.com`, keeping what iCloud put there, e.g.
   `v=spf1 ip4:<IP> include:icloud.com ~all`. (Resend's SPF is on `send.maxkab.com` and stays as it is.)
4. **DKIM.** On its first start the `mail` service makes a key in `deploy/mail/dkim/` (not in git; readable only by
   root, so `sudo`). Publish its public part, `sudo cat deploy/mail/dkim/maxkab.com.cvkeeper.txt`, as a `TXT` record
   `cvkeeper._domainkey.maxkab.com`. Keep a copy of the
   folder with `deploy/.env`: a lost key means a new one and a new record.
5. **DMARC**, if `maxkab.com` has none yet: a `TXT` record `_dmarc.maxkab.com` with `v=DMARC1; p=none`.
6. Send a code to a Gmail address and look at **Show original**: SPF, DKIM and DMARC must say `PASS`.
   [mail-tester.com](https://www.mail-tester.com) gives a score for the same.

### The icon next to the sender

Mail programs do not take it from the email; each has a source of its own, and none is required for mail to arrive.

- **Gmail**: make a Google account for the exact address of `MAIL_FROM` (Google mails it a code, so the address needs a
  mailbox or an alias) and set the logo as its profile picture. It may take a day to show. The official way, BIMI, needs a
  paid certificate (VMC or CMC).
- **Apple Mail**: Branded Mail in [Apple Business](https://support.apple.com/guide/business/abcb761b19d2/web), free, after
  Apple has verified the organization, the domain and the logo.
- **Yahoo and AOL**: BIMI, reported to work without a certificate. A `TXT` record `default._bimi.maxkab.com` with
  `v=BIMI1; l=https://cvkeeper.maxkab.com/bimi.svg;`. It works only when DMARC is `p=quarantine` or `p=reject`. That policy
  covers all mail of `maxkab.com`, iCloud's too: first make sure that every sender of the domain passes DMARC, or its mail
  goes to spam.

### The log

What it sent and what the recipients answered is in its log: `docker compose logs mail`. A mail a server refuses for
a while stays in the `mail_queue` volume and is tried again for days.

## Sign-up captcha

Registration is guarded by [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/), free of charge. Until
both keys are set it is off and anyone can sign up.

1. In the Cloudflare dashboard open Turnstile > **Add widget**: hostname `cvkeeper.maxkab.com`, mode **Managed**.
2. In `deploy/.env` set `TURNSTILE_SITE_KEY=` and `TURNSTILE_SECRET_KEY=` to the keys it shows. With only one of them
   `api` does not start, so save them together. The deployer applies them within a minute.

The form asks `api` for the site key, so no image has to be rebuilt. If `api` cannot reach Cloudflare or the secret
key is wrong, it lets sign-ups through and logs `Captcha not checked`.

## Sign-in with Google

The button is on the sign-in and sign-up forms once both variables below are set; without them everything works as before. Each stack
has a client of its own in one project of Google Cloud, so a key of staging opens nothing in production.

1. In the [Google Cloud console](https://console.cloud.google.com/) make a project `cvkeeper` and open **Google Auth Platform**.
   App name `CVKeeper`, audience **External**, your email for support and contact.
2. **Branding**: home page `https://cvkeeper.maxkab.com`, privacy policy `https://cvkeeper.maxkab.com/en/privacy`, terms
   `https://cvkeeper.maxkab.com/en/terms`, authorized domain `maxkab.com`.
3. **Data Access**: only `openid`, `.../auth/userinfo.email` and `.../auth/userinfo.profile`. None is sensitive, so the app itself
   needs no review and has no limit of users.
4. **Audience > Publish app**.
5. **Clients > Create client**, type **Web application**, no JavaScript origins, one redirect URI. Once for each stack:
   - production: `https://cvkeeper.maxkab.com/api/auth/google/callback`
   - staging: `https://cvkeeper-staging.maxkab.com/api/auth/google/callback`
6. In `deploy/.env` of that stack set `GOOGLE_CLIENT_ID=` and `GOOGLE_CLIENT_SECRET=`. With only one of them `api` does not
   start, so save them together. The deployer applies them within a minute.

Until Google has checked the brand (**Branding > Verify branding**), its page shows the domain instead of the name and the logo; signing in
works all the same. The check needs `maxkab.com` confirmed in [Search Console](https://search.google.com/search-console) by the same
Google account.

To try it on your own machine, make a client with `http://localhost:8000/api/auth/google/callback` and set `SITE_URL=http://localhost:8000`.

## Reading resume files

`api` sends an uploaded resume to the Claude API of Anthropic, which turns it into a profile. Without `ANTHROPIC_API_KEY`
the feature is off, and so are tailoring to a vacancy and cover letters, which use the same key.

The privacy policy names these uses of Anthropic: the version that does must be published before the key is set. Set
up once:

1. In the [Claude Console](https://platform.claude.com/) create the workspace `cvkeeper` and set its monthly spend limit.
   This is the cap on the whole cost; the limits per user are in `api`.
2. Create an API key in that workspace.
3. In `deploy/.env` set `ANTHROPIC_API_KEY=<the key>`. The deployer applies it within a minute.

When the credit or a spend limit runs out, users are told to try later, their use and attempt are given back, and Sentry
gets the error `AiBillingProblem` with the operation, such as `read-resume-file`, `tailor-resume` or `write-letter`. Pay or raise the limit in the
Console, then **mark the issue as resolved**: Sentry writes about a new issue only, so the next time brings no email
otherwise. To hear of it before users do, set up the email alerts for spending in the Console too.

## Error reports

`api`, `renderer` and the server of `web` report unexpected errors to [Sentry](https://sentry.io), which sends an email about a new
one. `api` also passes on the errors in browsers, tagged `service: workplace` or `service: web` (the site), to a project
of their own. Without `SENTRY_DSN` nothing is sent. The reports hold no user data (`packages/error-reporting/AGENTS.md`): when a
message is hidden, find it by its time in `docker compose logs <service>`.

Publish the privacy policy that names Sentry before turning it on. Set up once:

1. Create the organization with **Data Storage Location: European Union**. It cannot be changed later.
2. Organization settings > Security & Privacy: turn on **Prevent Storing of IP Addresses** and **Require Data
   Scrubber**. They are a second line: the services send neither.
3. Accept the data processing addendum in the organization's legal settings.
4. Create a project for Node.js, `cvkeeper-server`, and one for React, `cvkeeper-workplace`, and copy their DSNs
   (Project settings > Client Keys). The host in them must contain `.de.sentry.io`.
5. In `deploy/.env` set `SENTRY_DSN=<the DSN of cvkeeper-server>` and `SENTRY_CLIENT_DSN=<the DSN of
   cvkeeper-workplace>`. The deployer applies them within a minute. Without `SENTRY_CLIENT_DSN` the errors in
   browsers go to `cvkeeper-server`.

Every event has the tags `service`, `route` and `method`, or `operation` for work outside a request, and `codes` (such as
Prisma's `P2002`). The release is the image tag, `sha-<commit>`; for errors in browsers it is the app with the number of
the last pull request in it, such as `workplace@531`, as a tab may be older than the services.

**Readable calls.** CI uploads the source maps of the workplace and the site to `cvkeeper-workplace` with each push to
`main`, and says so in a notice when it skips them for lack of a token. Set up once:

1. In Sentry, Settings > Developer Settings > Organization Tokens > **Create New Token**. Such a token can only
   create releases and upload source maps (`org:ci`), and is shown once.
2. In GitHub, the repository's Settings > Secrets and variables > Actions > **New repository secret**: the name
   `SENTRY_AUTH_TOKEN`, the value is the token. It is used by CI only and does not belong in `deploy/.env`.
3. The next merge uploads the maps: the jobs `images (web)` and `images (workplace)` show the step, and Sentry lists them under
   the project's Settings > Source Maps. Errors that came before stay as they were.

## Disk space

`api` looks at the disk of the server every 10 minutes and reports to Sentry when less than 20% of it is free
(`DiskSpaceLow`), and again below 10% (`DiskAlmostFull`). It needs `SENTRY_DSN` and nothing else. Sentry writes about a new
issue only, so **mark the issue as resolved** once there is room again, or the next time brings no email.

What takes the space, on the server:

```bash
df -h / && docker system df && du -sh ~/cvkeeper-deploy/deploy/backups
```

Old images are removed by the deployer, dumps by the `backup` service, container logs by Docker: at
most 50 MB of a container, by `docker-compose.yml`, or by `daemon.json` for `postgres`, `mail` and the deployer. A database gives the space of deleted rows back to itself, not to the disk.

## Deploy status

With a token the deployer reports every deploy to GitHub: the repository's **Deployments** page
(https://github.com/maksimkabanov/cvkeeper/deployments) shows which commit is live, the history, and a deploy that is
running or has failed, with the services it could not update. The repository is public, so this page is too.
Without `GITHUB_DEPLOY_TOKEN` nothing is reported; if GitHub does not answer, the deploy goes on and the log says so.

1. GitHub > Settings > Developer settings > Fine-grained tokens > Generate: **Only select repositories**, `cvkeeper`,
   with the repository permission **Deployments: Read and write** and no other.
2. In `deploy/.env` set `GITHUB_DEPLOY_TOKEN=<the token>`. Nothing needs a restart: the next deploy is reported.

When the token expires, deploys go on and the log says `could not report the deploy to GitHub`: put a new one in `.env`.

**An email about a failure.** `.github/workflows/deploy-status.yml` fails when a deploy does, and GitHub then writes to
the owner of the token (Settings > Notifications > Actions).
On the Actions page a deploy that succeeded is green and a failed one red. The grey, skipped run "Deploy to ... started" is not
a failure: there is nothing to report yet.

**Missing variables.** Before it moves to a commit, the deployer compares `deploy/.env` with what the commit's compose
file requires (`${NAME:?...}`). If a variable is missing or empty, the site stays on the old version and the failed deploy
names it; add it to `deploy/.env` and the deploy goes on within a minute. Optional variables (`${NAME:-}`) that the file
does not name are only listed in the log: add an empty line for those that are off on purpose.

```bash
docker compose logs deployer | grep "optional variables" | tail -n 1
```

A build that is still running, or a commit whose images failed to build, is not a deploy yet: see the repository's
Actions page.

The titles of these runs name the environment, `production` or `staging`.

## Staging

`cvkeeper-staging`, a second stack on the same server at `https://cvkeeper-staging.maxkab.com`, to look at a commit before
people get it. It is `docker-compose.yml` with `docker-compose.staging.yml` laid over it (`COMPOSE_FILE` in its `.env`),
and shares nothing with production: its own checkout, database, keys and tunnel.

- Every page has an orange line, the label STAGING and an orange icon: the gateway adds them (`STAGING_MARK`).
- Mail stays in Mailpit: `ssh -L 8026:127.0.0.1:8026 deploy@<IP>`, then `http://localhost:8026`.
- The data is made up, never a copy of production, so there are no backups.
- Every service has limits of CPU and memory, so staging cannot take the server from production.
- Reading files and tailoring to a vacancy work once `ANTHROPIC_API_KEY` is in `.env`: a key of a
  workspace of its own with a small spend limit, never the key of production, whose limit staging would use up.
- Companies are on (`COMPANIES_ENABLED`). Production leaves it unset, or sets `invited` to open them only to
  those who accept an invitation to a plan of a company (item 6 of `docs/roadmap.md`).
- Links of emails that open the app lead to staging itself. Those to the site, pictures of emails and the addresses the site gives
  to search engines name production: they are written in the code.

Setup, once:

1. A tunnel of its own, as in [Cloudflare Tunnel](#1-cloudflare-tunnel): `cloudflared tunnel create cvkeeper-staging`, then
   `cloudflared tunnel route dns cvkeeper-staging cvkeeper-staging.maxkab.com`. Never use the token of production:
   Cloudflare would send staging a part of the real visitors.
2. **Before the stack starts**, Cloudflare Zero Trust > Access > Applications: a self-hosted application for
   `cvkeeper-staging.maxkab.com` with a policy that allows only your email.
3. On the server, as `deploy`:

   ```bash
   git clone https://github.com/maksimkabanov/cvkeeper.git ~/cvkeeper-staging
   ~/cvkeeper-staging/deploy/setup.sh staging
   ```

   Put the token into `TUNNEL_TOKEN=` of `~/cvkeeper-staging/deploy/.env` and run `setup.sh staging` again. For the deploy
   status, put a `GITHUB_DEPLOY_TOKEN` there too.

What tells the stacks apart, in `.env` (the deployer reads them every round):

| Variable             | Without it                    | Production   | Staging                               |
| -------------------- | ----------------------------- | ------------ | ------------------------------------- |
| `DEPLOY_BRANCH`      | `production`                  | `production` | `main`                                |
| `DEPLOY_ENVIRONMENT` | `production`                  | not set      | `staging`                             |
| `DEPLOY_SITE_URL`    | `https://cvkeeper.maxkab.com` | not set      | `https://cvkeeper-staging.maxkab.com` |
| `COMPOSE_FILE`       | `docker-compose.yml`          | not set      | both compose files                    |

## Releases

The branch `production` names the commit of `main` that production runs. Nothing is ever committed to it, and a ruleset of
GitHub refuses to delete it, to move it back or to move it to a commit whose checks did not pass. To release, look at
staging, then name the commit you saw there, as `main` may have moved on since. Run the workflow **Promote** on the Actions
page, or:

```bash
gh workflow run promote.yml -f commit=<id>
```

The commit staging runs: `ssh deploy@<IP> git -C cvkeeper-staging rev-parse HEAD`. `promote.sh` refuses a commit that is not on `main`, has no images
or is behind what production runs; to go back, set `IMAGE_TAG` ([Day to day](#day-to-day)). GitHub does not let the workflow
push a commit whose workflow files differ from those of every branch. If that stops an older commit, run
`deploy/promote.sh <id>` in your own clone.

- What the next release would bring: `git fetch && git log --oneline origin/production..origin/main`.
- An urgent fix goes through `main` too and brings everything merged since the last release. So release often, and hide
  unfinished work behind a flag.

## Uptime monitoring

The healthchecks of `docker-compose.yml` see the containers from inside the server, so they say nothing when the server is
down, the tunnel is down or Cloudflare cannot reach the server. [UptimeRobot](https://uptimerobot.com) asks the site
from outside every 5 minutes, through Cloudflare and the gateway like a visitor, and sends an email when an address
stops answering and when it answers again. The free plan (50 monitors, 5-minute interval, personal and commercial use)
is enough.

The addresses it asks tell nothing about data and answer with `Cache-Control: no-store`, and Cloudflare does not keep
answers of `/api/` or HTML pages, so a monitor never gets a stored 200 of a server that is down:

| Address | Answers 200 when |
| --- | --- |
| `/en` | the gateway and `web` answer |
| `/workplace/` | `workplace` answers |
| `/api/health` | `api` answers and its database too (503 when the database does not) |
| `/api/auth/health` | the part of `api` for accounts answers |
| `/api/render/health` | `renderer` answers |

A 503 of `/api/health` is not sent to Sentry: the monitor reports it. Should a Cloudflare cache rule for HTML ever be
added, leave `/en` out of it, or the site monitor would see a stored page.

Set up once:

1. Create an account at uptimerobot.com with the email that should get the alerts, and confirm it. That email is the
   first alert contact.
2. Optionally install the UptimeRobot app on the phone and sign in: push alerts are free too. Telegram and Slack are
   not on the free plan.
3. Add the monitors (**New monitor**), all with interval **5 minutes** and the email contact (and the app) ticked:

   | Name | Type | URL | Check |
   | --- | --- | --- | --- |
   | `cvkeeper site` | Keyword | `https://cvkeeper.maxkab.com/en` | alert when keyword `free resume builder` **does not exist** |
   | `cvkeeper workplace` | HTTP(s) | `https://cvkeeper.maxkab.com/workplace/` | any 2xx/3xx is up |
   | `cvkeeper api + database` | HTTP(s) | `https://cvkeeper.maxkab.com/api/health` | any 2xx/3xx is up |
   | `cvkeeper sign-in` | HTTP(s) | `https://cvkeeper.maxkab.com/api/auth/health` | any 2xx/3xx is up |
   | `cvkeeper resumes` | HTTP(s) | `https://cvkeeper.maxkab.com/api/render/health` | any 2xx/3xx is up |

   The keyword is from the home page's title: if the title changes, change the keyword. It catches a page of
   Cloudflare's or an error page that is sent with 200.
4. Optionally **Status pages > New status page** with these monitors, to give visitors a link. The free one has no
   custom domain or design. It shows only the names of the monitors, so keep them as plain as above.
5. Check that alerts arrive: stop one service for a little over 5 minutes with `docker compose stop renderer` (in
   `~/cvkeeper-deploy/deploy`), wait for the email, then `docker compose start renderer` and wait for the second.

During a deploy the old container answers until the new one is healthy, so a deploy does not set the monitors off. A
server that restarts does, and should.

## Off-site backups

`deploy/backups/` is on the same disk as the database. The `offsite` service (`deploy/offsite`) therefore copies the
newest dump of each database to S3 storage, encrypted with [age](https://age-encryption.org): `daily/` holds every day,
`monthly/` the first copy of each month. The server has only the public key, so neither it nor the storage can read
the copies. **Without the private key nobody can, so keep it in a password manager, not on the server.**

Every hour the service checks that a dump younger than 26 hours is complete and stored, and only then calls the
monitor. When the calls stop, whatever the reason (no dump, no upload, the server is off), the monitor sends an email.

Set up once:

1. Cloudflare dashboard > R2 > Create bucket: `cvkeeper-backups`, location **Specify jurisdiction: European Union**.
2. In the bucket's settings add:
   - Object lifecycle rules: delete objects with the prefix `daily/` after 35 days, and with `monthly/` after 180 days.
     The privacy policy promises that deleted data leaves the backups within 6 months, so do not go above that.
   - A bucket lock rule for all objects, 30 days: not even the server's token can then delete or replace a fresh copy.
3. R2 > Manage API tokens > Create: **Object Read & Write**, only for this bucket.
4. At [healthchecks.io](https://healthchecks.io) add a check with period **1 hour** and grace time **6 hours**.
5. Make the key pair, in a terminal of your own:

   ```bash
   docker run --rm ghcr.io/maksimkabanov/cvkeeper-offsite:main age-keygen
   ```

   Save all of it in the password manager. The `age1...` line is the public key.
6. Put the values into `deploy/.env`:

   ```bash
   OFFSITE_S3_ENDPOINT=https://<account id>.eu.r2.cloudflarestorage.com
   OFFSITE_S3_BUCKET=cvkeeper-backups
   OFFSITE_S3_ACCESS_KEY_ID=...
   OFFSITE_S3_SECRET_ACCESS_KEY=...
   OFFSITE_AGE_RECIPIENT=age1...
   OFFSITE_PING_URL=https://hc-ping.com/<uuid>
   ```

7. The deployer applies them within a minute. Then `docker compose logs offsite`: four lines say `stored`.
8. Run the check below.

**Check that the copies can be restored**, after the setup and every few months. It restores the newest ones into a
throwaway database in memory, asks for the private key without storing it, and prints row counts:

```bash
./restore-check.sh
```

**When the server is lost:** set the stack up on a new machine (`setup.sh`; new secrets are fine, users only sign in
again), with the `OFFSITE_*` values of a token for the old bucket. Then fetch a copy of each database, paste the private
key when `age` waits for it and press Ctrl-D, and restore the file as under [Day to day](#day-to-day):

```bash
docker compose exec -T offsite offsite cat "$(docker compose exec -T offsite offsite latest cvkeeper_api)" > api.age
```

```bash
IMAGE_TAG=main docker compose run --rm --no-deps -T -v "$PWD:/work:ro" offsite age -d -i - /work/api.age > api.sql.gz
```

## Roles of the database

`api` signs in to Postgres with a role of its own, `cvkeeper_api`, which owns its database and nothing else. The superuser
(`POSTGRES_USER`) is for the dumps and for the commands below. `setup.sh` makes the role of a new stack.

**A stack from before the role** stays on its old version, as its `.env` lacks `API_DB_PASSWORD`. Run this once in its `deploy`
folder, with `origin/main` for staging and `origin/production` for production:

```bash
git checkout origin/production -- db-roles.sh ../db-roles.sql && ./db-roles.sh
```

It makes the role, hands it what is in the database and writes the password into `.env`; the deployer goes on within a
minute. If it says `lock timeout`, run it again. Afterwards keep a new copy of `.env` somewhere safe.

## Day to day

Run these in `~/cvkeeper-deploy/deploy`:

- Status: `docker compose ps`; logs: `docker compose logs -f <service>`.
- Roll back: set `IMAGE_TAG=sha-<commit>` in `.env`; the deployer applies it within a minute. A stack set up after
  2026-12-27 cannot go back to a commit before the squash of the migrations (03ae1682 and older). While it is set the
  checkout follows its branch without waiting for images. Remove it to follow the branch again. After each deploy the deployer
  removes our images that no container uses and that are older than 7 days, or than one day once 75% of the disk is used; a rollback to an older commit pulls its
  images from GHCR again.
- Change a setting: edit `.env`; the deployer applies it within a minute to the services that use it.
- **Do not run `docker compose up` for the other services by hand**, not even for one of them: it recreates
  `postgres` and `mail` too, as the host's version of compose hashes their configuration differently from the
  deployer's, and the database is then away for some seconds. For an app service it stops with
  `only-the-deployer-starts-this: not found` before it changes anything; do not get around that by setting `IMAGE_TAG`.
  Nothing stops `up` for `postgres`, `mail` or another service with an image of others. To start what you stopped, use
  `docker compose start`.
- <a id="updating-the-images-of-others"></a>**Updating the images of others** (Postgres, Postfix, `cloudflared`, ...):
  they are pinned by digest, so security fixes come only when you change them in `docker-compose.yml` in a PR; look
  once a month. `docker buildx imagetools inspect postgres:16-alpine` prints the digest of the newest one. Merging it
  recreates the service: for `postgres` and `mail` that is an outage of some seconds, so pick a quiet hour. Never change
  the major version of Postgres this way: its data needs a dump and a restore.
- After a change to the `deployer` service itself: `docker compose up -d --no-deps deployer` (it never recreates itself).
  A change to `deployer.sh` needs nothing: the deployer restarts the script once its checkout has the new version.
- Restore a dump, e.g. of the api database. It goes into an empty database, so the current one is dropped: make sure
  the dump is good first (`deploy/restore-check.sh` does that for an off-site copy). `db-roles.sh` gives the new database to
  the role of `api` again, which a dump does not.

  ```bash
  docker compose stop deployer api backup
  docker compose exec -T postgres dropdb -U cvkeeper --force cvkeeper_api
  docker compose exec -T postgres createdb -U cvkeeper cvkeeper_api
  gunzip -c backups/last/cvkeeper_api-latest.sql.gz | docker compose exec -T postgres psql -U cvkeeper -d cvkeeper_api -v ON_ERROR_STOP=1
  ./db-roles.sh
  docker compose start backup api deployer
  ```

  A dump from before the squash of the migrations on 2026-12-27 does not know `0_baseline`, so `api` would stop at a
  collation that already exists. Before the last line above, finish the old migrations with the last image that has them,
  then mark the baseline as applied ([details](../docs/development.md#before-the-baseline)):

  ```bash
  IMAGE_TAG=sha-03ae1682a435a3bafe57b6f5d4bb48b3db70d723 docker compose run --rm --no-deps -T api node_modules/.bin/prisma migrate deploy
  IMAGE_TAG=main docker compose run --rm --no-deps -T api node_modules/.bin/prisma migrate resolve --applied 0_baseline
  ```

  The old migrations drop what later versions no longer keep. A dump from before `20261227200000_accounts` holds no accounts,
  and the dumps of `cvkeeper_auth` that did are deleted.

  A dump also brings back the accounts deleted after it was made. Save their ids from the api database **before**
  restoring (if that database is lost, so are the ids):

  ```bash
  docker compose exec -T postgres psql -U cvkeeper -d cvkeeper_api -Atc 'SELECT id FROM "User" WHERE "deletedAt" IS NOT NULL' > deleted-users.txt
  ```

  After restoring, delete them again with all their data (without the email hash that would carry their limits over to
  a new account). It is safe to repeat:

  ```bash
  docker compose exec -T api node dist/delete-accounts-again.js < deleted-users.txt
  ```

- Make an account an admin, who can open the list of accounts at `/workplace/admin/users`, the links that invite
  to a plan at `/workplace/admin/plan-invitations`, the requests for paid plans at `/workplace/admin/plan-requests` and
  what users wrote with the feedback button at `/workplace/admin/feedback` (all in the menu, which only an admin gets). The role is read on every request, so `'USER'` takes it away at once.

  ```bash
  docker compose exec -T postgres psql -U cvkeeper -d cvkeeper_api -c "UPDATE \"Account\" SET role = 'ADMIN' WHERE email = 'you@example.com'"
  ```
