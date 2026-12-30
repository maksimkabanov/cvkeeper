# api image. Build from the repository root: docker build -f apps/api/Dockerfile .
# On start it applies pending Prisma migrations to DATABASE_URL, then serves on port 3002.

# 1. Cut the monorepo down to api and the packages it uses.
FROM node:22-bookworm-slim AS pruner
WORKDIR /app
COPY . .
RUN npx --yes turbo@2.10.8 prune api --docker

# 2. Install everything and build api with its packages.
FROM node:22-bookworm-slim AS builder
RUN corepack enable
WORKDIR /app
COPY --from=pruner /app/out/json/ .
RUN pnpm install --frozen-lockfile
COPY --from=pruner /app/out/full/ .
# pnpm, not turbo: the root turbo.json names packages the pruned repo lacks.
RUN pnpm --filter "api..." run build

# 3. Production dependencies (the Prisma CLI among them), the build output and the migrations.
FROM node:22-bookworm-slim AS runner
# Prisma's schema engine, which applies migrations, needs OpenSSL.
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl \
 && rm -rf /var/lib/apt/lists/*
RUN corepack enable
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3002
COPY --from=pruner /app/out/json/ .
RUN pnpm install --prod --frozen-lockfile \
 && rm -rf /root/.cache /root/.local/share/pnpm
COPY --from=builder /app/packages/common-auth/dist packages/common-auth/dist
COPY --from=builder /app/packages/error-reporting/dist packages/error-reporting/dist
COPY --from=builder /app/packages/same-person/dist packages/same-person/dist
COPY --from=builder /app/apps/api/dist apps/api/dist
COPY --from=pruner /app/out/full/apps/api/schema.prisma /app/out/full/apps/api/prisma.config.ts apps/api/
COPY --from=pruner /app/out/full/apps/api/migrations apps/api/migrations

USER node
WORKDIR /app/apps/api
EXPOSE 3002
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && exec node dist/main.js"]
