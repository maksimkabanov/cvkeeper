# 29. Staging and releases by command

The code is ready and described in `deploy/README.md` (Staging, Releases); what is left is to put it to use. Today every
merge into `main` goes live by itself. A staging stack takes over that role, and production changes only on command.

```
PR -> main -> CI builds the sha-<commit> images -> staging follows main by itself
                                                        |  looked at, fine
                               promote (a command) -> branch production -> production
```

- **`production` is a pointer, not a line of work.** It names the commit of `main` that production runs, moves only by
  fast-forward and never gets commits of its own. A merge into it by hand would make a commit without images.
- **Images are not built again:** production gets the same `sha-<commit>` images that were looked at on staging.
- **It shares nothing with production:** its own checkout, compose project, database, keys and Cloudflare Tunnel. With
  the tunnel token of production, Cloudflare would send it a part of the real visitors.
- Its address is `cvkeeper-staging.maxkab.com`, as the free certificate of Cloudflare does not cover
  `staging.cvkeeper.maxkab.com`. Its error reports, if any, go to a Sentry project of their own.

What changes in the work:

- **A release is a promotion, not a merge.** A migration may drop a column only once the code that does not use it
  runs in production. The rule in `deploy/AGENTS.md` must say so.
- An urgent fix goes through `main` too, with everything merged since the last promotion. So promote often, and hide
  unfinished work behind a flag.
- Rolling back stays as it is (`IMAGE_TAG` in `.env`).

Steps. Staging starts before production changes, so that production never depends on a scheme nobody has tried:

1. Start staging on the server. The tunnel and the Access rule are made by hand in Cloudflare.
2. Create `production` at the commit that runs, protect it, and point production at it with `DEPLOY_BRANCH`. Then update
   the rule about migrations in `deploy/AGENTS.md` and "How a change reaches production" in `deploy/README.md`.
