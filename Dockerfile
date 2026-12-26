# syntax=docker/dockerfile:1.7
FROM node:22-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates postgresql-client && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS deps
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci

# Source + dependencies, no Next.js build: used to run migrations and the first-run seed
# before the site is built (the build reads the database to pre-render pages).
FROM deps AS tools
COPY . .
RUN npx prisma generate

FROM tools AS build
# Your public address, baked into canonical URLs, sitemaps and social previews of pre-rendered pages.
ARG APP_URL=http://localhost:3000
ENV APP_URL=$APP_URL
# The database URL arrives as a BuildKit secret: used during the build, never stored in the image.
RUN --mount=type=secret,id=database_url \
    DATABASE_URL="$(cat /run/secrets/database_url 2>/dev/null || true)" npx next build

FROM base AS runtime
ENV NODE_ENV=production
RUN useradd --system --uid 1001 runspec
COPY --from=build --chown=runspec /app /app
# Runner and admin photo uploads live here; mount a volume on it so they survive rebuilds.
RUN mkdir -p /app/public/uploads /app/.next/cache && chown -R runspec /app/public/uploads /app/.next/cache
USER runspec
EXPOSE 3000
# Web:    docker run … imarunner-app            (default)
# Worker: docker run … imarunner-app npm run worker
CMD ["npx", "next", "start", "-p", "3000"]
