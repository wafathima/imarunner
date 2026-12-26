#!/bin/sh
# Runs inside the "backup" container. Once a day: database dump + a copy of all uploaded photos, with checksums.
# Keeps the newest $BACKUP_KEEP of each. Run one now with:  docker compose -f docker-compose.prod.yml exec backup sh /backup-loop.sh once
set -eu
DIR="${BACKUP_DIR:-/backups}"; UPL="${UPLOADS_DIR:-/uploads}"; PGH="${PGHOST:-postgres}"
backup() {
  ts=$(date -u +%Y%m%dT%H%M%SZ)
  db="$DIR/imarunner-db-$ts.dump"; up="$DIR/imarunner-uploads-$ts.tar.gz"
  if ! pg_dump -h "$PGH" -U runspec --format=custom --no-owner --no-privileges --file="$db.part" runspec; then rm -f "$db.part"; return 1; fi
  mv "$db.part" "$db"
  if ! tar -czf "$up.part" -C "$UPL" .; then rm -f "$up.part" "$db"; return 1; fi
  mv "$up.part" "$up"
  (cd "$DIR" && sha256sum "$(basename "$db")" "$(basename "$up")" > "imarunner-$ts.sha256")
  for kind in db uploads; do
    ls -1t "$DIR"/imarunner-$kind-*.* 2>/dev/null | tail -n +$((BACKUP_KEEP + 1)) | while read -r old; do rm -f "$old"; done
  done
  ls -1t "$DIR"/imarunner-*.sha256 2>/dev/null | tail -n +$((BACKUP_KEEP + 1)) | while read -r old; do rm -f "$old"; done
  echo "$(date -u) backup ok: $(du -h "$db" | cut -f1) database, $(du -h "$up" | cut -f1) photos"
}
if [ "${1:-}" = "once" ]; then if backup; then exit 0; else echo "$(date -u) BACKUP FAILED" >&2; exit 1; fi; fi
echo "Backups run daily at ${BACKUP_HOUR_UTC}:$(printf %02d "$BACKUP_MINUTE") UTC, keeping ${BACKUP_KEEP}."
while true; do
  now=$(date -u +%s)
  target=$(date -u -d "$(date -u +%Y-%m-%d) ${BACKUP_HOUR_UTC}:${BACKUP_MINUTE}:00" +%s 2>/dev/null || date -u -D "%Y-%m-%d %H:%M:%S" -d "$(date -u +%Y-%m-%d) ${BACKUP_HOUR_UTC}:${BACKUP_MINUTE}:00" +%s)
  [ "$target" -le "$now" ] && target=$((target + 86400))
  sleep $((target - now))
  backup || echo "$(date -u) BACKUP FAILED" >&2
done
