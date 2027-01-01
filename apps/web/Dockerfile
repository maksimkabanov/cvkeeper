# Web image: the Next.js site served by `next start` on port 3000.
# Build from the repository root: docker build -f apps/web/Dockerfile .

# 1. Cut the monorepo down to web and the packages it uses.
FROM node:22-bookworm-slim AS pruner
WORKDIR /app
COPY . .
RUN npx --yes turbo@2.10.8 prune web --docker

# 2. Install everything and build web with its packages.
FROM node:22-bookworm-slim AS builder
RUN corepack enable
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=pruner /app/out/json/ .
RUN pnpm install --frozen-lockfile
COPY --from=pruner /app/out/full/ .
# The number of the last merged pull request, which reports of errors name; CI passes it.
ARG NEXT_PUBLIC_APP_VERSION=
ENV NEXT_PUBLIC_APP_VERSION=$NEXT_PUBLIC_APP_VERSION
# pnpm, not turbo: the root turbo.json names packages the pruned repo lacks.
RUN pnpm --filter "web..." run build
# The source maps are for Sentry only: nobody may download them, so they go no further than the stage `maps`.
RUN cp -r apps/web/.next/static/chunks /maps && find apps/web/.next -name "*.map" -delete

# The scripts with their maps, which CI takes out with `--target maps` and uploads to Sentry. Not a part of the image.
FROM scratch AS maps
COPY --from=builder /maps /

# 3. Production dependencies and the build output.
FROM node:22-bookworm-slim AS runner
RUN corepack enable
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000
COPY --from=pruner /app/out/json/ .
RUN pnpm install --prod --frozen-lockfile \
 && rm -rf /root/.cache /root/.local/share/pnpm
COPY --from=builder /app/apps/web/next.config.mjs apps/web/
COPY --from=builder --chown=node:node /app/apps/web/.next apps/web/.next

USER node
WORKDIR /app/apps/web
EXPOSE 3000
CMD ["node_modules/.bin/next", "start"]
