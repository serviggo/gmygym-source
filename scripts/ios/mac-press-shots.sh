#!/usr/bin/env bash
# Takes the press screenshots on the build Mac: the iPhone app's screens, its widgets and the
# Apple Watch app, from the simulators, with example data. They land in brand/press/shots/
# (iphone/, widgets/, watch/), which brand/src/build_site.py lays out on the press page.
#
#   scripts/ios/mac-press-shots.sh              build the simulator apps first, then photograph
#   SKIP_BUILD=1 scripts/ios/mac-press-shots.sh the apps as they are installed now
#   OUT=<dir>                                   somewhere else than brand/press/shots
#
# How a screen is opened: the simulator build runs a script in its page when it is started with
# -GmygymPressScript <name> (ios/App/App/MainViewController.swift, compiled out of device builds);
# scripts/ios/press-scenes.mjs writes those scripts and the example profile. The widgets draw
# themselves with -GmyGymWidgetPreview (App/WidgetPreview.swift), the watch app shows its demo
# workout with -GmyGymWatchDemo (Watch/SessionStore.swift). No licensed exercise media is in any
# of them: the scenes use exercises with gmygym's own 3D movement only (see press-scenes.mjs).
set -euo pipefail
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
MAC="${MAC:-mac}"
OUT="${OUT:-brand/press/shots}"
X='export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer'
APP=com.serviggo.gmygym
WATCHAPP=com.serviggo.gmygym.watchkitapp
REMOTE=/tmp/gmygym-press
BUILT='/Volumes/MacBuild/gmygym-dd-sim/Build/Products/Debug-iphonesimulator/App.app'   # mac-build-sim.sh's

[ -n "${SKIP_BUILD:-}" ] || scripts/ios/mac-build-sim.sh

