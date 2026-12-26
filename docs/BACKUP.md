# Backup & recovery

## On a VPS (docs/VPS.md)
The `backup` container saves the database and all uploaded photos every day at 02:30 IST into `backups/`, with checksums, keeping the newest `BACKUP_KEEP` (14). Restore with `./deploy/restore.sh`. Copy `backups/` off the server (provider snapshots or rclone).

## Automated (managed cloud)
- **RDS automated backups** with 7–35 day retention and point-in-time recovery, plus a Multi-AZ standby.
- **Logical backups**: schedule `npm run backup` daily (an ECS scheduled task or cron). It writes `backups/runspec-<UTC>.dump` (pg_dump custom format) and a `.sha256` checksum, and keeps the newest `BACKUP_KEEP` (default 14). Set `BACKUP_S3_URI=s3://bucket/runspec` to copy each dump off-site (use a bucket with versioning and Object Lock).
- **Redis** holds no source-of-truth data (cache, rate limits, the job queue). Schedules are rebuilt from `job_schedules` on worker start.
- **Uploads**: S3 versioning, or back up `public/uploads` when using local storage.

## Restore
```bash
npm run restore -- backups/runspec-20261125T020102Z.dump   # verifies checksum, asks you to type RESTORE, then runs migrate deploy
```
Afterwards, restart the web and worker processes. The worker re-registers schedules automatically.

## Recovery targets
| Scenario | Procedure | RPO / RTO |
|---|---|---|
| Bad deploy | Roll back the image; migrations are additive | 0 / minutes |
| Accidental data change | Check `audit_logs` and `specification_history` (previous values are kept); fix in the admin UI | 0 / minutes |
| Database loss | RDS point-in-time restore → point `DATABASE_URL` at it | ≤5 min / <1 h |
| Region loss | Restore the latest off-site dump in another region | ≤24 h / few hours |

Restores are tested regularly: the dump made on 25 Nov 2026 was restored into a scratch database and verified (73 generations, 3 users).
