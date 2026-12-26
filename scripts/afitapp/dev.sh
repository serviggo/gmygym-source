#!/bin/sh
# dev.gmygym.com and the way to the live site (docker-compose.dev.yml).
#   dev.sh up        build the images from this checkout and (re)start the dev stack
#   dev.sh promote   tag the images dev runs as the live ones and restart the live stack
#   dev.sh site      build dev's /marketing (the kit with the screenshots) and /brand into site-dev/
#   dev.sh logs|ps|down
set -eu
cd "$(dirname "$0")/../.."
DEV="docker compose --env-file .env.dev -f docker-compose.dev.yml"
case "${1:-}" in
  # The folders have to be there before the web server mounts them (Docker would make them, as root).
  up) [ -f site-dev/marketing/index.html ] || "$0" site; $DEV build api-dev web-dev reader-dev && $DEV up -d ;;
  site) SITE_OUT=site-dev uv run -q --with fonttools --with resvg-py python brand/src/build_site.py ;;
  promote)
    docker tag gmygym-api:dev gmygym-api:local
    docker tag gmygym-web:dev gmygym-web:local
    docker tag gmygym-reader:dev gmygym-reader:local
    docker compose up -d --no-deps --no-build reader api web ;;
  logs) shift; $DEV logs "$@" ;;
  ps) $DEV ps ;;
  down) $DEV down ;;
  *) echo "usage: $0 up|promote|site|logs|ps|down" >&2; exit 2 ;;
esac
