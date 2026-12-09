#!/usr/bin/env bash
# Daily backup of the self-hosted Convex SQLite database and file storage.
#
# Install on the Hetzner VPS (example crontab for 03:15 UTC daily):
#   15 3 * * * /opt/textfresser/infra/self-hosted-convex/backup.sh >> /var/log/textfresser-backup.log 2>&1
#
# Optional off-site sync: set RCLONE_TARGET (e.g. "r2:textfresser-backups" or
# "hetzner-box:textfresser-backups") in /opt/textfresser/infra/self-hosted-convex/.env.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKUP_ROOT="${BACKUP_ROOT:-/var/backups/textfresser-convex}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DEST="${BACKUP_ROOT}/${STAMP}"

if [ -f "${SCRIPT_DIR}/.env" ]; then
	set -a
	# shellcheck disable=SC1091
	. "${SCRIPT_DIR}/.env"
	set +a
fi

mkdir -p "${DEST}"

echo "[$(date -u +%FT%TZ)] Starting Convex backup -> ${DEST}"

# 1. Consistent online SQLite snapshot via the running container (no downtime).
docker compose -f "${SCRIPT_DIR}/docker-compose.yml" exec -T convex-backend \
	sh -c '
		DB_PATH="$(find /convex/data -maxdepth 2 -name "*.sqlite3" | head -n 1)"
		if [ -z "${DB_PATH}" ]; then
			echo "No SQLite database found under /convex/data" >&2
			exit 1
		fi
		sqlite3 "${DB_PATH}" ".backup /tmp/convex-backup.sqlite3"
		cat /tmp/convex-backup.sqlite3
		rm -f /tmp/convex-backup.sqlite3
	' > "${DEST}/convex.sqlite3"

gzip -9 "${DEST}/convex.sqlite3"

# 2. Archive Convex local file storage (EPUB originals, clipped HTML, TTS audio).
docker compose -f "${SCRIPT_DIR}/docker-compose.yml" exec -T convex-backend \
	sh -c '
		if [ -d /convex/data/storage ]; then
			tar -czf - -C /convex/data storage
		fi
	' > "${DEST}/storage.tar.gz"

if [ ! -s "${DEST}/storage.tar.gz" ]; then
	rm -f "${DEST}/storage.tar.gz"
fi

# 3. Optional off-site sync with rclone (Cloudflare R2, Hetzner Storage Box, S3).
if [ -n "${RCLONE_TARGET:-}" ]; then
	echo "[$(date -u +%FT%TZ)] Syncing ${DEST} -> ${RCLONE_TARGET}/${STAMP}"
	rclone copy "${DEST}" "${RCLONE_TARGET}/${STAMP}"
fi

# 4. Prune old local backups.
find "${BACKUP_ROOT}" -mindepth 1 -maxdepth 1 -type d -mtime +"${RETENTION_DAYS}" -exec rm -rf {} +

echo "[$(date -u +%FT%TZ)] Backup complete."
