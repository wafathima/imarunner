#!/usr/bin/env bash
# Creates the production .env with strong random passwords. Asks for your domain and admin email.
# It never overwrites an existing .env. Add your affiliate/API keys to .env afterwards (see .env.example).
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env ] && { echo ".env already exists — edit it instead (nothing changed)."; exit 1; }
rnd() { openssl rand -base64 "$1" | tr -d '\n/+=' | cut -c1-"$2"; }
read -r -p "Your domain, without https:// (e.g. imarunner.in): " DOMAIN
DOMAIN=${DOMAIN#https://}; DOMAIN=${DOMAIN#http://}; DOMAIN=${DOMAIN%%/*}
[ -n "$DOMAIN" ] || { echo "A domain is required"; exit 1; }
read -r -p "Admin email (also used for HTTPS certificate notices): " ADMIN_EMAIL
[ -n "$ADMIN_EMAIL" ] || { echo "An email is required"; exit 1; }
ADMIN_PASSWORD=$(rnd 24 20)
umask 077
{
  echo "# Production settings for I'm a Runner — created $(date -u +%F). Keep this file private."
  echo "DOMAIN=$DOMAIN"
  echo "APP_URL=https://$DOMAIN"
  echo "ACME_EMAIL=$ADMIN_EMAIL"
  echo "POSTGRES_PASSWORD=$(rnd 48 40)"
  echo "REDIS_PASSWORD=$(rnd 48 40)"
  echo "SESSION_SECRET=$(rnd 64 64)"
  echo "CRON_SECRET=$(rnd 48 40)"
  echo "JOB_TIMEZONE=Asia/Kolkata"
  echo "WORKER_CONCURRENCY=2"
  echo "ADMIN_EMAIL=$ADMIN_EMAIL"
  echo "ADMIN_PASSWORD=$ADMIN_PASSWORD"
  echo "BACKUP_KEEP=14"
  echo "INDEXNOW_KEY=$(openssl rand -hex 16)"
  echo
  # Optional integrations: copy the blank keys from .env.example (everything after the Core section)
  sed -n '/^# Email (SMTP)/,/^# Tests/p' .env.example | sed '/^# Tests/d; /^CRON_SECRET=/d; /^BLOB_READ_WRITE_TOKEN=/d; /^S3_/d; /^INDEXNOW_KEY=/d'
} > .env
echo
echo "Created .env. Your first admin login:"
echo "  email:    $ADMIN_EMAIL"
echo "  password: $ADMIN_PASSWORD"
echo "Save the password in a password manager, then change it after your first login."
echo "Next: ./deploy/deploy.sh"
