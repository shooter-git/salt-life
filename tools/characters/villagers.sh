#!/bin/bash
# (M22) Rebuild the villagers (game/Villagers.js: who lives on the island beside the traders) from Microsoft Rocketbox (MIT,
# https://github.com/microsoft/Microsoft-Rocketbox): an old fisherman, a woman with shells and fruit to sell, a boatman and a boy.
# One file each for every tier: 512² textures compressed for the graphics card (ktx2.mjs), the clothes' normals at 256² and the head's colour at 1024², as
# it's their faces you talk to. Needs what players.sh needs.
#   tools/characters/villagers.sh [workdir]
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd); WORK=${1:-/tmp/rocketbox-villagers}
BLENDER=${BLENDER:-blender}
mkdir -p "$WORK" && cd "$WORK"
# avatar : clip set (m / f) : output name : what they do beside standing, walking, talking and waving (cut: @first-last)
AVATARS=(
	"Adults/Male_Adult_05:m:villager-ezra:work_mid@1-121 sit_chair_idle_relaxed_01@1-121"
	"Adults/Female_Adult_03:f:villager-inez:work_table@1-121"
	"Adults/Male_Adult_12:m:villager-cleve:work_table@1-121"
	"Children/Male_Child_02:m:villager-toby:umbrella_idle_01@1-121"
)
STATIC=( idle_neutral_01@1-121 gestic_talk_relaxed_01@1-151 wave_01 )
MOVING=( walk_neutral_01 )
A=Assets/Animations
: > files
for a in "${AVATARS[@]}"; do
	IFS=: read -r d g out own <<< "$a"; n=$(basename "$d")
	echo "Assets/Avatars/$d/Export/$n.fbx" >> files
	gh api "repos/microsoft/Microsoft-Rocketbox/contents/Assets/Avatars/$d/Textures" --jq '.[].name' | sed "s#^#Assets/Avatars/$d/Textures/#" | tee "$n.tex" >> files
	for c in "${STATIC[@]}" $own; do echo "$A/all_animations_max_motextr_static/${g}_${c%@*}.max.fbx"; done >> files
	for c in "${MOVING[@]}"; do echo "$A/all_animations_max_motextr_xy/${g}_$c.max.fbx"; done >> files
done
sort -u files | tr '\n' '\0' | xargs -0 -P 8 -n 1 "$HERE/fetch.sh"
mkdir -p "$ROOT/public/models/characters"
for a in "${AVATARS[@]}"; do
	IFS=: read -r d g out own <<< "$a"; n=$(basename "$d")
	[ -n "$ONLY" ] && [ "$ONLY" != "$out" ] && continue
	p=$(grep -o '[^/]*_body_color.tga' "$n.tex" | sed 's/_body_color.tga//')
	for S in 512 1024; do "$HERE/textures.sh" "Assets/Avatars/$d/Textures" "tex$S/$p" "$p" $S > /dev/null; done
	cp "tex1024/$p/${p}_head_color.jpg" "tex512/$p/"
	${MAGICK:-magick} "tex512/$p/${p}_body_normal.jpg" -resize 256x256 -quality 92 "tex512/$p/${p}_body_normal.jpg"
	clips=()
	for c in "${STATIC[@]}" $own; do f=${c%@*}; r=${c#"$f"}; clips+=( "$A/all_animations_max_motextr_static/${g}_$f.max.fbx$r" ); done
	for c in "${MOVING[@]}"; do clips+=( "$A/all_animations_max_motextr_xy/${g}_$c.max.fbx" ); done
	"$BLENDER" -b --python "$HERE/convert.py" -- "Assets/Avatars/$d/Export/$n.fbx" "tex512/$p" "$p" "$WORK/$out.glb" "${clips[@]}" > "$out.log" 2>&1
	grep -E "NO ACTION|IN PLACE|SCALED|EXPORTED" "$out.log"
	node "$HERE/ktx2.mjs" "$WORK/$out.glb" "tex512/$p" "$ROOT/public/models/characters/$out.glb"
done
