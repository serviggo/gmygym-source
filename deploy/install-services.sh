#!/usr/bin/env bash
# Makes gmygym.com survive reboots: installs the static site server and the
# Cloudflare tunnel as user-level systemd services (no sudo needed), replacing
# the two background processes that were started by hand.
set -euo pipefail

SITE_DIR="$HOME/projects/afitapp/site"
UNIT_DIR="$HOME/.config/systemd/user"
mkdir -p "$UNIT_DIR"

cat > "$UNIT_DIR/afitapp-site.service" <<EOF
[Unit]
Description=gmygym.com static site (placeholder, brand guide, press kit)

[Service]
ExecStart=/usr/bin/python3 -m http.server 8090 --bind 127.0.0.1 --directory $SITE_DIR
Restart=always
RestartSec=3

[Install]
WantedBy=default.target
EOF

cat > "$UNIT_DIR/afitapp-tunnel.service" <<EOF
[Unit]
Description=Cloudflare tunnel for gmygym.com (and afitapp.online, which redirects to it)
After=network-online.target afitapp-site.service

[Service]
ExecStart=/usr/local/bin/cloudflared tunnel --no-autoupdate --origincert $HOME/.cloudflared/cert.pem --config $HOME/.cloudflared/afitapp.yml run afitapp
Restart=always
RestartSec=5

[Install]
WantedBy=default.target
EOF

# stop the hand-started processes so the services can take the port and the tunnel
pkill -f "[h]ttp.server 8090" || true
pkill -f "[a]fitapp.yml run afitapp" || true
sleep 2

systemctl --user daemon-reload
systemctl --user enable --now afitapp-site.service afitapp-tunnel.service
sleep 8
systemctl --user --no-pager status afitapp-site.service afitapp-tunnel.service | grep -E "●|Active:"
curl -s -o /dev/null -w "https://gmygym.com -> %{http_code}\n" https://gmygym.com/
