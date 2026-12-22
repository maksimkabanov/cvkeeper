# 15. Monitoring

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
