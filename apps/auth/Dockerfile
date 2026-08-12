# ==========================================
# STAGE 1: Prune (Изоляция сервиса auth)
# ==========================================
FROM node:20-alpine AS builder
RUN apk add --no-cache libc6-compat
RUN npm install -g pnpm turbo

WORKDIR /app
COPY . .

# Вырезаем из монорепо только сервис auth и его локальные зависимости
RUN turbo prune --scope=auth --docker

# ==========================================
# STAGE 2: Build (Установка и сборка)
# ==========================================
FROM node:20-alpine AS installer
RUN apk add --no-cache libc6-compat
RUN npm install -g pnpm

WORKDIR /app

# Сначала копируем json-файлы и pnpm-lock для эффективного кэширования слоев
COPY --from=builder /app/out/json/ .
COPY --from=builder /app/out/pnpm-lock.yaml ./pnpm-lock.yaml

# Устанавливаем зависимости
RUN pnpm install --frozen-lockfile

# Копируем исходный код
COPY --from=builder /app/out/full/ .

# Генерация Prisma Client (если используется @repo/database)
RUN pnpm --filter @repo/database exec prisma generate

# Собираем сервис auth
RUN pnpm --filter auth build

# ==========================================
# STAGE 3: Runner (Продакшен запуск)
# ==========================================
FROM node:20-alpine AS runner
WORKDIR /app

# Создаем не-root пользователя для безопасности
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nestjs
USER nestjs

# Копируем только скомпилированные файлы и node_modules
COPY --from=installer --chown=nestjs:nestjs /app .

ENV NODE_ENV=production
EXPOSE 3000

# Запускаем скомпилированный NestJS
CMD ["node", "apps/auth/dist/main.js"]