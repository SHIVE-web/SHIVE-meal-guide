#!/usr/bin/env bash
# VIDEO BUILD MODE: inputs/script.txt + inputs/voice.mp3 + inputs/project.json -> outputs/<project>_short.mp4
# Falls back to inputs/voice_standin.mp3 (generated TTS) when inputs/voice.mp3 is missing.
set -euo pipefail
cd "$(dirname "$0")"

pip install -q numpy scipy faster-whisper >/dev/null
[ -d render/node_modules ] || (cd render && npm install --silent)

python3 scripts/make_assets.py            # music bed + SFX (procedural)
python3 scripts/build_audio.py "$@"       # align, pitch/tempo plan, process_audio.py mix, timeline
node render/render.mjs preview            # stills for QA -> previews/
node render/render.mjs video --workers 4  # frames -> outputs/<project>_short.mp4
