#!/usr/bin/env bash
# The gmygym app on an iPhone Duo simulator on the build Mac: build it, put the example profile in, open a screen,
# fold the phone and photograph either display, all from here.
#
#   scripts/ios/mac-duo.sh udid                  the simulator's id (made the first time: "iPhone Duo gmygym")
#   scripts/ios/mac-duo.sh build                 mac-build-sim.sh for this phone alone (dev.gmygym.com build)
#   scripts/ios/mac-duo.sh scenes                the example profile and screens of press-scenes.mjs into the app
#   scripts/ios/mac-duo.sh run <scene> [args]    (re)start the app running that scene (seed, home, workout, ...)
#   scripts/ios/mac-duo.sh fold closed|partial|open|rotate
#   scripts/ios/mac-duo.sh shot outer|inner <file.png>
#
# The iPhone Duo needs Apple's own simulator runtime (iOS 27.2, iPhone19-4): the plain iOS 27.2 runtime calls the
# device incompatible. This project has a simulator of its own, so it never shares one with another project on the
# Mac (two devices of one name also break `xcodebuild -destination name=`): always by its id.
#
# Folding: simctl cannot. Xcode's Device Hub can (Closed, Partially Open, Open, Rotate Right), so the buttons are
# pressed by AppleScript inside the Mac's desktop session (mac-gui.sh, a LaunchAgent of its own: JOB=duo-gui). Device
# Hub shows one device at a time: this phone is picked in its list first. Other projects fold their own Duo through the
# same Device Hub, so tell them before you fold. Never `simctl io ... screenConfig ... power off`: it crashes the
# simulator's shell. The open (inner) display wakes a few seconds after unfolding; a black picture is about 100 KB,
# so a shot is retried until it is larger. Photographing the inner display while folded hangs: shot inner refuses.
set -euo pipefail
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
MAC="${MAC:-mac}"
NAME="${DUO_NAME:-iPhone Duo gmygym}"
X='export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer'
APP=com.serviggo.gmygym
STATE=/tmp/gmygym-duo        # on the Mac: the scenes, the last fold
here="$(cd "$(dirname "$0")" && pwd)"