scenes=$(mktemp -d)
node scripts/ios/press-scenes.mjs "$scenes"
# The watch demo's animation: gmygym's own 3D bench press, as the phone would send it to a watch.
loop=$(node -e "import('./frontend/src/lib/anim3d-data.js').then(m => console.log('catalogue/media-afitapp/' + m.PLAYER.thumbs + m.ANIM3D['0025'] + '.loop.webp'))")
if command -v uv >/dev/null && [ -f "$loop" ]; then uv run -q --with pillow python scripts/ios/webp-to-gif.py "$loop" "$scenes/watch-clip.gif" >/dev/null; fi
ssh "$MAC" "rm -rf $REMOTE && mkdir -p $REMOTE/scenes $REMOTE/iphone $REMOTE/widgets $REMOTE/watch"
scp -q "$scenes"/* "$MAC:$REMOTE/scenes/"

# The phone + watch pair the simulator build installs on (mac-build-sim.sh picks the same one).
pair=$(ssh "$MAC" "$X; xcrun simctl list pairs -j 2>/dev/null" | python3 -c "
import json, sys, os
pairs = json.load(sys.stdin)['pairs']
want = os.environ.get('PAIR')
for k, p in pairs.items():
    if (want and k != want) or not p['phone']['name'].startswith('iPhone'): continue
    print(p['phone']['udid'], p['watch']['udid'], p['phone']['name'] + ' + ' + p['watch']['name']); break")
read -r phone watch names <<< "$pair"
echo "== $names"

ssh "$MAC" "zsh -lc '$X; set -e
P=$phone; W=$watch
xcrun simctl boot \$P 2>/dev/null || true; xcrun simctl boot \$W 2>/dev/null || true
xcrun simctl bootstatus \$P -b >/dev/null; xcrun simctl bootstatus \$W -b >/dev/null
xcrun simctl status_bar \$P override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3
# A fresh copy of the app, so nothing of an earlier run is left: a running session, or an older
# profile in the file the app keeps beside the storage of its page.
xcrun simctl terminate \$P $APP 2>/dev/null || true
xcrun simctl uninstall \$P $APP 2>/dev/null || true
xcrun simctl install \$P $BUILT
C=\$(xcrun simctl get_app_container \$P $APP data)
mkdir -p \"\$C/Documents/press\" && cp $REMOTE/scenes/*.js \"\$C/Documents/press/\"
run() { xcrun simctl terminate \$P $APP 2>/dev/null || true; xcrun simctl launch \$P $APP \"\$@\" >/dev/null; }

echo \"-- example profile\"
run -GmygymPressScript seed; sleep 20

echo \"-- iPhone screens\"
for s in \$(cat $REMOTE/scenes/scenes.txt); do
  run -GmygymPressScript \$s
  case \$s in exercise|workout|train-plan) sleep 28 ;; train-pick) sleep 20 ;; *) sleep 16 ;; esac
  xcrun simctl io \$P screenshot $REMOTE/iphone/\$s.png >/dev/null 2>&1 && echo \"   \$s\"
done

echo \"-- widgets\"
rm -rf \"\$C/Documents/widget-preview\"
run -GmyGymWidgetPreview
for i in \$(seq 1 40); do [ -f \"\$C/Documents/widget-preview/done.txt\" ] && break; sleep 1; done
cp \"\$C/Documents/widget-preview/\"*.png $REMOTE/widgets/ && ls $REMOTE/widgets | wc -l | xargs echo \"   pictures:\"
xcrun simctl terminate \$P $APP 2>/dev/null || true

echo \"-- Apple Watch\"
# A fresh copy here too: started without the demo it asks to send notifications, and that question
# stays on the screen of the watch, over everything, until someone answers it or the watch restarts.
xcrun simctl terminate \$W $WATCHAPP 2>/dev/null || true
xcrun simctl uninstall \$W $WATCHAPP 2>/dev/null || true
xcrun simctl shutdown \$W 2>/dev/null || true; xcrun simctl boot \$W; xcrun simctl bootstatus \$W -b >/dev/null
xcrun simctl install \$W $BUILT/Watch/GmyGymWatch.app
# Once to get the slow first start out of the way (a picture taken during it shows the launch logo).
xcrun simctl launch \$W $WATCHAPP -GmyGymWatchDemo -GmyGymWatchLang en >/dev/null; sleep 15
WD=\$(xcrun simctl get_app_container \$W $WATCHAPP data)
clip=; if [ -f $REMOTE/scenes/watch-clip.gif ]; then mkdir -p \"\$WD/tmp\" && cp $REMOTE/scenes/watch-clip.gif \"\$WD/tmp/clip.gif\" && clip=\"\$WD/tmp/clip.gif\"; fi
n=0
for spec in start:idle set:set animation:clip edit-weight:edit-weight rest:rest superset:superset weigh-in:weighin summary:summary; do
  n=\$((n+1)); file=\${spec%%:*}; s=\${spec#*:}
  xcrun simctl terminate \$W $WATCHAPP 2>/dev/null || true
  if [ \$s = clip ] && [ -z \"\$clip\" ]; then continue; fi
  # (zsh does not split a parameter into two words: the option and its path are given apart.)
  if [ -n \"\$clip\" ]; then xcrun simctl launch \$W $WATCHAPP -GmyGymWatchDemo -GmyGymWatchScreen \$s -GmyGymWatchLang en -GmyGymWatchDemoClip \"\$clip\" >/dev/null
  else xcrun simctl launch \$W $WATCHAPP -GmyGymWatchDemo -GmyGymWatchScreen \$s -GmyGymWatchLang en >/dev/null; fi
  sleep 7
  xcrun simctl io \$W screenshot $REMOTE/watch/\$n-\$file.png >/dev/null 2>&1 && echo \"   \$file\"
done
xcrun simctl terminate \$W $WATCHAPP 2>/dev/null || true
xcrun simctl status_bar \$P clear
'"

rm -rf "$OUT" && mkdir -p "$OUT"
scp -q -r "$MAC:$REMOTE/iphone" "$MAC:$REMOTE/widgets" "$MAC:$REMOTE/watch" "$OUT/"
echo "press screenshots in $OUT: $(find "$OUT" -name '*.png' | wc -l) pictures"
