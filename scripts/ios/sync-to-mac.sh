#!/usr/bin/env bash
# Mirrors the working tree (tracked + untracked, minus .gitignore'd) to the Mac that builds the iOS app.
# MAC (ssh host, default "mac") and MAC_DIR (default /Volumes/MacBuild/gmygym, the build SSD; mac-ssd.sh) can be overridden.
set -euo pipefail
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
. scripts/ios/mac-ssd.sh
ssd_ready
git ls-files -co --exclude-standard -z \
  | rsync -a --rsync-path=/opt/homebrew/bin/rsync --from0 --files-from=- --delete-missing-args ./ "$MAC:$MAC_DIR/"
# Files the repository once had under frontend/ios and no longer has (a rename, a removal). rsync
# only copies what exists, so an old copy stayed on the Mac and was built beside its successor: the
# OpenGym* widgets next to the GmyGym* ones failed the build with "invalid redeclaration" on
# 2026-11-25. They are moved aside on the Mac (~/gmygym-stale-<date>), never deleted.
gone=$(git log --no-renames --diff-filter=D --name-only --format= -- frontend/ios | sort -u \
  | while IFS= read -r f; do [ -e "$f" ] || printf '%s\n' "$f"; done)
if [ -n "$gone" ]; then
  printf '%s\n' "$gone" | ssh "$MAC" "cd '$MAC_DIR' && stale=$SSD/gmygym-stale-\$(date +%Y%m%d) && \
    while IFS= read -r f; do [ -e \"\$f\" ] || continue; mkdir -p \"\$stale/\$(dirname \"\$f\")\" && mv \"\$f\" \"\$stale/\$f\" && echo \"moved aside: \$f\"; done; true"
fi
echo "synced to $MAC:$MAC_DIR"
