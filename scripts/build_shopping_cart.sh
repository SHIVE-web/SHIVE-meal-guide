#!/usr/bin/env bash
# Shopping Cart Short (Sylvan Goldman, 1937), end to end -> outputs/shopping_cart_viral.mp4 (1080x1920, 30 fps, -14 LUFS)
#  voice: Fish Audio read of inputs/script.txt (taken from the screen recording, 72.9 s raw);
#         project.json max_gap 0.18 clamps every pause to <= 0.18 s (asked for this video), result ~51 s
#  sfx:   make_ricks_audio.py sfx + cart (squeaky wheel, wrench clank, apron thud) + the stock library
#  music: make_ricks_audio.py music: ducked tension/comedy bed peaking on "saturday" and "floor", hard stop after "trailer"
#  scene: render/scenes/shopping_cart.js (Goldman's store + top-down aisle maze, back office folding chair, rival's street)
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/make_ricks_audio.py sfx
python3 scripts/make_ricks_audio.py cart
python3 scripts/build_audio.py
python3 scripts/make_ricks_audio.py music
python3 scripts/build_audio.py
rm -rf build/segs
node render/render.mjs video-resume 4
cp outputs/shopping_cart_short.mp4 outputs/shopping_cart_viral.mp4
python3 scripts/export_srt.py
node render/thumb.mjs previews/thumb_raw.png && ffmpeg -v error -y -i previews/thumb_raw.png -q:v 2 outputs/thumbnail_shopping_cart.jpg
ffmpeg -hide_banner -i outputs/shopping_cart_viral.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
