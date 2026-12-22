# gateway

The only entry point of cvkeeper. Nginx sends each request to its service by path.

| Path | Goes to |
| --- | --- |
| `/api/auth/*` | [`auth`](../auth/README.md) |
| `/api/render/*` | [`renderer`](../renderer/README.md), except the PDF route, which only `api` may call |
| `/api/*` | [`api`](../api/README.md) |
| `/workplace/*`, `/<locale>/workplace/*` | [`workplace`](../workplace/README.md) |
| everything else | [`web`](../web/README.md) |

It also adds the security headers, limits the size of a request and keeps error pages out of caches. During a deploy it
retries a request on the other container if the first one has stopped.

`nginx.conf` is for the Docker stack, `nginx.dev.conf` for local development, where `pnpm dev` starts it on port 8000.
