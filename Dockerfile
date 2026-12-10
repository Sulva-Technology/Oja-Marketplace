# syntax=docker/dockerfile:1.7
# Oja buyer marketplace: multi-stage build -> small non-root runtime (Next.js standalone output).
# Build:  docker build -t oja-marketplace --build-arg NEXT_PUBLIC_WORKER_PORTAL_URL=... --build-arg NEXT_PUBLIC_LANDING_URL=... --build-arg NEXT_PUBLIC_SUPPORT_EMAIL=... .
# Run:    docker run -p 3000:3000 -e OJA_API_URL=http://api:3001/api/v1 oja-marketplace

FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-bookworm-slim AS build
WORKDIR /app
ARG NEXT_PUBLIC_WORKER_PORTAL_URL
ARG NEXT_PUBLIC_LANDING_URL
ARG NEXT_PUBLIC_SUPPORT_EMAIL
ENV NEXT_TELEMETRY_DISABLED=1
# Build-time placeholder only: next.config refuses a production build without it. The real value is read at RUNTIME.
ENV OJA_API_URL=http://api.invalid/api/v1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN mkdir -p public && npm run build

FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends tini curl && rm -rf /var/lib/apt/lists/*
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD curl -fsS "http://127.0.0.1:${PORT}/" -o /dev/null || exit 1
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "server.js"]
