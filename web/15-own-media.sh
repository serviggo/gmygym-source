#!/bin/sh
# Where afitapp's own pictures and animations come from (exercise-media/own/: the gear pictures,
# the rendered exercise clips). By default they are the files inside this image. With
# MEDIA_S3_URL set they are read from an S3 bucket instead, through this server, so the app keeps
# one origin and its addresses do not change:
#
#   MEDIA_S3_URL=http://s3:9000/afitapp-media/own            the MinIO beside this stack
#   MEDIA_S3_URL=https://my-bucket.s3.eu-central-1.amazonaws.com/own   AWS S3
#
# The prefix must be readable without a signature (scripts/afitapp/s3_sync.sh sets that up on
# MinIO). This writes the location block the template includes; empty when the variable is.
# Each block repeats the iPhone app's CORS header (nginx.conf.template, $app_media_origin): an
# add_header here replaces the template's.
set -eu
out=/tmp/own-media.inc
# The gear pictures (gear/) and the 3D player, movements and their pictures (player/, anim/, thumb/: tools/merge_to_app.mjs
# of the exercise library) always come from this image, never from the bucket: each build names exactly the files it
# was made with, and dev and the live site share the bucket, so a sync from one could take away a file
# the other still asks for. Their names carry a hash of their content.
three_d() {
  for d in player anim thumb gear; do cat <<CONF
location ^~ ${BASE_PATH:-}/exercise-media/own/$d/ {
    rewrite ^.*/exercise-media/own/$d/(.*)\$ /exercise-media/own/$d/\$1 break;
    add_header Cache-Control "public, max-age=31536000, immutable";
    add_header Access-Control-Allow-Origin \$app_media_origin always;
    add_header Cross-Origin-Resource-Policy "same-origin" always;
    add_header X-Content-Type-Options "nosniff" always;
}
CONF
  done
}
url="${MEDIA_S3_URL:-}"
if [ -z "$url" ]; then three_d > "$out"; exit 0; fi
case "$url" in
  http://*|https://*) ;;
  *) echo "$0: MEDIA_S3_URL=\"$url\" must start with http:// or https://" >&2; exit 1 ;;
esac
url="${url%/}"
origin=$(printf '%s' "$url" | sed -E 's#^(https?://[^/]+).*$#\1#')
prefix="${url#"$origin"}"
host=$(printf '%s' "$origin" | sed -E 's#^https?://##')
three_d > "$out"
cat >> "$out" <<CONF
location ^~ ${BASE_PATH:-}/exercise-media/own/ {
    resolver ${RESOLVER:-127.0.0.11} valid=30s ipv6=off;
    set \$own_media "$origin";
    rewrite ^.*/exercise-media/own/(.*)\$ $prefix/\$1 break;
    proxy_pass \$own_media;
    proxy_set_header Host $host;
    proxy_set_header Authorization "";
    proxy_set_header Cookie "";
    # MinIO answers any Origin with its own CORS headers (credentials allowed): it is asked without
    # one, and whatever it says is dropped, so the app's single header below is the only one.
    proxy_set_header Origin "";
    proxy_ssl_server_name on;
    proxy_hide_header x-amz-request-id;
    proxy_hide_header x-amz-id-2;
    proxy_hide_header Set-Cookie;
    proxy_hide_header Access-Control-Allow-Origin;
    proxy_hide_header Access-Control-Allow-Credentials;
    proxy_hide_header Access-Control-Expose-Headers;
    proxy_hide_header Vary;
    proxy_hide_header Cache-Control;
    proxy_intercept_errors on;
    error_page 403 404 =404 /404-own-media;
    add_header Cache-Control "public, max-age=2592000, immutable";
    add_header Access-Control-Allow-Origin \$app_media_origin always;
    add_header Cross-Origin-Resource-Policy "same-origin" always;
    add_header X-Content-Type-Options "nosniff" always;
}
location = /404-own-media { internal; return 404; }
CONF
echo "$0: exercise-media/own/ is read from $url"
