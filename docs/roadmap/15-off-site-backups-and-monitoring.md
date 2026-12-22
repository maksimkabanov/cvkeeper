# 15. Off-site backups and monitoring

- **Off-site copies are built but off.** The `offsite` service logs `not configured` in production, so our dumps lie on the
  same disk as the database; the only other copy is Contabo's daily copy of the whole server, kept for 10 days in the
  same account. Decided: that is enough for the post, and R2 follows right after it, as the privacy policy already
  names Cloudflare as the storage of our backups. Activate R2 in Cloudflare (by hand, it is a paid plan with a free
  tier), set up the bucket, the key pair and Healthchecks.io, then run `deploy/restore-check.sh` on the server
  (`deploy/README.md`, Off-site backups).
- **Errors:** upload the source maps of the workplace from CI (needs `SENTRY_AUTH_TOKEN`), as minified calls are hard to
  read. Errors of `web` are not reported yet.
- **Tracing (later, once there are real users):** to find slow requests, mostly PDF printing in `renderer`, resume
  import through the model and heavy reads; writes are unlikely to be slow. Decided:
  - instrument with OpenTelemetry, not the Sentry SDK, and export over OTLP to Sentry, which ingests OTLP traces. Moving
    to a backend of our own (Grafana Tempo, Jaeger, SigNoz) is then a change of `OTEL_EXPORTER_OTLP_ENDPOINT`, not of
    code. Self-hosted Sentry is too heavy for the server;
  - spans keep only allowed attributes (route pattern, method, status, duration, codes), the way `describe-error.ts`
    does for errors: auto-instrumentation records full URLs, SQL and headers, which can hold resume content;
  - the free Developer plan (5M spans a month) is enough at this stage; Sentry does not take OTLP metrics.
- **Load of the server** (CPU, memory, disk of the containers) is not Sentry's job: `docker stats` for now, Netdata or
  Prometheus with cAdvisor and Grafana if history is needed.
