#!/usr/bin/env bash
# Rebuild the upgraded Cotton Candy Short end to end:
#   voice trim + SFX + mix -> 3D render (Three.js in headless Chromium) -> mastered audio (-11 LUFS, -1.8 dBTP) -> QA.
# The scene is render/scenes/cotton_candy.js; timing, SFX cues, captions and pitch live in inputs/project.json.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/build_audio.py                 # trims dead air, aligns words, writes build/timeline.json + outputs/final_mix.mp3
rm -rf build/segs
node render/render.mjs video-resume 4          # renders all frames in 4 workers, muxes, runs QA (decode, loudness, black/frozen frames)
cp outputs/cotton_candy_short.mp4 outputs/upgraded_video.mp4
python3 scripts/export_srt.py                  # captions file for upload
node render/thumb.mjs previews/thumb_raw.png && ffmpeg -v error -y -i previews/thumb_raw.png -q:v 2 outputs/thumbnail_cotton_candy.jpg
ffmpeg -i outputs/upgraded_video.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
