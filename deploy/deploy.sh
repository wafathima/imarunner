#!/usr/bin/env bash
# Build and (re)start the site. Safe to run again for every update: ./deploy/deploy.sh
# First run on an empty database adds the catalogue and your admin account (or restore a backup instead, see docs/VPS.md).
set -euo pipefail
cd "$(dirname "$0")/.."
C="docker compose -f docker-compose.prod.yml"
[ -f .env ] || { echo "No .env yet: run bash deploy/init-env.sh first"; exit 1; }
if [ -d .git ] && [ "${SKIP_PULL:-0}" != "1" ]; then echo "==> Pulling latest code"; git pull --ff-only; fi
echo "==> Building the tools image (migrations and seed)"
$C build migrate
echo "==> Starting the database and running migrations"
$C up -d postgres redis
$C run --rm migrate
if [ "$($C exec -T postgres psql -U runspec -d runspec -Atc 'select count(*) from shoe_generations' 2>/dev/null || echo 0)" = "0" ]; then
  echo "==> Empty database: adding the catalogue and admin account"
  $C run --rm migrate npx tsx prisma/seed.ts
fi
echo "==> Building the site (5-10 minutes the first time)"
set -a; . ./.env; set +a
BUILD_DATABASE_URL="postgresql://runspec:${POSTGRES_PASSWORD}@127.0.0.1:5432/runspec" $C build web
echo "==> Starting the site"
$C up -d --remove-orphans
echo -n "==> Waiting for the site to be healthy"
for i in $(seq 1 40); do
  if [ "$($C ps web --format '{{.Health}}' 2>/dev/null)" = "healthy" ]; then echo " ok"; break; fi
  echo -n "."; sleep 3
  [ "$i" = 40 ] && { echo; echo "Site did not become healthy. Logs:"; $C logs --tail 50 web; exit 1; }
done
docker image prune -f >/dev/null
echo "Live at https://$DOMAIN  (the HTTPS certificate is issued on the first visit; DNS must already point here)"
