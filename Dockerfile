# syntax=docker/dockerfile:1

# ------------------------------------------------------------
# Stage 1: Build SvelteKit (adapter-node)
# ------------------------------------------------------------
FROM node:22-alpine AS builder

WORKDIR /app

# Copy lockfile first for optimal layer caching
COPY package.json package-lock.json ./
RUN npm ci

# Copy source code and build production bundle
COPY . .
RUN npm run build && npm prune --omit=dev

# ------------------------------------------------------------
# Stage 2: Minimal production runtime
# ------------------------------------------------------------
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3479 \
    BODY_SIZE_LIMIT=30M

# Copy built app and production dependencies only
COPY --from=builder --chown=node:node /app/build ./build
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/package.json ./package.json

# Prepare writable directories for mounted local docs & uploads
RUN mkdir -p /app/content /app/static/files /app/static/images \
    && chown -R node:node /app/content /app/static

USER node

EXPOSE 3479

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3479) + '/').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "build"]
