#!/bin/bash
# The nightly backup of gmygym.com: a dump of the live database and the api's data folder into backups/. It runs at
# 02:40, before the machine that hosts this server copies the whole of it to the NAS at 03:00 (db_backups/gmygym-vm,
# the last three nights), so every copy there holds a dump that is minutes old, and the 14 days before it.
#
#   scripts/afitapp/backup_db.sh        run by the systemd user timer gmygym-backup.timer, or by hand at any time
#
# Here it keeps the last KEEP_DAYS days (default 14) of its own files (prod-auto-*, data-auto-*); backups made by hand
# are left alone. With ~/.config/gmygym-backup.env (not in git) it also sends the dump, the data folder and the
# people's files (the S3 bucket) to the NAS by itself, where nothing is ever deleted; NAS_KEY is an SSH key:
#   NAS_SSH=user@nas   NAS_DIR=/share/<folder>/gmygym-app   NAS_KEY=~/.ssh/id_ed25519_nas
# .env and secrets/ are only in the copy of the whole server: also keep the keys in a password manager.
#
# To restore the database, into an empty one:  gunzip -c backups/prod-auto-<stamp>.sql.gz | psql "$DATABASE_URL"
set -euo pipefail
cd "$(dirname "$0")/../.."
umask 077
mkdir -p backups
stamp=$(date +%Y%m%d-%H%M)
S3_DATA="${S3_DATA:-$HOME/project/s3/data/gmygym}"
dock() { sg docker -c "docker $(printf '%q ' "$@")"; }

out="backups/prod-auto-$stamp.sql.gz"
dock run --rm --network host --env-file "$HOME/project/postgres/credentials/gmygym.env" postgres:18-alpine pg_dump --no-owner | gzip -9 > "$out.part"
# an empty or cut-off dump must not look like a backup
[ "$(gunzip -c "$out.part" | tail -c 200 | grep -c 'PostgreSQL database dump complete')" = 1 ] || { echo "backup failed: dump incomplete" >&2; rm -f "$out.part"; exit 1; }
mv "$out.part" "$out"

# The api writes some of these files as root, so a container reads them.
files="backups/data-auto-$stamp.tgz"
dock run --rm -v "$PWD/data:/data:ro" postgres:18-alpine tar -C / -czf - data > "$files.part"
tar -tzf "$files.part" >/dev/null
mv "$files.part" "$files"
find backups -maxdepth 1 \( -name 'prod-auto-*.sql.gz' -o -name 'data-auto-*.tgz' \) -mtime +"${KEEP_DAYS:-14}" -delete
echo "backup written: $out ($(du -h "$out" | cut -f1)), $files ($(du -h "$files" | cut -f1))"

conf="$HOME/.config/gmygym-backup.env"
[ -f "$conf" ] || exit 0
. "$conf"
ssh_nas="ssh -i ${NAS_KEY:-$HOME/.ssh/id_ed25519_nas} -o BatchMode=yes -o ConnectTimeout=20"
$ssh_nas "$NAS_SSH" "umask 077; mkdir -p '$NAS_DIR/database' '$NAS_DIR/files'"
rsync -t -e "$ssh_nas" "$out" "$files" "$NAS_SSH:$NAS_DIR/database/"
rsync -rt -e "$ssh_nas" "$S3_DATA/" "$NAS_SSH:$NAS_DIR/files/"
# What arrived is what was sent.
here=$(sha256sum < "$out" | cut -d' ' -f1); there=$($ssh_nas "$NAS_SSH" "cat '$NAS_DIR/database/$(basename "$out")'" | sha256sum | cut -d' ' -f1)
[ "$here" = "$there" ] || { echo "the copy on the NAS is not the same as the one here" >&2; exit 1; }
echo "copied to the NAS: $NAS_SSH:$NAS_DIR"
