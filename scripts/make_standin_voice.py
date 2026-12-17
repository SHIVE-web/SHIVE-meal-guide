"""Make a stand-in narration for inputs/script.txt with Piper TTS (offline).

Used only to build and time a video before the real voiceover exists. Every scene is
anchored to spoken words, so swapping in the recorded inputs/voice.mp3 later only
needs build_audio.py + a re-render.

    python3 scripts/make_standin_voice.py --model path/to/en_US-ryan-high.onnx
"""
import argparse, os, subprocess, tempfile, wave
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("--model", required=True)
ap.add_argument("--script", default="inputs/script.txt")
ap.add_argument("--out", default="inputs/voice_standin.mp3")
ap.add_argument("--speed", type=float, default=0.86, help="piper length scale (<1 is faster)")
ap.add_argument("--gap", type=float, default=0.22, help="seconds of silence between lines")
a = ap.parse_args()

import json
lines = [l.strip() for l in open(a.script, encoding="utf-8") if l.strip()]
# optional per-line spoken text (same words, extra commas) for lines the TTS slurs
say = {}
if os.path.exists("inputs/project.json"):
    say = json.load(open("inputs/project.json", encoding="utf-8")).get("tts_say", {})
chunks, sr = [], None
with tempfile.TemporaryDirectory() as tmp:
    for i, line in enumerate(lines):
        f = os.path.join(tmp, f"l{i:03d}.wav")
        subprocess.run(["piper", "-m", a.model, "--length-scale", str(a.speed), "-f", f],
                       input=say.get(str(i + 1), line).replace('"', "").encode(), check=True, capture_output=True)
        with wave.open(f) as w:
            sr = w.getframerate()
            x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)
        # trim piper's leading/trailing silence so the gap is ours
        nz = np.where(np.abs(x) > 300)[0]
        x = x[max(0, nz[0] - int(0.02 * sr)): nz[-1] + int(0.08 * sr)] if len(nz) else x
        k = int(0.005 * sr); x[:k] *= np.linspace(0, 1, k); x[-k:] *= np.linspace(1, 0, k)  # no clicks at the joins
        chunks += [x, np.zeros(int(a.gap * sr), np.float32)]
    y = np.concatenate(chunks)
    y = (y / np.abs(y).max() * 0.89 * 32767).astype(np.int16)
    wav = os.path.join(tmp, "all.wav")
    with wave.open(wav, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(y.tobytes())
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-b:a", "192k", a.out], check=True)
print(f"wrote {a.out}: {len(y) / sr:.1f}s from {len(lines)} lines")
