#!/bin/sh
# Puts afitapp's own media (catalogue/media-afitapp: the gear pictures, the rendered exercise
# clips and stills) into the S3 bucket the environment names, under the prefix `own/`, and makes
# that prefix readable without a signature, which is how the web server fetches it
# (web/15-own-media.sh, MEDIA_S3_URL). Files that are gone here are removed there.
#
#   scripts/afitapp/s3_sync.sh
#
# Reads S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY from .env through
# compose (docker-compose.override.yml, service s3-sync). The same command fills an AWS S3 bucket
# once those four name it. These are afitapp's own renders only: the licensed media in
# catalogue/media never leaves the web image.
set -eu
cd "$(dirname "$0")/../.."
exec docker compose --profile tools run --rm s3-sync
