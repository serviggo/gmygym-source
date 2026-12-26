#!/usr/bin/env bash
# Renders afitapp's own exercise media on a bigger machine and brings the result back.
#   scripts/afitapp/render_remote.sh [host] [extra arguments for build_own_media.py, e.g. --force]
# Copies the animation generator (engine, assets, animations) and the build script to the host,
# runs the render there on all its cores, then pulls catalogue/media-afitapp/ and the generated
# id table back. The host needs ssh access by key, node, rsync, and python3 with uv or venv.
set -euo pipefail
HOST="${1:-elekta-ws-wsl}"; shift || true
APP="$(cd "$(dirname "$0")/../.." && pwd)"
GEN="${ANIM_GENERATOR:-$APP/../3dAnimationGenerator}"
REMOTE='afitapp-render'

ssh "$HOST" "mkdir -p $REMOTE/3dAnimationGenerator $REMOTE/afitapp/scripts/afitapp $REMOTE/afitapp/frontend/src/lib $REMOTE/afitapp/catalogue/media-afitapp"
rsync -az --delete "$GEN"/{src,tools,bin,animations,catalogue,package.json} "$HOST:$REMOTE/3dAnimationGenerator/" --exclude __pycache__
rsync -az --delete "$GEN/public/assets" "$HOST:$REMOTE/3dAnimationGenerator/public/"
rsync -az "$APP/scripts/afitapp/build_own_media.py" "$HOST:$REMOTE/afitapp/scripts/afitapp/"
# What is already rendered goes along, so unchanged animations are skipped there too.
rsync -az --delete "$APP/catalogue/media-afitapp/" "$HOST:$REMOTE/afitapp/catalogue/media-afitapp/"

ssh "$HOST" "set -e; export PATH=\$HOME/.local/bin:\$PATH; cd $REMOTE
  if ! venv/bin/python -c 'import PIL' 2>/dev/null; then
    rm -rf venv
    if command -v uv >/dev/null; then uv venv -q venv && uv pip install -q --python venv/bin/python pillow
    else python3 -m venv venv && venv/bin/pip install -q pillow; fi
  fi
  cd afitapp && time ../venv/bin/python scripts/afitapp/build_own_media.py $*"

rsync -az --delete "$HOST:$REMOTE/afitapp/catalogue/media-afitapp/" "$APP/catalogue/media-afitapp/"
rsync -az "$HOST:$REMOTE/afitapp/frontend/src/lib/own-media-data.js" "$APP/frontend/src/lib/own-media-data.js"
echo "Back on $(hostname): $(ls "$APP/catalogue/media-afitapp/clip" | wc -l) clips in catalogue/media-afitapp/"
