"""Audio half of VIDEO BUILD MODE.

1. Decode + trim dead air from the voiceover (same filter as process_audio.py).
2. Align the script to the voice word by word (faster-whisper word timestamps).
3. Write per-beat pitch/tempo segments into inputs/audio_plan.json.
4. Run process_audio.py once with voice only, re-align the processed voice so
   captions and SFX land on the words as they are actually heard.
5. Add music, ambience and action SFX cues, run process_audio.py for the final mix.
6. Write build/timeline.json (words, lines, cues, duration) for the renderer.
"""
import argparse
import difflib
import json
import os
import re
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
sys.path.insert(0, HERE)
import process_audio as pa  # noqa: E402

# Beat map for the 14 spoken lines (8-beat retention flow).
# pitch_pct is passed straight to process_audio.py; speed is its tempo multiplier.
BEATS = [
    ("hook", 5.0, 1.00),        # 1 action hook
    ("hook", 4.0, 1.00),        # 2 supporting hook (question)
    ("scene", 0.0, 1.00),       # 3 setting the scene
    ("setback", -4.0, 0.96),    # 4 setback
    ("scene", 0.0, 1.00),       # 5 the build
    ("dialogue", 6.0, 1.00),    # 6 boy line
    ("dialogue", 3.0, 1.00),    # 7 grandpa line
    ("tense", -5.0, 0.95),      # 8 suspense right before the reveal
    ("payoff", 3.0, 1.00),      # 9 payoff
    ("payoff", 3.0, 1.00),      # 10
    ("payoff", 4.0, 1.00),      # 11
    ("wrap", 2.0, 1.00),        # 12 plain-language why
    ("wrap", 3.0, 1.00),        # 13
    ("punch", 3.0, 1.00),       # 14 dry punchline / loop
]

# (line, word, sfx, offset_s, volume). word=None -> line start.
SFX_CUES = [
    (1, "slammed", "thwump", -0.02, 0.60),
    (1, "fire", "flame_whoosh", -0.05, 0.38),
    (2, None, "soft_whoosh", 0.0, 0.18),
    (2, "flame", "pop", 0.0, 0.25),
    (3, None, "jungle", -0.1, 0.20),
    (4, None, "rain", -0.1, 0.22),
    (4, "rubbing", "rub_sticks", 0.0, 0.32),
    (5, "tiny", "carve", 0.1, 0.32),      # he sits down and starts carving
    (7, "watch", "soft_whoosh", 0.0, 0.18),
    (8, "slam", "thwump", -0.02, 0.65),
    (9, None, "soft_whoosh", -0.5, 0.22),  # camera pushes into the tube
    (9, "squeezed", "hiss_rise", -0.2, 0.30),
    (10, "lit", "ember_pop", 0.0, 0.40),
    (11, None, "soft_whoosh", -0.25, 0.2),  # camera pulls back out of the ember
    (11, "blow", "blow", 0.0, 0.35),
    (11, "fire", "flame_whoosh", -0.05, 0.42),
    (11, "fire", "fire_crackle", 0.2, 0.22),
    (12, "squeeze", "soft_whoosh", 0.0, 0.18),
    (13, "diesel", "engine_roar", -0.15, 0.45),
    (14, "watch", "soft_whoosh", -0.05, 0.26),  # whip-pan back to grandpa
]
# Cues that also shake the camera (strong physical impacts).
SHAKE = {"thwump": 1.0, "engine_roar": 0.55, "flame_whoosh": 0.35}

ACCENT_WORDS = {"slammed", "fire", "spark", "match", "flame", "rain", "forever", "plunger",
                "hot", "watch", "slam", "squeezed", "hotter", "oven", "lit", "burn", "diesel",
                "engine", "truck", "jungle", "trick", "again"}


def norm(w):
    return re.sub(r"[^a-z0-9']", "", w.lower().replace("’", "'"))


def read_script(path):
    lines = [l.strip() for l in open(path, encoding="utf-8") if l.strip()]
    words = []
    for li, line in enumerate(lines, start=1):
        for tok in line.split():
            if norm(tok):
                words.append({"line": li, "text": tok, "key": norm(tok)})
    return lines, words


_MODEL = None


def transcribe(path):
    global _MODEL
    from faster_whisper import WhisperModel
    if _MODEL is None:
        _MODEL = WhisperModel("base.en", device="cpu", compute_type="int8")
    import numpy as np
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                         stdout=subprocess.PIPE, check=True).stdout
    audio = np.frombuffer(pcm, dtype=np.float32)
    segs, _ = _MODEL.transcribe(audio, word_timestamps=True, beam_size=5, vad_filter=False,
                                initial_prompt=None)
    out = []
    for s in segs:
        for w in s.words:
            k = norm(w.word)
            if k:
                out.append({"key": k, "start": float(w.start), "end": float(w.end)})
    return out


