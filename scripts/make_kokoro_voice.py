#!/usr/bin/env python3
"""Narration from inputs/script.txt with Kokoro TTS (offline, 82M model), one line at a time -> inputs/voice.mp3.

The emotion per line comes later from project.json beats (pitch/speed per line) in build_audio.py; here each line
only gets its base read speed (project.json "tts": {"voice", "speed", "line_speed": {line: speed}, "say": {line: text}}).
  python3 scripts/make_kokoro_voice.py --model DIR   (DIR holds kokoro-v1.0.onnx + voices-v1.0.bin)
"""
import argparse, json, os, subprocess, tempfile
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
ap = argparse.ArgumentParser(); ap.add_argument("--model", required=True); ap.add_argument("--gap", type=float, default=0.25)
a = ap.parse_args()
pj = json.load(open("inputs/project.json", encoding="utf-8")); cfg = pj.get("tts", {})
k = Kokoro(os.path.join(a.model, "kokoro-v1.0.onnx"), os.path.join(a.model, "voices-v1.0.bin"))
lines = [l.strip() for l in open("inputs/script.txt", encoding="utf-8") if l.strip()]
out, sr = [], 24000
for i, line in enumerate(lines, 1):
    text = cfg.get("say", {}).get(str(i), line)
    spd = cfg.get("line_speed", {}).get(str(i), cfg.get("speed", 1.1))
    voice = cfg.get("line_voice", {}).get(str(i), cfg.get("voice", "am_puck"))
    x, sr = k.create(text, voice=voice, speed=spd, lang="en-us")
    out += [x, np.zeros(int(a.gap * sr), np.float32)]
    print(f"{i:2d} {len(x)/sr:5.2f}s {voice} x{spd}  {text}")
with tempfile.TemporaryDirectory() as tmp:
    w = os.path.join(tmp, "v.wav"); sf.write(w, np.concatenate(out), sr)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", w, "-ar", "44100", "-b:a", "192k", "inputs/voice.mp3"], check=True)
print("wrote inputs/voice.mp3")
