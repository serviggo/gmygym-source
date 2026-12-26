#!/bin/sh
# A dump of the live database (gmygym on the shared Postgres) into backups/, named by date and time. Keeps the last
# KEEP_DAYS days (default 14) of its own files (prod-auto-*); hand-made backups in the folder are left alone.
# Run nightly by the systemd user timer afitapp-backup.timer. To restore:
#   gunzip -c backups/prod-auto-<stamp>.sql.gz | psql "$DATABASE_URL"   (into an empty database)
set -eu
cd "$(dirname "$0")/../.."
umask 077
mkdir -p backups
out="backups/prod-auto-$(date +%Y%m%d-%H%M).sql.gz"
set -a; . "$HOME/project/postgres/credentials/gmygym.env"; set +a
"$HOME/.local/share/mamba/envs/shared-infra/bin/pg_dump" --no-owner | gzip -9 > "$out.part"
# an empty or cut-off dump must not look like a backup
[ "$(gunzip -c "$out.part" | tail -c 200 | grep -c 'PostgreSQL database dump complete')" = 1 ] || { echo "backup failed: dump incomplete" >&2; rm -f "$out.part"; exit 1; }
mv "$out.part" "$out"
find backups -maxdepth 1 -name 'prod-auto-*.sql.gz' -mtime +"${KEEP_DAYS:-14}" -delete
echo "backup written: $out ($(du -h "$out" | cut -f1))"
