#!/usr/bin/env bash
# Logical PostgreSQL backup (compressed custom format). Usage: npm run backup  [DATABASE_URL from env/.env]
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env ] && set -a && . ./.env && set +a
: "${DATABASE_URL:?DATABASE_URL is required}"
mkdir -p backups
FILE="backups/runspec-$(date -u +%Y%m%dT%H%M%SZ).dump"
pg_dump --format=custom --no-owner --no-privileges --file="$FILE" "$DATABASE_URL"
sha256sum "$FILE" > "$FILE.sha256"
echo "Backup written: $FILE ($(du -h "$FILE" | cut -f1))"
# Retention: keep the newest ${BACKUP_KEEP:-14} local backups
ls -1t backups/runspec-*.dump 2>/dev/null | tail -n +$(( ${BACKUP_KEEP:-14} + 1 )) | while read -r old; do rm -f -- "$old" "$old.sha256"; done
# Off-site copy (optional): set BACKUP_S3_URI=s3://bucket/path and install the AWS CLI
if [ -n "${BACKUP_S3_URI:-}" ]; then aws s3 cp "$FILE" "$BACKUP_S3_URI/" && aws s3 cp "$FILE.sha256" "$BACKUP_S3_URI/"; fi
