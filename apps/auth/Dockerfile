# auth image. Build from the repository root: docker build -f apps/auth/Dockerfile .
# On start it applies pending Prisma migrations to DATABASE_URL, then serves on port 3001.

# 1. Cut the monorepo down to auth and the packages it uses.
FROM node:22-bookworm-slim AS pruner
WORKDIR /app
COPY . .
RUN npx --yes turbo@2.10.8 prune auth --docker

# 2. Install everything and build auth with its packages.
FROM node:22-bookworm-slim AS builder
RUN corepack enable
WORKDIR /app
COPY --from=pruner /app/out/json/ .
RUN pnpm install --frozen-lockfile
COPY --from=pruner /app/out/full/ .
# pnpm, not turbo: the root turbo.json names packages the pruned repo lacks.
RUN pnpm --filter "auth..." run build

# 3. Production dependencies (the Prisma CLI among them), the build output and the migrations.
FROM node:22-bookworm-slim AS runner
# Prisma's schema engine, which applies migrations, needs OpenSSL.
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl \
 && rm -rf /var/lib/apt/lists/*
RUN corepack enable
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3001
COPY --from=pruner /app/out/json/ .
RUN pnpm install --prod --frozen-lockfile \
 && rm -rf /root/.cache /root/.local/share/pnpm
COPY --from=builder /app/packages/common-auth/dist packages/common-auth/dist
COPY --from=builder /app/packages/error-reporting/dist packages/error-reporting/dist
COPY --from=builder /app/apps/auth/dist apps/auth/dist
COPY --from=pruner /app/out/full/apps/auth/schema.prisma /app/out/full/apps/auth/prisma.config.ts apps/auth/
COPY --from=pruner /app/out/full/apps/auth/migrations apps/auth/migrations

USER node
WORKDIR /app/apps/auth
EXPOSE 3001
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && exec node dist/main.js"]
