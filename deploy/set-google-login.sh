#!/usr/bin/env bash
# Asks for the Google OAuth client ID and secret, writes them into .env and restarts the app.
# The secret is typed without being shown and never leaves this machine.
set -euo pipefail

cd "$HOME/projects/afitapp"
read -r -p "Google client ID: " id
read -r -s -p "Google client secret (hidden): " secret
echo
if [ -z "$id" ] || [ -z "$secret" ]; then echo "Both values are needed. Nothing changed."; exit 1; fi

python3 - "$id" "$secret" <<'EOF'
import pathlib, re, sys
p = pathlib.Path(".env")
s = p.read_text()
for key, value in (("GOOGLE_CLIENT_ID", sys.argv[1].strip()), ("GOOGLE_CLIENT_SECRET", sys.argv[2].strip())):
    line = f"{key}={value}"
    s, n = re.subn(rf"^{key}=.*$", lambda m: line, s, flags=re.M)
    if not n:
        s = s.rstrip("\n") + "\n" + line + "\n"
p.write_text(s)
EOF
chmod 600 .env

docker compose up -d
sleep 8
echo "Server now reports:"
curl -s https://gmygym.com/api/config | grep -o '"google_[a-z]*":[a-z]*' || echo "Google sign-in is NOT on. Check the two values."
