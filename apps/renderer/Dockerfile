# Renderer image with headless Chromium for PDF printing.
# Build from the repository root: docker build -f apps/renderer/Dockerfile .

# 1. Cut the monorepo down to the renderer and the packages it uses.
FROM node:22-bookworm-slim AS pruner
WORKDIR /app
COPY . .
RUN npx --yes turbo@2.10.8 prune renderer --docker

# 2. Install everything and build the renderer with its packages.
FROM node:22-bookworm-slim AS builder
RUN corepack enable
WORKDIR /app
COPY --from=pruner /app/out/json/ .
RUN pnpm install --frozen-lockfile
COPY --from=pruner /app/out/full/ .
# pnpm, not turbo: the root turbo.json names packages the pruned repo lacks.
RUN pnpm --filter "renderer..." run build

# 3. Production dependencies, the build output and Chromium.
FROM node:22-bookworm-slim AS runner
RUN corepack enable
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3004 \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
COPY --from=pruner /app/out/json/ .
RUN pnpm install --prod --frozen-lockfile \
 && pnpm --filter renderer exec playwright-core install --with-deps chromium-headless-shell \
 && rm -rf /var/lib/apt/lists/* /root/.cache /root/.local/share/pnpm
COPY --from=builder /app/packages/common-auth/dist packages/common-auth/dist
COPY --from=builder /app/packages/error-reporting/dist packages/error-reporting/dist
COPY --from=builder /app/packages/resume-paginator/dist packages/resume-paginator/dist
COPY --from=builder /app/apps/renderer/dist apps/renderer/dist

USER node
EXPOSE 3004
CMD ["node", "apps/renderer/dist/main.js"]
