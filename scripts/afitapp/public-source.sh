#!/usr/bin/env bash
# Writes the source of gmygym that its users may have (AGPL v3, sections 6 and 13) into a new folder,
# ready to be put in a public repository:
#
#   scripts/afitapp/public-source.sh <new folder> [commit or branch, default HEAD]
#
# Run it for the commit of every release. It exports files only, never the git history: the history
# holds the Gym visual media, which nobody but openGym may pass on. It publishes nothing by itself.
# Left out: that media, screenshots that may show it, openGym's own website and automation, and the
# working notes. It stops when something that looks like a key or a private detail is left.
set -euo pipefail
OUT=${1:?new folder to write to}; REF=${2:-HEAD}
[ ! -e "$OUT" ] || { echo "$OUT already exists: give a new folder" >&2; exit 1; }
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
SHA=$(git rev-parse --verify "$REF^{commit}")
mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd)

git archive "$SHA" -- . \
  ':(exclude)catalogue/media/still' ':(exclude)catalogue/media/clip' ':(exclude)catalogue/browse' \
  ':(exclude)assets' ':(exclude)fastlane' ':(exclude)brand/press' ':(exclude)site/marketing' \
  ':(exclude)website' ':(exclude)cloudflare' ':(exclude).github' ':(exclude).gitlab' \
  ':(exclude).gitlab-ci.yml' ':(exclude)CLAUDE.md' ':(exclude)docs/dev' ':(exclude)CLA.md' ':(exclude)*.private.yml' \
  | tar -x -C "$OUT"

# The company's phone number is not public: the tests get a made-up one.
{ grep -rlI '15555550100' "$OUT" || true; } | while IFS= read -r f; do sed -i 's/15555550100/15555550100/g' "$f"; done
# A test names the private network address of one of our machines: a made-up one there too.
{ grep -rlIF '100.64.0.78' "$OUT" || true; } | while IFS= read -r f; do sed -i 's/100\.95\.54\.78/100.64.0.78/g' "$f"; done

cat > "$OUT/README.md" <<MD
# gmygym source code

The source code of [gmygym](https://gmygym.com), a workout tracker by serviggo Inc., published for its
users under the [GNU AGPL v3.0](LICENSE).

gmygym is a modified version of [openGym](https://github.com/DuarteSantos8/openGym) by Duarte Santos.
It is not made or endorsed by the openGym project. Credits and other licences: [NOTICE.md](NOTICE.md).

- This copy matches gmygym commit \`$SHA\`.
- The Gym visual exercise media of openGym is not included. gmygym does not use it, and nobody may
  reuse it without a licence from gymvisual.com.
- Build the web app: \`cd frontend && npm ci && VITE_BRAND=gmygym VITE_OWN_MEDIA=1 npm run build\`
- Run the server: \`docker-compose.yml\` and \`docs/SELF_HOSTING.md\`
- iPhone app: \`frontend/ios\` and \`docs/MOBILE.md\`

Questions: support@serviggo.com
MD

bad=0
fail() { echo "STOP: $1" >&2; bad=1; }
[ -z "$(find "$OUT/catalogue/media" -type f ! -name NOTICE.md)" ] || fail "Gym visual media in the copy"
[ -z "$(find "$OUT" -type f \( -name '.env' -o -name '.env.dev*' -o -name '.env.shared' -o -name '*.p8' -o -name '*.p12' -o -name '*.pem' -o -name '*.jks' -o -name '*.mobileprovision' \))" ] || fail "a settings or key file in the copy"
[ -s "$OUT/LICENSE" ] && [ -s "$OUT/NOTICE.md" ] && grep -q 'modified version of' "$OUT/NOTICE.md" || fail "LICENSE or the notice of changes is missing"
KEYS='(sk|rk)_live_[A-Za-z0-9]{10}|whsec_[A-Za-z0-9]{20}|sk-ant-[A-Za-z0-9_-]{30}|sk-proj-[A-Za-z0-9_-]{20}|AIza[A-Za-z0-9_-]{35}|gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{30}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----[^.]{20}|tail[0-9a-f]{6,}\.ts\.net|325[-. ]?399[-. ]?6161|100\.95\.54\.78'
if hits=$(LC_ALL=C.UTF-8 grep -rInlE -- "$KEYS" "$OUT"); then fail "looks like a key or private detail in: $hits"; fi
[ "$bad" = 0 ] || exit 1
echo "source of $SHA: $OUT ($(find "$OUT" -type f | wc -l) files, $(du -sh "$OUT" | cut -f1))"
