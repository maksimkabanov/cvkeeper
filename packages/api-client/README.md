# @repo/api-client

Typed client for the backend, used by the frontends. It is generated from the OpenAPI documents of `api`, `auth` and
`renderer`, so a changed endpoint shows up as a type error.

The one part written by hand is `refresh-on-unauthorized`. On a 401 it refreshes the session once and repeats the request.
A refresh token works only once, so browser tabs take turns through a Web Lock.

```bash
pnpm api:generate                      # after a change of a controller or a DTO
pnpm --filter @repo/api-client test
```
