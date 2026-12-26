#!/usr/bin/env bash
# Restore a backup into DATABASE_URL (DESTRUCTIVE: replaces existing objects).
# Usage: npm run restore -- backups/runspec-20261125T010000Z.dump
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env ] && set -a && . ./.env && set +a
FILE="${1:?Usage: restore.sh <backup.dump>}"
: "${DATABASE_URL:?DATABASE_URL is required}"
[ -f "$FILE.sha256" ] && sha256sum -c "$FILE.sha256"
read -r -p "Restore $FILE into $(echo "$DATABASE_URL" | sed -E 's#//[^@]+@#//***@#')? This overwrites data. Type RESTORE: " ok
[ "$ok" = "RESTORE" ] || { echo "Aborted"; exit 1; }
pg_restore --clean --if-exists --no-owner --no-privileges --dbname="$DATABASE_URL" "$FILE"
npx prisma migrate deploy
echo "Restore complete. Restart the web and worker processes."
