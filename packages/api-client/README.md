# @repo/api-client

Typed client for the backend, used by the frontends. It is generated from the OpenAPI documents of `api` and
`renderer` by `generate-client.mjs`, so a changed endpoint shows up as a type error.

Written by hand are `core` (what sends a request, with axios), `shared-resume`, `shared-resume-ahead` and `wait-notice` (opening a shared resume and waiting for a turn
when the service is busy), `site-counts` (counting visits) and `refresh-on-unauthorized`. On a 401 the last one refreshes the
session once and repeats the request.
A refresh token works only once, so browser tabs take turns through a Web Lock.

```bash
pnpm api:generate                      # after a change of a controller or a DTO
pnpm --filter @repo/api-client test
```
