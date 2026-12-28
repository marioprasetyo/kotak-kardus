#!/bin/sh
# Rebuild every object, two at a time so the computer stays usable:  sh blender/all.sh [names...]
cd "$(dirname "$0")/.." || exit 1
export KK_THREADS="${KK_THREADS:-4}"
[ $# -gt 0 ] || set -- stool desk curtains lamp toys clock desktop fan duck bus satchel footwear clothes hanging bed bedding wardrobe carton bookcase mug keepsake
printf '%s\n' "$@" | xargs -P 2 -I{} sh -c '/Applications/Blender.app/Contents/MacOS/Blender -b -P blender/build.py -- "{}" ${KK_PORTRAIT:+--portrait "$KK_PORTRAIT"} > "${TMPDIR:-/tmp}/kk-{}.log" 2>&1; grep -hE "MADE|SAVED|Error|File \"" "${TMPDIR:-/tmp}/kk-{}.log"'
python3 blender/pack.py public/models/*.glb
