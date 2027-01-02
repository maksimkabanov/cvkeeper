# Gateway

- `nginx.conf` is for the Docker stack, `nginx.dev.conf` for local development: change a route in both. `/api/render/pdf`,
  `/api/render/shared` and `/api/render/card` get a 404, as only `api` calls them.
- In `nginx.conf` name an upstream through a variable (`set $web_upstream http://web:3000;`), or the new IP address of a recreated
  container is not picked up.
- `client_max_body_size` (1 MB) must match `REQUEST_BODY_LIMIT` of `api` and `renderer`; `/api/resume-import` and
  `/api/company/uploads` have their own. The rate limits of `api` rely on `X-Forwarded-For`.
- The Docker stack's gateway adds the security headers (HSTS, `nosniff`, `frame-ancestors 'self'`) to every answer. An
  `add_header` inside a `location` drops them there: repeat them or set the header in the app. It also sends every 4xx
  and 5xx with `Cache-Control: no-store`, as Cloudflare would keep a 404 of Next.js for a year.
- Left uncached on purpose: profiles and lists (another tab or device may have changed them), previews (cheap, and
  different after every edit) and PDFs (they would put resume data in one more place).
- Staging runs the image of production, so its orange mark is added by the gateway: `STAGING_MARK=true` makes
  `mark-staging.sh` put `staging/*.conf` where `nginx.conf` includes them. Add no mark or check of the address to the apps.
  A new location that serves pages needs the include of `pages*.conf`.
