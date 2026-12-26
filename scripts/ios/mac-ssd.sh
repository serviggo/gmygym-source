# Sourced by the iOS scripts. Owner, 2026-12-03: every build and deployment runs from the external SSD
# on the Mac, never from its internal disk. The SSD is an APFS image on the KIOXIA drive mounted at
# /Volumes/MacBuild. The code copy, build output, npm and CocoaPods caches all live there.
# ssd_ready mounts it if it is plugged in but not mounted. Otherwise it stops the job, so nothing
# falls back to the internal disk. (A path under /Volumes on a missing drive would write to the internal one.)
MAC="${MAC:-mac}"
SSD=/Volumes/MacBuild
MAC_DIR="${MAC_DIR:-$SSD/gmygym}"          # the code copy (was ~/Desktop/gmygym until 2026-12-03)
DD="$SSD/gmygym-dd"                        # device build output
DD_SIM="$SSD/gmygym-dd-sim"                # simulator build output
SSD_ENV="export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer npm_config_cache=$SSD/cache/npm CP_CACHE_DIR=$SSD/cache/cocoapods"

ssd_ready() {
  case "$MAC_DIR" in "$SSD"/*) ;; *) echo "MAC_DIR must be on $SSD (got $MAC_DIR)" >&2; exit 1;; esac
  ssh "$MAC" "mount | grep -q ' on $SSD ' || { [ -d /Volumes/KIOXIA/MacBuild.sparsebundle ] && hdiutil attach -nobrowse -mountpoint $SSD /Volumes/KIOXIA/MacBuild.sparsebundle >/dev/null; }
    mount | grep -q ' on $SSD ' && mkdir -p $SSD/cache/npm $SSD/cache/cocoapods '$MAC_DIR'" || {
    echo "The build SSD ($SSD on the KIOXIA drive) is not mounted on the Mac. Plug the drive in. Nothing was built: builds never use the internal disk." >&2
    exit 1
  }
}
