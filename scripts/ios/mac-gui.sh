#!/usr/bin/env bash
# Runs a command on the build Mac inside the logged-in user's desktop session (a one-off LaunchAgent),
# where the login keychain is open: code signing and Xcode's automatic provisioning fail over plain ssh
# ("User interaction is not allowed"). Prints the command's output and exits with its exit code.
#   scripts/ios/mac-gui.sh 'cd /Volumes/MacBuild/gmygym/frontend/ios/App && xcodebuild ...'
# JOB (default "job") names the LaunchAgent (com.serviggo.gmygym.<JOB>) and its folder (/tmp/gmygym-<JOB>),
# so a second kind of job (scripts/ios/mac-duo.sh folds the iPhone Duo simulator) never meets a build's.
set -euo pipefail
MAC="${MAC:-mac}"
JOB="${JOB:-job}"
cmd="$1"
ssh "$MAC" CMD="$(printf %q "$cmd")" JOB="$JOB" 'bash -s' <<'REMOTE'
set -u
label=com.serviggo.gmygym.$JOB; dir=/tmp/gmygym-$JOB; mkdir -p "$dir"; rm -f "$dir"/{log,rc}
printf '%s\n' "export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer" "$CMD" > "$dir/cmd.sh"
plist=~/Library/LaunchAgents/$label.plist; mkdir -p ~/Library/LaunchAgents
cat > "$plist" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyLists-1.0.dtd">
<plist version="1.0"><dict><key>Label</key><string>$label</string>
<key>ProgramArguments</key><array><string>/bin/zsh</string><string>-lc</string>
<string>zsh $dir/cmd.sh &gt; $dir/log 2&gt;&amp;1; echo \$? &gt; $dir/rc</string></array>
<key>RunAtLoad</key><true/></dict></plist>
PL
launchctl bootout gui/$(id -u)/$label 2>/dev/null
launchctl bootstrap gui/$(id -u) "$plist"
touch "$dir/log"; tail -n +1 -f "$dir/log" & t=$!
until [ -s "$dir/rc" ]; do sleep 2; done
sleep 1; kill $t; launchctl bootout gui/$(id -u)/$label 2>/dev/null; rm -f "$plist"
exit "$(cat "$dir/rc")"
REMOTE
