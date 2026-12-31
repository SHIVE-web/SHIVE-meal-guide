#!/usr/bin/env bash
# Bridge Gap Short (expansion joints: "What happens when a bridge gets too hot?"), end to end
#   -> outputs/bridge_gap_stickman.mp4 (1080x1920, 30 fps, -14 LUFS, ~40.7 s)
#  voice: Kokoro TTS (offline, voice am_puck) of inputs/script.txt, one line at a time; the emotion tags become per-line
#         pitch/speed beats in inputs/project.json (hook up, taunts +3-4 st, smug quote down, shocked lines up);
#         every pause clamped to <= 0.18 s (max_gap). Kokoro model files: --model DIR (kokoro-v1.0.onnx + voices-v1.0.bin
#         from github.com/thewh1teagle/kokoro-onnx releases, model-files-v1.0)
#  sfx:   make_ricks_audio.py bridge (crowd laugh, cart bump, steel groan, saw, roadster horn) + the stock library
#  music: make_ricks_audio.py music: drone + 100 bpm pulse + a plucked comedy bounce (music_comedy), ducked to -22 dB
#         under the voice (music_duck_depth), swelling into the heatwave and the coaster, hard stop on "mouse"
#  look:  Poly Haven CC0 cliff / grass / cobblestone / brick PBR textures + sunflowers_puresky HDRI (scripts/polyhaven.py),
#         a Blender-modelled roadster (scripts/blender_prop.py roadster), surface.js grime/bump/roughness, softbox keys,
#         instance-scattered rocks/trees/grass/leaves/straw, and a Water2 river that reflects + refracts
#  scene: render/scenes/bridge_gap.js (one world, one moving take: river canyon, bridge A with the finger joint,
#         bridge B that groans and buckles, the town street, cafe, chicken coop, thermometer sign, angry sun)
set -euo pipefail
cd "$(dirname "$0")/.."
KOKORO=${KOKORO:?set KOKORO to the folder holding kokoro-v1.0.onnx and voices-v1.0.bin}
for t in cliff_side aerial_grass_rock cobblestone_floor_01 brick_wall_001; do python3 scripts/polyhaven.py tex $t 1k; done
python3 scripts/polyhaven.py hdri sunflowers_puresky 1k
python3 scripts/blender_prop.py roadster
python3 scripts/make_kokoro_voice.py --model "$KOKORO"
python3 scripts/make_ricks_audio.py bridge
python3 scripts/build_audio.py
python3 scripts/make_ricks_audio.py music
python3 scripts/build_audio.py
rm -rf build/segs
node render/render.mjs video-resume 4
ffmpeg -v error -y -i outputs/bridge_gap_short.mp4 -c:v libx264 -b:v 10M -maxrate 12M -bufsize 20M -preset slow -pix_fmt yuv420p -c:a copy -movflags +faststart outputs/bridge_gap_stickman.mp4
python3 scripts/export_srt.py
node render/thumb.mjs previews/thumb_raw.png && ffmpeg -v error -y -i previews/thumb_raw.png -q:v 2 outputs/thumbnail_bridge_gap.jpg
ffmpeg -hide_banner -i outputs/bridge_gap_stickman.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
