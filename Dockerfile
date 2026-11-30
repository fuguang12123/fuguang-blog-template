# syntax=docker/dockerfile:1

# ---------- build ----------
FROM node:22-bookworm-slim AS build
WORKDIR /app
# In mainland China: docker compose build --build-arg NPM_REGISTRY=https://registry.npmmirror.com
ARG NPM_REGISTRY=https://registry.npmjs.org
ENV NUXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm config set registry "$NPM_REGISTRY" && npm ci --ignore-scripts --no-audit --no-fund
COPY nuxt.config.ts tsconfig.json ./
COPY app ./app
COPY public ./public
COPY server ./server
COPY shared ./shared
RUN npm run build

# ---------- run ----------
FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    NUXT_MEDIA_DIR=/data/media
COPY --from=build --chown=node:node /app/.output ./.output
# Migrations are applied automatically on start-up.
COPY --from=build --chown=node:node /app/server/database/migrations ./server/database/migrations
RUN mkdir -p /data/media && chown -R node:node /data
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>r.json()).then(j=>process.exit(j.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", ".output/server/index.mjs"]
