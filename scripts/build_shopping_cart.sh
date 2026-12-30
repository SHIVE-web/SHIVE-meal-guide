#!/usr/bin/env bash
# Shopping Cart Short v3 (Sylvan Goldman, 1937), end to end -> outputs/shopping_cart_v3.mp4 (1080x1920, 30 fps, -14 LUFS, ~51.3 s)
#  voice: Fish Audio read of inputs/script.txt at normal speed (1.0x), every pause clamped to <= 0.18 s (max_gap)
#  look:  render/lib/surface.js - procedural fbm grime, bump maps, roughness variation, softbox (RectAreaLight) keys,
#         instance-scattered props, and Water2 puddles that reflect and refract (v2's 63.6 s cut is inputs/archive/shopping_cart_v2)
#  sfx:   make_ricks_audio.py sfx + cart (squeaky wheel, wrench clank, apron thud) + the stock library
#  music: make_ricks_audio.py music: tension/comedy bed ducked to -22 dB under the voice (music_duck_depth), hard stop after "trailer"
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
ffmpeg -v error -y -i outputs/shopping_cart_short.mp4 -c:v libx264 -b:v 10M -maxrate 12M -bufsize 20M -preset slow -pix_fmt yuv420p -c:a copy -movflags +faststart outputs/shopping_cart_v3.mp4
python3 scripts/export_srt.py
node render/thumb.mjs previews/thumb_raw.png && ffmpeg -v error -y -i previews/thumb_raw.png -q:v 2 outputs/thumbnail_shopping_cart.jpg
ffmpeg -hide_banner -i outputs/shopping_cart_v3.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
