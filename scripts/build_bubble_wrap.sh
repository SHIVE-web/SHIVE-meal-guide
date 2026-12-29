#!/usr/bin/env bash
# Bubble Wrap Short, end to end -> outputs/bubble_wrap_short.mp4 (1080x1920, 30 fps, -14 LUFS)
#  voice: Fish Audio "Adrian" read of inputs/script.txt (taken from the screen recording, 105.6 s raw);
#         build_audio.py trims only the dead air between lines (natural pauses kept), result ~62.9 s
#  sfx:   make_ricks_audio.py sfx + bubble (bubble crackle, dull "won't pop" press) + the stock library
#  music: make_ricks_audio.py music: tension bed peaking on "scratch" and "craziest", dead stop after "popping"
#  scene: render/scenes/bubble_wrap.js (garage workshop + yard greenhouse + box maker, highway + dock, macro air bubble)
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/make_ricks_audio.py sfx
python3 scripts/make_ricks_audio.py bubble
python3 scripts/build_audio.py
python3 scripts/make_ricks_audio.py music
python3 scripts/build_audio.py
rm -rf build/segs
node render/render.mjs video-resume 4
python3 scripts/export_srt.py
node render/thumb.mjs previews/thumb_raw.png && ffmpeg -v error -y -i previews/thumb_raw.png -q:v 2 outputs/thumbnail_bubble_wrap.jpg
ffmpeg -hide_banner -i outputs/bubble_wrap_short.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
