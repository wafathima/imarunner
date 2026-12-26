#!/usr/bin/env bash
# Restore the database and/or photos from backups/ (DESTRUCTIVE: replaces current data).
# Usage: ./deploy/restore.sh backups/imarunner-db-<time>.dump [backups/imarunner-uploads-<time>.tar.gz]
# A dump made with `npm run backup` on another machine works too (e.g. moving from your laptop to the VPS).
set -euo pipefail
cd "$(dirname "$0")/.."
C="docker compose -f docker-compose.prod.yml"
DB="${1:?Usage: restore.sh <db.dump> [uploads.tar.gz]}"; UP="${2:-}"
read -r -p "This replaces the live data with $DB${UP:+ and $UP}. Type RESTORE: " ok
[ "$ok" = "RESTORE" ] || { echo "Aborted"; exit 1; }
$C stop web worker
$C up -d postgres
$C exec -T postgres pg_restore --clean --if-exists --no-owner --no-privileges -U runspec -d runspec < "$DB"
$C run --rm migrate
if [ -n "$UP" ]; then
  $C run --rm -T --no-deps --entrypoint sh -v "$(pwd)/$(dirname "$UP"):/in:ro" web -c "cd /app/public/uploads && tar -xzf /in/$(basename "$UP")"
fi
$C up -d
echo "Restore complete."
