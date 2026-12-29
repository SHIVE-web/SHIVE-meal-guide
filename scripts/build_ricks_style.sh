#!/usr/bin/env bash
# Ricks-style Cotton Candy Short, end to end -> outputs/ricks_style_cotton_candy.mp4 (1080x1920, 30 fps, -14 LUFS)
#
#  1. synth SFX (spin-up, fabric grab, metal hum, smug chuckle, "?" pop, counter ticks, turbine, riser,
#     irony sting, slide-snap, sub drop)                                   scripts/make_ricks_audio.py sfx
#  2. voice: silence trim, every pause between words clamped (max_gap in inputs/project.json),
#     pitch beats, presence EQ + light compression, word alignment, narration-energy track,
#     SFX cue map, timeline                                                scripts/build_audio.py
#  3. music bed: low drone + 100 bpm pulse, ducked under every word, rising into 68,655 and the twist,
#     dead stop for the final freeze; about 22 dB under the voice          scripts/make_ricks_audio.py music
#  4. mix again with the bed, render the 3D scene (Three.js in headless Chromium), master to -14 LUFS with a
#     true-peak limiter, QA (decode, loudness, black/frozen frames)        render/render.mjs + render/scenes/cotton_candy.js
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/make_ricks_audio.py sfx
python3 scripts/build_audio.py
python3 scripts/make_ricks_audio.py music
python3 scripts/build_audio.py
rm -rf build/segs
node render/render.mjs video-resume 4
cp outputs/cotton_candy_short.mp4 outputs/ricks_style_cotton_candy.mp4
python3 scripts/export_srt.py
ffmpeg -hide_banner -i outputs/ricks_style_cotton_candy.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
