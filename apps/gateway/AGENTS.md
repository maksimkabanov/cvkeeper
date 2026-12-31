# Gateway

Repository-wide rules are in the root `AGENTS.md`.

- Nginx routes `/api/render/*` to `renderer` (except
  `/api/render/pdf`, `/api/render/shared` and `/api/render/card`, which get a 404: only `api` calls them), `/api/*` to the `api` service,
  `/workplace/*` and `/<locale>/workplace/*` to `workplace` and the rest to `web`. The Docker stack's gateway
  (`apps/gateway/nginx.conf`) reaches them by compose service name, always through a variable in `proxy_pass` (`set $web_upstream http://web:3000;`) with Docker's `resolver 127.0.0.11`, so a recreated container's new IP is picked up without restarting the gateway; `nginx.dev.conf` by `127.0.0.1` ports. Its `client_max_body_size` (1 MB) must match `REQUEST_BODY_LIMIT` of `api` and `renderer` (`/api/resume-import` and `/api/company/uploads` have their own, larger one), and it must pass `X-Forwarded-For` (`proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for`), which the rate limits of `api` rely on.
- The Docker stack's gateway adds the security headers (HSTS, `nosniff`, `frame-ancestors 'self'`) to every answer. An
  `add_header` inside a `location` drops them there: repeat them or set the header in the app. It also sends every 4xx
  and 5xx with `Cache-Control: no-store`, as Cloudflare would keep a 404 of Next.js for a year.
- Left uncached on purpose: profiles and lists (another tab or device may have changed them), previews (cheap, and
  different after every edit) and PDFs (they would put resume data in one more place).
- Staging runs the image of production, so its orange mark is added by the gateway: `STAGING_MARK=true` makes
  `mark-staging.sh` put `staging/*.conf` where `nginx.conf` includes them. Add no mark or check of the address to the apps.
  A new location that serves pages needs the include of `pages*.conf`.
