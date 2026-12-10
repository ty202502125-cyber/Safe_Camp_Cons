#!/usr/bin/env bash
# Nightly PostgreSQL backup for Campus Connect (run as root or via cron).
# Install (once, on the VM):
#   sudo crontab -e
#   0 2 * * * /opt/Safe_Camp_Con/scripts/backup.sh >> /var/log/campus-backup.log 2>&1
#
# Restore a backup:
#   sudo -u postgres pg_restore --no-owner --no-acl -d Campus_connect_db <file>.dump
set -euo pipefail

DB_NAME="${DB_NAME:-Campus_connect_db}"
OUT_DIR="${OUT_DIR:-/var/backups/campus-connect}"
KEEP_DAYS="${KEEP_DAYS:-14}"

if [[ $EUID -ne 0 ]]; then
  echo "Run as root: sudo $0"
  exit 1
fi

mkdir -p "$OUT_DIR"
chown postgres:postgres "$OUT_DIR"

stamp="$(date +%Y%m%d_%H%M%S)"
file="$OUT_DIR/${DB_NAME}_${stamp}.dump"

sudo -u postgres pg_dump -F c -f "$file" "$DB_NAME"
echo "[$(date -Is)] backup written: $file ($(du -h "$file" | cut -f1))"

# Integrity check: pg_restore must be able to read the archive.
sudo -u postgres pg_restore --list "$file" > /dev/null
echo "[$(date -Is)] integrity check OK"

# Keep only recent backups.
find "$OUT_DIR" -name "${DB_NAME}_*.dump" -mtime +"$KEEP_DAYS" -delete
echo "[$(date -Is)] pruned backups older than ${KEEP_DAYS} days"
