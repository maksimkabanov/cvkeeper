# 29. Staging and releases by command

Today every merge into `main` goes live by itself. A staging stack takes over that role, and production changes only on
command.

```
PR -> main -> CI builds the sha-<commit> images -> staging follows main by itself
                                                        |  looked at, fine
                               promote (a command) -> branch production -> production
```

- **`production` is a pointer, not a line of work.** It names the commit of `main` that production runs, moves only by
  fast-forward and never gets commits of its own. A merge into it by hand would make a commit without images.
- **Images are not built again:** production gets the same `sha-<commit>` images that were looked at on staging.
- **Promoting is a workflow run by hand** (`promote.yml`): it takes a commit, the latest of `main` by default,
  checks that it is on `main` and that all its images are in GHCR, and moves the branch.
- **`deployer.sh` gets the branch and the name of the GitHub environment and its address from `.env`.**
- **Staging runs on the same server**: production takes about 0.6 of its 8 GB. It gets limits of CPU and memory, as
  printing uses whole cores.
- **It shares nothing with production:** its own checkout, compose project, database, keys and Cloudflare Tunnel. With
  the tunnel token of production, Cloudflare would send it a part of the real visitors.
- `cvkeeper-staging.maxkab.com`, closed with Cloudflare Access. The free certificate of Cloudflare does not cover
  `staging.cvkeeper.maxkab.com`.
- Mail goes to Mailpit. The data is made up, never a copy of production, so there are no backups. Its error reports, if
  any, go to a Sentry project of their own.

What changes in the work:

- **A release is a promotion, not a merge.** A migration may drop a column only once the code that does not use it
  runs in production. The rule in `deploy/AGENTS.md` must say so.
- An urgent fix goes through `main` too, with everything merged since the last promotion. So promote often, and hide
  unfinished work behind a flag.
- Rolling back stays as it is (`IMAGE_TAG` in `.env`).

Steps. Staging starts before production changes, so that production never depends on a scheme nobody has tried:

1. Done: the settings of `deployer.sh`, `docker-compose.staging.yml`, `promote.sh` with its workflow, tests and
   documentation (`deploy/README.md`, Staging and Releases). Production keeps following `main`.
2. Start staging on the server. The tunnel and the Access rule are made by hand in Cloudflare.
3. Create `production` at the commit that runs, protect it, and point production at it with `DEPLOY_BRANCH`. Then update
   the rule about migrations in `deploy/AGENTS.md` and "How a change reaches production" in `deploy/README.md`.
