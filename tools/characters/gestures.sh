#!/bin/bash
# (M22) What the islanders do as a fish comes in, or doesn't (src/game/CatchCheer.js; docs/m22/rod.md): six clips each for the men and
# the women, from Microsoft Rocketbox (MIT), baked on one man and one woman and packed in one small file all four play (their
# skeletons are the same but for size): public/models/characters/gestures.glb. Needs what players.sh needs.
#   tools/characters/gestures.sh [workdir]
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd); WORK=${1:-/tmp/rocketbox-players}
BLENDER=${BLENDER:-blender}
mkdir -p "$WORK" && cd "$WORK"
A=Assets/Animations/all_animations_max_motextr_static
# (what it's called here = the library's clip @first-last frame, 30 a second)
M=( pump=cheer_03@10-100 arms=cheer_04@3-146 pump2=cheer_05@4-100 clap=claphands_01@6-158 laugh=gestic_laugh_low@45-182 shrug=gestic_shrug_02@22-90 )
F=( pump=cheer_03@4-76 arms=cheer_05@4-162 pump2=cheer_04@30-160 clap=claphands_01@8-150 laugh=gestic_laugh_loud@8-136 shrug=gestic_shrug_02@14-106 )
bake() { # sex, avatar, clips
	local g=$1 av=$2; shift 2
	local list=() names=()
	for c in "$@"; do local f=${c#*=}; "$HERE/fetch.sh" "$A/${g}_${f%@*}.max.fbx"; list+=( "$A/${g}_${f%@*}.max.fbx@${f#*@}" ); names+=( "$g:${c%%=*}=${f%@*}" ); done
	"$HERE/fetch.sh" "Assets/Avatars/$av"
	"$BLENDER" -b --python "$HERE/convert.py" -- "Assets/Avatars/$av" none none "gestures-$g.glb" "${list[@]}"
	node "$HERE/gestures.mjs" "gestures-$g.glb" "${names[@]}" > "gestures-$g.json"
}
bake m Adults/Male_Adult_01/Export/Male_Adult_01.fbx "${M[@]}"
bake f Adults/Female_Party_01/Export/Female_Party_01.fbx "${F[@]}"
node "$HERE/gestures.mjs" --pack "$ROOT/public/models/characters/gestures.glb" gestures-m.json gestures-f.json
