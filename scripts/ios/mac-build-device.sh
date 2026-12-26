#!/usr/bin/env bash
# Builds the gmygym iPhone app (with the Apple Watch app, widgets and animation downloader) on the build
# Mac and installs it on a phone, all from here:
#
#   scripts/ios/mac-build-device.sh               the gmygym.com build, on the first connected iPhone
#   SERVER=dev scripts/ios/mac-build-device.sh    a dev.gmygym.com build, for trying a change first
#   MANNEQUIN=bundle scripts/ios/mac-build-device.sh   with the mannequin player inside the app (a look at the
#                                                 new body before the live server has it; lib/anim3d.js)
#
# The owner's phone talks to the live server and its database (gmygym.com); dev is for development only.
#
# TEAM (default: the team Xcode is signed in with) signs it. A personal team cannot have universal
# links, NFC tag reading, an App Group or Sign in with Apple, so for one those are taken out of the
# Mac's copy before the build (the widgets and complications then have no shared state, and the Apple
# button says it did not work; the app copes). The copy is mirrored
# afresh by sync-to-mac.sh each run, so nothing of that comes back here.
set -euo pipefail
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
. scripts/ios/mac-ssd.sh   # everything on the Mac's build SSD, never its internal disk
DIR="$MAC_DIR"
X="$SSD_ENV"
RUBY='GEM_HOME=$(ls -d /opt/homebrew/Cellar/cocoapods/*/libexec | tail -1) /opt/homebrew/opt/ruby/bin/ruby'
build=$([ "${SERVER:-live}" = dev ] && echo build:mobile:gmygym-dev || echo build:mobile:gmygym)

scripts/ios/sync-to-mac.sh
echo "== web bundle ($build)"
ssh "$MAC" "zsh -lc '$X; cd $DIR/frontend && npm ci --no-audit --no-fund >/dev/null && VITE_MANNEQUIN=${MANNEQUIN:-} npm run $build 2>&1 | grep -E \"media:|Mobile bundle|error|✖\"'"

echo "== watch, widgets, downloader"
ssh "$MAC" "zsh -lc '$X; cd $DIR/frontend && for s in add-asset-downloader add-watch-app add-widgets add-share-extension; do $RUBY ios/ci/\$s.rb; done'"

team="${TEAM:-$(ssh "$MAC" "defaults read com.apple.dt.Xcode IDEProvisioningTeamByIdentifier" | awk -F' = ' '/teamID/ {gsub(/[ ;"]/, "", $2); print $2; exit}')}"
personal=$(ssh "$MAC" "defaults read com.apple.dt.Xcode IDEProvisioningTeamByIdentifier" | grep -B2 "teamID = $team;" | grep -c 'isFreeProvisioningTeam = 1' || true)
echo "== team $team$([ "$personal" = 1 ] && echo ' (personal: no universal links, NFC, App Group or Sign in with Apple)')"
if [ "$personal" = 1 ]; then
  ssh "$MAC" "cd $DIR/frontend/ios/App && for e in \$(find . -name '*.entitlements' -not -path './Pods/*'); do
    for k in com.apple.security.application-groups com.apple.developer.associated-domains com.apple.developer.nfc.readersession.formats com.apple.developer.applesignin; do
      /usr/libexec/PlistBuddy -c \"Delete :\$k\" \"\$e\" 2>/dev/null || true; done; done"
fi

phone="${PHONE:-$(ssh "$MAC" "$X; xcrun devicectl list devices 2>/dev/null" | awk '/physical/ && /iPhone/ {for (i=1;i<=NF;i++) if ($i ~ /^[0-9A-F]{8}-[0-9A-F]{16}$/) {print $i; exit}}')}"
[ -n "$phone" ] || { echo "no iPhone connected to the Mac" >&2; exit 1; }
echo "== build for $phone"
scripts/ios/mac-gui.sh "$X; cd $DIR/frontend/ios/App && xcodebuild -workspace App.xcworkspace -scheme App -configuration Debug \
  -destination id=$phone -derivedDataPath $DD DEVELOPMENT_TEAM=$team CODE_SIGN_STYLE=Automatic -allowProvisioningUpdates -allowProvisioningDeviceRegistration build \
  > /tmp/gmygym-job/device.log 2>&1; rc=\$?; grep -E 'error:|BUILD (SUCCEEDED|FAILED)' /tmp/gmygym-job/device.log | sort -u | head -20; exit \$rc"

echo "== install and start"
ssh "$MAC" "$X; xcrun devicectl device install app --device $phone $DD/Build/Products/Debug-iphoneos/App.app 2>&1 | grep -E 'bundleID|rror' ; xcrun devicectl device process launch --device $phone com.serviggo.gmygym 2>&1 | grep -E 'Launched|rror' | head -3"

# The Apple Watch, when one paired with the phone is connected (WATCH=<udid> picks one): built for it,
# which registers it with the team (the phone's build only registers the phone), then installed on it
# directly. The first time, the Mac has to be paired with it (`xcrun devicectl manage pair`, confirmed
# on the watch) and it needs Developer Mode on.
watch="${WATCH:-$(ssh "$MAC" "$X; xcrun devicectl list devices 2>/dev/null" | awk '/physical/ && /Watch/ && !/unavailable/ {for (i=1;i<=NF;i++) if ($i ~ /^[0-9A-F]{8}-[0-9A-F]{16}$/) {print $i; exit}}')}"
[ -n "$watch" ] || { echo "== no Apple Watch reachable (asleep, off the wrist or away): the phone only"; exit 0; }
echo "== watch app for $watch"
scripts/ios/mac-gui.sh "$X; cd $DIR/frontend/ios/App && xcodebuild -workspace App.xcworkspace -scheme GmyGymWatch -configuration Debug \
  -destination id=$watch -derivedDataPath $DD-watch DEVELOPMENT_TEAM=$team CODE_SIGN_STYLE=Automatic -allowProvisioningUpdates -allowProvisioningDeviceRegistration build \
  > /tmp/gmygym-job/watch.log 2>&1; rc=\$?; grep -E 'error:|BUILD (SUCCEEDED|FAILED)' /tmp/gmygym-job/watch.log | sort -u | head -20; exit \$rc"
ssh "$MAC" "$X; xcrun devicectl device install app --device $watch $DD-watch/Build/Products/Debug-watchos/GmyGymWatch.app 2>&1 | grep -E 'bundleID|rror' ; xcrun devicectl device process launch --device $watch com.serviggo.gmygym.watchkitapp 2>&1 | grep -E 'Launched|rror' | head -3"