udid() {
  local id
  id=$(ssh "$MAC" "$X; xcrun simctl list devices -j" | python3 -c "
import json, sys
for rt, ds in json.load(sys.stdin)['devices'].items():
    for d in ds:
        if d['name'] == sys.argv[1] and d['isAvailable']: print(d['udid']); sys.exit()" "$NAME")
  if [ -z "$id" ]; then
    id=$(ssh "$MAC" "$X; xcrun simctl create '$NAME' com.apple.CoreSimulator.SimDeviceType.iPhone-Duo com.apple.CoreSimulator.SimRuntime.iOS-27-2-iPhone19-4")
  fi
  echo "$id"
}

# The two displays' framebuffers: the smaller (1398 px wide) is the outer one, the larger (2007 px) the inner one.
display() {
  ssh "$MAC" "$X; xcrun simctl io $1 enumerate" | python3 -c "
import sys, re
want, cur, cls = sys.argv[1], None, None
for line in sys.stdin:
    m = re.search(r'UUID: (\S+)', line)
    if m: cur, cls = m.group(1), None; continue
    m = re.search(r'Display class: (\d+)', line)
    if m: cls = m.group(1); continue
    m = re.search(r'Default width: (\d+)', line)
    if m and cls == '0':
        w = int(m.group(1))
        if (want == 'outer' and w < 1700) or (want == 'inner' and w >= 1700): print(cur); break" "$2"
}

cmd="${1:-}"; shift || true
case "$cmd" in
  udid) udid ;;
  build)
    id=$(udid)
    ssh "$MAC" "while pgrep -x xcodebuild >/dev/null; do echo 'waiting for another build on the Mac'; sleep 20; done"
    PHONE="$id" "$here/mac-build-sim.sh" ;;
  scenes)
    id=$(udid); tmp=$(mktemp -d)
    node "$here/press-scenes.mjs" "$tmp" >/dev/null
    for f in "$here"/duo-scenes/*.js; do [ -e "$f" ] && cp "$f" "$tmp/"; done
    ssh "$MAC" "rm -rf $STATE/scenes && mkdir -p $STATE/scenes"
    scp -q "$tmp"/*.js "$MAC:$STATE/scenes/"
    ssh "$MAC" "$X; C=\$(xcrun simctl get_app_container $id $APP data) && mkdir -p \"\$C/Documents/press\" && cp $STATE/scenes/*.js \"\$C/Documents/press/\" && ls \"\$C/Documents/press\" | tr '\n' ' '"; echo ;;
  run)
    id=$(udid); scene="$1"; shift
    ssh "$MAC" "$X; xcrun simctl terminate $id $APP 2>/dev/null; xcrun simctl launch $id $APP -GmygymPressScript $scene $* >/dev/null && echo started $scene" ;;
  fold)
    id=$(udid)
    case "${1:-}" in rotate) n=4 ;; closed) n=5 ;; partial) n=6 ;; open) n=7 ;; *) echo "fold closed|partial|open|rotate" >&2; exit 2 ;; esac
    # The path to the controls was looked up once (walking `entire contents` takes minutes).
    # `open` brings Device Hub's window back when it was closed (the process keeps running without one).
    JOB=duo-gui "$here/mac-gui.sh" "mkdir -p $STATE; HP=\$(cat $STATE/hub.pid 2>/dev/null); if [ -z \"\$HP\" ] || ! ps -p \$HP -o command= | grep -q DeviceHub; then
  pgrep -x DeviceHub | sort > $STATE/hub.before; open -n -a /Applications/Xcode.app/Contents/Applications/DeviceHub.app; sleep 12
  HP=\$(pgrep -x DeviceHub | sort | comm -13 $STATE/hub.before - | head -1); echo \$HP > $STATE/hub.pid; fi; echo hub \$HP; [ -n \"\$HP\" ] || exit 1
osascript <<AS
tell application \"System Events\" to tell (first process whose unix id is \$HP)
  set frontmost to true
  repeat 60 times
    if (count of windows) > 0 then exit repeat
    delay 0.5
  end repeat
  delay 4
  -- the window is named after the device it shows: picked already, nothing to select
  set found to (name of window 1 contains \"$NAME\")
  if not found then
  repeat with n from (count of rows of outline 1 of scroll area 1 of group 1 of splitter group 1 of group 1 of splitter group 1 of group 1 of window 1) to 1 by -1
    try
      set k to button 1 of UI element 1 of row n of outline 1 of scroll area 1 of group 1 of splitter group 1 of group 1 of splitter group 1 of group 1 of window 1
      if (value of k) as text is \"Collapsed\" then
        perform action \"AXPress\" of k
        delay 1
      end if
    end try
  end repeat
  repeat with r in rows of outline 1 of scroll area 1 of group 1 of splitter group 1 of group 1 of splitter group 1 of group 1 of window 1
    set t to \"\"
    try
      set t to (value of every static text of UI element 1 of r) as text
    end try
    if t contains \"$NAME\" then
      select r
      set found to true
      delay 2
      exit repeat
    end if
  end repeat
  end if
  if not found then
    set o to \"\"
    repeat with r in rows of outline 1 of scroll area 1 of group 1 of splitter group 1 of group 1 of splitter group 1 of group 1 of window 1
      try
        set o to o & ((value of every static text of UI element 1 of r) as text) & \" / \"
      end try
    end repeat
    error \"list: \" & o
  end if
  if not found then error \"$NAME is not in Device Hub's list (is it booted?)\"
  perform action \"AXPress\" of button $n of group 3 of splitter group 1 of group 1 of splitter group 1 of group 1 of window 1
end tell
AS
[ \$? = 0 ] || exit 1
sleep 5; mkdir -p $STATE; echo $1 > $STATE/fold; echo folded: $1" ;;
  shot)
    id=$(udid); which="$1"; out="$2"
    if [ "$which" = inner ] && [ "$(ssh "$MAC" "cat $STATE/fold 2>/dev/null")" = closed ]; then
      echo "the phone is closed: its inner display cannot be photographed (it hangs)" >&2; exit 1
    fi
    d=$(display "$id" "$which")
    [ -n "$d" ] || { echo "no $which display found" >&2; exit 1; }
    ssh "$MAC" "$X; for i in 1 2 3 4 5 6 7 8; do rm -f $STATE/shot.png; perl -e 'alarm shift; exec @ARGV' 30 xcrun simctl io $id screenshot --display=$d $STATE/shot.png >/dev/null 2>&1
      s=\$(stat -f %z $STATE/shot.png 2>/dev/null || echo 0); [ \"\$s\" -gt 200000 ] && exit 0; sleep 3; done; echo 'only black pictures' >&2; exit 1"
    scp -q "$MAC:$STATE/shot.png" "$out" && echo "$out" ;;
  *) sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;;
esac