def align(script_words, asr_words, total):
    a = [w["key"] for w in script_words]
    b = [w["key"] for w in asr_words]
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    res = [dict(w, start=None, end=None) for w in script_words]
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            res[blk.a + k]["start"] = asr_words[blk.b + k]["start"]
            res[blk.a + k]["end"] = asr_words[blk.b + k]["end"]
    # interpolate unmatched runs by character length
    i = 0
    n = len(res)
    while i < n:
        if res[i]["start"] is not None:
            i += 1
            continue
        j = i
        while j < n and res[j]["start"] is None:
            j += 1
        t0 = res[i - 1]["end"] if i > 0 else 0.0
        t1 = res[j]["start"] if j < n else total
        span = res[i:j]
        chars = sum(len(w["key"]) + 1 for w in span)
        t = t0
        for w in span:
            d = (t1 - t0) * (len(w["key"]) + 1) / chars
            w["start"], w["end"] = t, t + d
            t += d
        i = j
    for w in res:
        w["matched"] = True
    return res, sm.ratio()


def line_spans(words, nlines):
    spans = []
    for li in range(1, nlines + 1):
        ws = [w for w in words if w["line"] == li]
        spans.append({"line": li, "start": ws[0]["start"], "end": ws[-1]["end"]})
    return spans


def build_segments(spans, total):
    bounds = [0.0]
    for a, b in zip(spans, spans[1:]):
        bounds.append(round((a["end"] + b["start"]) / 2, 4))
    bounds.append(round(total, 4))
    segs = []
    for i, sp in enumerate(spans):
        beat, pitch, speed = BEATS[i] if i < len(BEATS) else ("wrap", 0.0, 1.0)
        segs.append({"start": bounds[i], "end": bounds[i + 1], "pitch_pct": pitch,
                     "speed": speed, "beat": beat, "line": sp["line"]})
    return segs


def find_word(words, line, word):
    ws = [w for w in words if w["line"] == line]
    if word is None:
        return ws[0]["start"]
    for w in ws:
        if w["key"] == word:
            return w["start"]
    raise KeyError(f"cue word {word!r} not in line {line}")


def run_process_audio(voice, plan_path, out):
    subprocess.run([sys.executable, os.path.join(HERE, "process_audio.py"), "--voice", voice,
                    "--plan", plan_path, "--out", out], check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--voice", default=None)
    ap.add_argument("--script", default="inputs/script.txt")
    ap.add_argument("--plan", default="inputs/audio_plan.json")
    ap.add_argument("--out", default="outputs/final_mix.mp3")
    ap.add_argument("--timeline", default="build/timeline.json")
    args = ap.parse_args()
    os.chdir(ROOT)

    voice = args.voice
    if voice is None:
        voice = "inputs/voice.mp3"
        if not os.path.exists(voice):
            voice = "inputs/voice_standin.mp3"
            print("!! inputs/voice.mp3 not found, using the generated stand-in voice", voice)
    lines, script_words = read_script(args.script)
    os.makedirs(os.path.dirname(args.timeline), exist_ok=True)
    os.makedirs("outputs", exist_ok=True)

    with tempfile.TemporaryDirectory() as tmp:
        base = os.path.join(tmp, "base.wav")
        trimmed = os.path.join(tmp, "trimmed.wav")
        pa.decode_to_wav(voice, base)
        pa.trim_silence_wav(base, trimmed)
        total = pa.get_wav_duration(trimmed)
        words, ratio = align(script_words, transcribe(trimmed), total)
        print(f"pass 1 alignment match ratio {ratio:.2f}, trimmed voice {total:.2f}s")
        spans = line_spans(words, len(lines))
        plan = {
            "trim_silence": True,
            "crossfade_ms": 20,
            "segments": build_segments(spans, total),
        }
        voice_plan = os.path.join(tmp, "voice_plan.json")
        json.dump(plan, open(voice_plan, "w"), indent=2)
        voice_only = os.path.join(tmp, "voice_processed.mp3")
        run_process_audio(voice, voice_plan, voice_only)

        pv = os.path.join(tmp, "voice_processed.wav")
        pa.decode_to_wav(voice_only, pv)
        vdur = pa.get_wav_duration(pv)
        words, ratio = align(script_words, transcribe(pv), vdur)
        print(f"pass 2 alignment match ratio {ratio:.2f}, processed voice {vdur:.2f}s")

    spans = line_spans(words, len(lines))
    sfx, cues = [], []
    for line, word, name, off, vol in SFX_CUES:
        t = max(0.0, find_word(words, line, word) + off)
        sfx.append({"time": round(t, 3), "file": f"assets/sfx/{name}.wav", "volume": vol,
                    "name": name, "line": line, "word": word})
        cues.append({"t": round(t, 3), "name": name, "shake": SHAKE.get(name, 0.0)})
    plan["music"] = {"file": "assets/music/curious_marimba.wav", "volume": 0.10}
    plan["sfx"] = sfx
    with open(args.plan, "w", encoding="utf-8") as f:
        json.dump(plan, f, indent=2)
    run_process_audio(voice, args.plan, args.out)

    for w in words:
        w["accent"] = w["key"].strip("'") in ACCENT_WORDS
    timeline = {
        "duration": vdur,
        "voice": voice,
        "lines": [dict(sp, text=lines[sp["line"] - 1]) for sp in spans],
        "words": [{k: w[k] for k in ("line", "text", "key", "start", "end", "accent")} for w in words],
        "cues": cues,
    }
    with open(args.timeline, "w", encoding="utf-8") as f:
        json.dump(timeline, f, indent=1)
    print(f"wrote {args.plan}, {args.out}, {args.timeline} ({vdur:.2f}s)")


if __name__ == "__main__":
    main()
