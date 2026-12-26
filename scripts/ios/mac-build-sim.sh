#!/usr/bin/env bash
# Builds the gmygym iPhone app with its Apple Watch app for the simulators on the build Mac, installs
# both on a paired iPhone + Apple Watch simulator pair, starts them and takes a screenshot of each:
#
#   scripts/ios/mac-build-sim.sh                 dev.gmygym.com build
#   SERVER=live scripts/ios/mac-build-sim.sh     the gmygym.com build
#   SHOTS=<dir> (default the scratch dir of the run) gets phone.png and watch.png
#   PHONE=<simulator udid>                       that phone alone, no watch (scripts/ios/mac-duo.sh: the iPhone Duo)
#
# Google's ML Kit (the barcode scanner's pod) has no Apple-silicon simulator slice and the iOS 27
# simulator runs no Intel apps, so the scanner is left out of the Mac's copy for this build; the
# simulator has no camera to scan with anyway. The copy is mirrored afresh by sync-to-mac.sh.
# Signed to run locally (CODE_SIGN_IDENTITY=-): unsigned, the simulator says the app "needs to be updated".
set -euo pipefail
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
MAC="${MAC:-mac}"
. scripts/ios/mac-ssd.sh   # everything on the Mac's build SSD, never its internal disk
DIR="$MAC_DIR"
X="$SSD_ENV"
RUBY='GEM_HOME=$(ls -d /opt/homebrew/Cellar/cocoapods/*/libexec | tail -1) /opt/homebrew/opt/ruby/bin/ruby'
DD="$DD_SIM"
SHOTS="${SHOTS:-$(mktemp -d)}"
build=$([ "${SERVER:-dev}" = live ] && echo build:mobile:gmygym || echo build:mobile:gmygym-dev)

scripts/ios/sync-to-mac.sh
echo "== web bundle ($build)"
ssh "$MAC" "zsh -lc '$X; cd $DIR/frontend && npm ci --no-audit --no-fund >/dev/null && npm run $build 2>&1 | grep -E \"media:|Mobile bundle|error|✖\"'"

echo "== watch, widgets, downloader; no barcode scanner"
ssh "$MAC" "zsh -lc '$X; cd $DIR/frontend && for s in add-asset-downloader add-watch-app add-widgets add-share-extension; do $RUBY ios/ci/\$s.rb; done
  cd ios/App && sed -i \"\" \"/CapacitorMlkitBarcodeScanning/d\" Podfile && pod install 2>&1 | grep -E \"Pod installation complete|rror\"'"

# The phone + watch pair: the first available one, or PAIR=<pair udid> from `xcrun simctl list pairs`.
if [ -n "${PHONE:-}" ]; then pair="$PHONE - $PHONE"; else
pair=$(ssh "$MAC" "$X; xcrun simctl list pairs -j 2>/dev/null" | python3 -c "
import json, sys, os
pairs = json.load(sys.stdin)['pairs']
want = os.environ.get('PAIR')
for k, p in pairs.items():
    if (want and k != want) or not p['phone']['name'].startswith('iPhone'): continue
    print(p['phone']['udid'], p['watch']['udid'], p['phone']['name'] + ' + ' + p['watch']['name']); break")
fi
read -r phone watch names <<< "$pair"
echo "== build for $names"
ssh "$MAC" "zsh -lc '$X; cd $DIR/frontend/ios/App && xcodebuild -workspace App.xcworkspace -scheme App -configuration Debug \
  -destination id=$phone -derivedDataPath $DD CODE_SIGN_IDENTITY=- CODE_SIGN_STYLE=Manual DEVELOPMENT_TEAM= PROVISIONING_PROFILE_SPECIFIER= build > /tmp/gmygym-sim.log 2>&1; rc=\$?
  grep -E \"error:|BUILD (SUCCEEDED|FAILED)\" /tmp/gmygym-sim.log | sort -u | head -20; exit \$rc'"

echo "== install, start, screenshots"
APP="$DD/Build/Products/Debug-iphonesimulator/App.app"
if [ "$watch" = - ]; then
  scripts/ios/mac-gui.sh "xcrun simctl boot $phone 2>/dev/null; xcrun simctl bootstatus $phone -b >/dev/null
    xcrun simctl terminate $phone com.serviggo.gmygym 2>/dev/null; xcrun simctl install $phone $APP && echo installed on $phone" 2>&1 | grep -v Malformed
  exit 0
fi
scripts/ios/mac-gui.sh "xcrun simctl uninstall $phone com.serviggo.gmygym 2>/dev/null; xcrun simctl boot $phone 2>/dev/null; xcrun simctl boot $watch 2>/dev/null
  xcrun simctl bootstatus $phone -b >/dev/null; xcrun simctl bootstatus $watch -b >/dev/null
  xcrun simctl install $phone $APP && xcrun simctl install $watch $APP/Watch/GmyGymWatch.app && echo installed
  xcrun simctl launch $phone com.serviggo.gmygym >/dev/null && sleep 12 && xcrun simctl io $phone screenshot /tmp/gmygym-phone.png >/dev/null
  xcrun simctl launch $watch com.serviggo.gmygym.watchkitapp >/dev/null && sleep 8 && xcrun simctl io $watch screenshot /tmp/gmygym-watch.png >/dev/null
  echo started" 2>&1 | grep -v Malformed
scp -q "$MAC:/tmp/gmygym-phone.png" "$SHOTS/phone.png"; scp -q "$MAC:/tmp/gmygym-watch.png" "$SHOTS/watch.png"
echo "screenshots: $SHOTS/phone.png $SHOTS/watch.png"
