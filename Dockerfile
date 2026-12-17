# ==============================================================================
# CHEMVERSE VN — PRODUCTION MULTI-STAGE DOCKERFILE (Next.js 15 Standalone)
# Tối ưu layer caching, giảm image size, và chạy dưới non-root user (least privilege).
# ==============================================================================

FROM node:24-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl

# 1. Cài đặt dependencies dựa trên lockfile để đảm bảo reproducible build
FROM base AS deps
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci

# 2. Sinh Prisma Client và build Next.js standalone
FROM base AS builder
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# 3. Migrator & Seed stage (mang đầy đủ node_modules với pinned prisma + tsx, prisma/, scripts/)
FROM base AS migrator
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY prisma ./prisma
COPY scripts ./scripts

# 4. Runtime image tối giản (chỉ mang standalone bundle + Prisma runtime, non-root nextjs)
FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma

USER nextjs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "server.js"]
