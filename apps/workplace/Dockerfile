# Workplace image: the built Vite app served by nginx under /workplace/.
# Build from the repository root: docker build -f apps/workplace/Dockerfile .

# 1. Cut the monorepo down to workplace and the packages it uses.
FROM node:22-bookworm-slim AS pruner
WORKDIR /app
COPY . .
RUN npx --yes turbo@2.10.8 prune workplace --docker

# 2. Install everything and build workplace with its packages.
FROM node:22-bookworm-slim AS builder
RUN corepack enable
WORKDIR /app
COPY --from=pruner /app/out/json/ .
RUN pnpm install --frozen-lockfile
COPY --from=pruner /app/out/full/ .
# The number of the last merged pull request, shown at the bottom of the app; CI passes it.
ARG VITE_APP_VERSION=
ENV VITE_APP_VERSION=$VITE_APP_VERSION
# pnpm, not turbo: the root turbo.json names packages the pruned repo lacks.
RUN pnpm --filter "workplace..." run build
# The source maps are for Sentry only: nobody may download them, so they go no further than the stage `maps`.
RUN cp -r apps/workplace/dist/assets /maps && find apps/workplace/dist -name "*.map" -delete

# The scripts with their maps, which CI takes out with `--target maps` and uploads to Sentry. Not a part of the image.
FROM scratch AS maps
COPY --from=builder /maps /

# 3. Static files only; nginx answers every app route with index.html.
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runner
COPY apps/workplace/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/workplace/dist /usr/share/nginx/html/workplace
EXPOSE 8080
