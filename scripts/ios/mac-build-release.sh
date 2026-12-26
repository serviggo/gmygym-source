#!/usr/bin/env bash
# Builds the App Store / TestFlight package of the gmygym iPhone app (watch app and widgets included) on the
# build Mac, signed by the team Xcode is signed in with. It stays on the Mac unless UPLOAD=1:
#
#   scripts/ios/mac-build-release.sh            build and sign, upload nothing
#   SIGN=1 scripts/ios/mac-build-release.sh     only sign the last compiled app again (Apple's servers time out at times)
#   UPLOAD=1 scripts/ios/mac-build-release.sh   upload the package the last run built, and build nothing
#
# "Automatic distribution" is on for the TestFlight group, so an upload reaches its testers by itself.
# App Store Connect takes every build number once: raise CURRENT_PROJECT_VERSION before the next upload.
set -euo pipefail
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
. scripts/ios/mac-ssd.sh   # everything on the Mac's build SSD, never its internal disk
DIR="$MAC_DIR"
X="$SSD_ENV"
TEAM="${TEAM:-5BK5LHUVV6}"
OUT="$SSD/gmygym-release"
RUBY='GEM_HOME=$(ls -d /opt/homebrew/Cellar/cocoapods/*/libexec | tail -1) /opt/homebrew/opt/ruby/bin/ruby'
export JOB=release

# export_as <export|upload> <folder>: signs the archive for the App Store, and sends it when asked to.
export_as() {
  scripts/ios/mac-gui.sh "$X; mkdir -p $OUT && cat > $OUT/$1.plist <<PL
<?xml version=\"1.0\" encoding=\"UTF-8\"?>
<!DOCTYPE plist PUBLIC \"-//Apple//DTD PLIST 1.0//EN\" \"http://www.apple.com/DTDs/PropertyLists-1.0.dtd\">
<plist version=\"1.0\"><dict><key>method</key><string>app-store-connect</string><key>destination</key><string>$1</string>
<key>teamID</key><string>$TEAM</string><key>signingStyle</key><string>automatic</string>
<key>manageAppVersionAndBuildNumber</key><false/><key>uploadSymbols</key><true/></dict></plist>
PL
xcodebuild -exportArchive -archivePath $OUT/gmygym.xcarchive -exportOptionsPlist $OUT/$1.plist -exportPath $OUT/$2 -allowProvisioningUpdates \
  > $OUT/$1.log 2>&1; rc=\$?; grep -E 'error:|EXPORT (SUCCEEDED|FAILED)|Upload succeeded' $OUT/$1.log | sort -u | head -20; exit \$rc"
}

if [ "${UPLOAD:-}" = 1 ]; then ssd_ready; echo "== upload"; export_as upload uploaded; exit; fi
if [ "${SIGN:-}" = 1 ]; then ssd_ready; echo "== sign for the App Store"; export_as export ipa; ssh "$MAC" "ls -lh $OUT/ipa"; exit; fi

scripts/ios/sync-to-mac.sh
echo "== web bundle"
ssh "$MAC" "zsh -lc '$X; cd $DIR/frontend && npm ci --no-audit --no-fund >/dev/null && npm run build:mobile:gmygym 2>&1 | grep -E \"media:|Mobile bundle|error|✖\"'"
echo "== watch, widgets, downloader"
ssh "$MAC" "zsh -lc '$X; cd $DIR/frontend && for s in add-asset-downloader add-watch-app add-widgets add-share-extension; do $RUBY ios/ci/\$s.rb; done'"
echo "== archive"
scripts/ios/mac-gui.sh "$X; mkdir -p $OUT; cd $DIR/frontend/ios/App && xcodebuild -workspace App.xcworkspace -scheme App -configuration Release \
  -destination generic/platform=iOS -derivedDataPath $DD-release -archivePath $OUT/gmygym.xcarchive DEVELOPMENT_TEAM=$TEAM CODE_SIGN_STYLE=Automatic \
  -allowProvisioningUpdates archive > $OUT/archive.log 2>&1; rc=\$?; grep -E 'error:|ARCHIVE (SUCCEEDED|FAILED)' $OUT/archive.log | sort -u | head -20; exit \$rc"
echo "== sign for the App Store"
export_as export ipa
ssh "$MAC" "ls -lh $OUT/ipa"
