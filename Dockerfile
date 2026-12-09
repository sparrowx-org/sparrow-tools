# ---- 1. 安装依赖 -------------------------------------------------------------
FROM node:24-bookworm-slim AS deps
WORKDIR /app
ARG NPM_REGISTRY=""
RUN npm install -g pnpm@12.6.0 \
 && if [ -n "$NPM_REGISTRY" ]; then npm config set registry "$NPM_REGISTRY"; fi
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# better-sqlite3 13 自带 linux-x64 预编译产物，无需运行 install scripts。
RUN pnpm install --frozen-lockfile --ignore-scripts

# ---- 2. 构建（生成插件产物 + standalone） ----------------------------------
FROM node:24-bookworm-slim AS builder
WORKDIR /app
RUN npm install -g pnpm@12.6.0
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm build

# ---- 3. 运行 ----------------------------------------------------------------
FROM node:24-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1
RUN groupadd -g 10001 app \
 && useradd -u 10001 -g app -m app \
 && mkdir -p /data \
 && chown -R app:app /data

COPY --from=builder --chown=app:app /app/.next/standalone ./
COPY --from=builder --chown=app:app /app/.next/static ./.next/static
COPY --from=builder --chown=app:app /app/public ./public

USER app
ENV PORT=8080 \
    DATA_DIR=/data \
    TZ=Asia/Shanghai \
    HOSTNAME=0.0.0.0
VOLUME ["/data"]
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8080/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["node", "server.js"]
