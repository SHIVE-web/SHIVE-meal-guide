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

# Per-video settings live in inputs/project.json:
#   beats:      one [beat, pitch_pct, speed] per script line (pitch_pct: 100 = one octave)
#   sfx_cues:   [line, word|null, sfx, offset_s, volume] (word=null -> line start)
#   shake:      {sfx: strength} cues that also shake the camera
#   accent_words, music {file, volume}
PROJECT = {}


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
        beats = PROJECT["beats"]
        beat, pitch, speed = beats[i] if i < len(beats) else ("wrap", 0.0, 1.0)
        segs.append({"start": bounds[i], "end": bounds[i + 1], "pitch_pct": pitch,
                     "speed": speed, "beat": beat, "line": sp["line"]})
    return segs


def apply_word_fx(segs, words, fx_list):
    """split line segments around single words and give the word its own pitch/speed accent.
    fx: [line, word, pitch_add, speed_mult, (pre_s, post_s)] - pitch adds to the line's pitch."""
    for fx in fx_list:
        line, word, padd, smul = fx[:4]
        pre, post = (fx[4], fx[5]) if len(fx) > 5 else (0.03, 0.06)
        key, _, nth = word.partition("#")
        hits = [w for w in words if w["line"] == line and w["key"] == key]
        w = hits[int(nth or 1) - 1]
        a, b = w["start"] - pre, w["end"] + post
        out = []
        for sg in segs:
            if sg["line"] != line or b <= sg["start"] or a >= sg["end"]:
                out.append(sg)
                continue
            lo, hi = max(a, sg["start"]), min(b, sg["end"])
            if lo - sg["start"] > 0.03:
                out.append(dict(sg, end=round(lo, 4)))
            out.append(dict(sg, start=round(lo, 4), end=round(hi, 4), pitch_pct=sg["pitch_pct"] + padd,
                            speed=round(sg["speed"] * smul, 4), beat=sg["beat"] + "+" + key))
            if sg["end"] - hi > 0.03:
                out.append(dict(sg, start=round(hi, 4)))
            else:
                out[-1]["end"] = sg["end"]
        segs = out
    return segs


def clamp_pitch(segs):
    """keep every shift inside +-pitch_clamp_st semitones so formants stay natural (1 st = 8.33 pitch_pct)."""
    lim = float(PROJECT.get("pitch_clamp_st", 5.0)) * 100.0 / 12.0
    for sg in segs:
        if abs(sg["pitch_pct"]) > lim:
            print(f"!! clamping line {sg['line']} pitch {sg['pitch_pct']} to +-{lim:.1f}")
            sg["pitch_pct"] = round(max(-lim, min(lim, sg["pitch_pct"])), 2)
    return segs


def find_word(words, line, word):
    ws = [w for w in words if w["line"] == line]
    if word is None:
        return ws[0]["start"]
    word, _, nth = word.partition("#")  # "word#2" = second occurrence in the line
    hits = [w for w in ws if w["key"] == word]
    if len(hits) >= int(nth or 1):
        return hits[int(nth or 1) - 1]["start"]
    raise KeyError(f"cue word {word!r} not in line {line}")


def run_process_audio(voice, plan_path, out):
    subprocess.run([sys.executable, os.path.join(HERE, "process_audio.py"), "--voice", voice,
                    "--plan", plan_path, "--out", out], check=True)


def clamp_gaps(wav_in, wav_out, words, max_gap, speeds):
    """Shorten every pause between words to max_gap seconds of FINAL (sped-up) time: cut the middle of the
    pause and crossfade 8 ms, so word edges and breaths at the clause ends stay untouched."""
    import wave, numpy as np
    with wave.open(wav_in, "rb") as f:
        sr, n = f.getframerate(), f.getnframes(); x = np.frombuffer(f.readframes(n), dtype=np.int16).astype(np.float32)
    keep, pos, cut_total = [], 0, 0.0
    xf = int(0.008 * sr)
    for a, b in zip(words, words[1:]):
        thr = max_gap * float(speeds.get(a["line"], 1.0))
        g = b["start"] - a["end"]
        if g <= thr + 0.01:
            continue
        c0 = int((a["end"] + thr / 2) * sr); c1 = int((b["start"] - thr / 2) * sr)
        if c1 - c0 <= 2 * xf or c0 <= pos:
            continue
        keep.append((pos, c0 + xf)); pos = c1 - xf; cut_total += (c1 - c0) / sr
    keep.append((pos, len(x)))
    out = x[keep[0][0]:keep[0][1]].copy()
    ramp = np.linspace(0, 1, xf, dtype=np.float32)
    for s0, s1 in keep[1:]:
        seg = x[s0:s1].copy()
        out[-xf:] = out[-xf:] * (1 - ramp) + seg[:xf] * ramp
        out = np.concatenate([out, seg[xf:]])
    with wave.open(wav_out, "wb") as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(sr); f.writeframes(np.clip(out, -32768, 32767).astype(np.int16).tobytes())
    return cut_total


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--voice", default=None)
    ap.add_argument("--script", default="inputs/script.txt")
    ap.add_argument("--plan", default="inputs/audio_plan.json")
    ap.add_argument("--out", default="outputs/final_mix.mp3")
    ap.add_argument("--timeline", default="build/timeline.json")
    ap.add_argument("--project", default="inputs/project.json")
    args = ap.parse_args()
    os.chdir(ROOT)
    PROJECT.update(json.load(open(args.project, encoding="utf-8")))
    SFX_CUES = PROJECT["sfx_cues"]
    SHAKE = PROJECT.get("shake", {})
    ACCENT_WORDS = set(PROJECT.get("accent_words", []))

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
        trim_keep, trim_db = float(PROJECT.get("trim_keep", 0.25)), float(PROJECT.get("trim_db", -42))
        pa.trim_silence_wav(base, trimmed, min_silence_dur=trim_keep, silence_thresh_db=trim_db)
        total = pa.get_wav_duration(trimmed)
        words, ratio = align(script_words, transcribe(trimmed), total)
        print(f"pass 1 alignment match ratio {ratio:.2f}, trimmed voice {total:.2f}s")
        if PROJECT.get("max_gap"):  # tighten every pause between words to max_gap (final time)
            speeds = {i + 1: bt[2] for i, bt in enumerate(PROJECT.get("beats", []))}
            tight = os.path.abspath("build/voice_tight.wav")
            cut = clamp_gaps(trimmed, tight, words, float(PROJECT["max_gap"]), speeds)
            trimmed = voice = tight
            total = pa.get_wav_duration(trimmed)
            words, ratio = align(script_words, transcribe(trimmed), total)
            print(f"gap clamp: cut {cut:.2f}s of pauses, re-aligned {ratio:.2f}, voice {total:.2f}s")
        spans = line_spans(words, len(lines))
        plan = {
            "trim_silence": True,
            "trim_keep": trim_keep,
            "trim_db": trim_db,
            "crossfade_ms": PROJECT.get("crossfade_ms", 20),
            "segments": clamp_pitch(apply_word_fx(build_segments(spans, total), words, PROJECT.get("word_fx", []))),
        }
        if PROJECT.get("voice_eq"):
            plan["voice_eq"] = PROJECT["voice_eq"]
        if PROJECT.get("stretch_engine"):
            plan["stretch_engine"] = PROJECT["stretch_engine"]
        voice_plan = os.path.join(tmp, "voice_plan.json")
        json.dump(plan, open(voice_plan, "w"), indent=2)
        voice_only = os.path.join(tmp, "voice_processed.mp3")
        run_process_audio(voice, voice_plan, voice_only)

        pv = os.path.join(tmp, "voice_processed.wav")
        pa.decode_to_wav(voice_only, pv)
        vdur = pa.get_wav_duration(pv)
        words, ratio = align(script_words, transcribe(pv), vdur)
        print(f"pass 2 alignment match ratio {ratio:.2f}, processed voice {vdur:.2f}s")
        # narration energy at 30 fps (0..1): the scene drives brows, jaws and recoils from its peaks
        import wave, numpy as np
        with wave.open(pv, "rb") as f:
            sr = f.getframerate(); x = np.frombuffer(f.readframes(f.getnframes()), dtype=np.int16).astype(np.float32) / 32768
        hop = sr // 30; n = len(x) // hop
        rms = np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-9)
        db = 20 * np.log10(rms); hi = np.percentile(db, 98)
        e = np.clip((db - (hi - 30)) / 30, 0, 1) ** 1.6
        e = np.convolve(e, np.ones(3) / 3, mode="same")
        energy = [round(float(v), 3) for v in e]
        # word_shift: [[line, word, start]] pins a misaligned word to a heard start time (keeps order sane)
        for line, key, start in PROJECT.get("word_shift", []):
            for i, w in enumerate(words):
                if w["line"] == line and w["key"] == key:
                    dur = max(0.08, w["end"] - w["start"])
                    w["start"] = round(start, 3)
                    nxt = words[i + 1]["start"] if i + 1 < len(words) and words[i + 1]["start"] > start else start + dur
                    w["end"] = round(min(start + dur, nxt), 3)
                    if i > 0 and words[i - 1]["end"] > start:
                        words[i - 1]["end"] = round(start, 3)
                    break

    spans = line_spans(words, len(lines))
    sfx, cues = [], []
    for cue in SFX_CUES:
        line, word, name, off, vol = cue[:5]
        t = max(0.0, find_word(words, line, word) + off)
        sfx.append({"time": round(t, 3), "file": f"assets/sfx/{name}.wav", "volume": vol,
                    "name": name, "line": line, "word": word})
        if len(cue) > 5:  # optional 6th field: max seconds
            sfx[-1]["dur"] = cue[5]
        cues.append({"t": round(t, 3), "name": name, "shake": SHAKE.get(name, 0.0)})
    # the same sound again within 1.2 s plays quieter, and every hit varies a little, so repeats don't sound copied
    rnd = __import__("random").Random(4); last = {}
    for x in sorted(sfx, key=lambda x: x["time"]):
        g = rnd.uniform(0.92, 1.06)
        if x["time"] - last.get(x["name"], -9) < 1.2:
            g *= 0.78
        last[x["name"]] = x["time"]; x["volume"] = round(x["volume"] * g, 4)
    # report long pauses in the read: dead air the cuts would have to cover
    gaps = [(round(b["start"] - a["end"], 2), a.get("text", a.get("key")), b.get("text", b.get("key")))
            for a, b in zip(words, words[1:]) if b["start"] - a["end"] > 0.8]
    print("pauses over 0.8 s:", gaps or "none")
    plan["music"] = PROJECT["music"]
    if "voice_gain" in PROJECT:
        plan["voice_gain"] = PROJECT["voice_gain"]
    tail = float(PROJECT.get("tail", 0.0))
    hold = PROJECT.get("end_hold")  # seconds of picture/audio kept after the last spoken word
    if hold is not None:
        tail = round(max(0.3, float(hold) - (vdur - words[-1]["end"])), 3)
    if tail > 0:
        plan["tail"] = tail
        plan["tail_echo_at"] = round(words[-1]["start"], 3)
    ducks = []
    for line, word, off0, off1, gain in PROJECT.get("music_duck", []):
        t = find_word(words, line, word)
        ducks.append([round(t + off0, 3), round(t + off1, 3), gain])
    # the music swells (x music_gap_lift) in any pause of the voice longer than 1.0 s, incl. the end hold
    lift = float(PROJECT.get("music_gap_lift", 1.6))
    if lift != 1.0:
        ends = [(a["end"], b["start"]) for a, b in zip(words, words[1:])] + [(words[-1]["end"], vdur + tail + 1.0)]
        for a, b in ends:
            if b - a > 1.0:
                ducks.append([round(a + 0.15, 3), round(b - 0.1, 3), lift])
    if ducks:
        plan["music_duck"] = ducks
    plan["sfx"] = sfx
    # micro-fade + declick windows just before given words (smooths small clips in the read)
    fixes = []
    for line, word, pre, post in PROJECT.get("voice_fixes", []):
        t = find_word(words, line, word)
        fixes.append([round(t - pre, 3), round(t + post, 3)])
    if fixes:
        plan["voice_fixes"] = fixes
    # louder voice over whole lines: [first_line, last_line, gain] (e.g. a punchier hook and ending)
    boosts = []
    for l0, l1, gain in PROJECT.get("line_gain", []):
        ws = [w for w in words if l0 <= w["line"] <= l1]
        end = ws[-1]["end"] + 0.2 if l1 < max(w["line"] for w in words) else vdur + tail + 1.0
        boosts.append([round(max(0.0, ws[0]["start"] - 0.1), 3), round(end, 3), gain])
    if boosts:
        plan["voice_boost"] = boosts
    # even voice: measure each line and gain it to the same loudness as the median line
    if PROJECT.get("level_lines"):
        last = max(w["line"] for w in words); lv = []
        for ln in range(1, last + 1):
            ws = [w for w in words if w["line"] == ln]
            if ws:
                lv.append([round(max(0.0, ws[0]["start"] - 0.05), 3), round(ws[-1]["end"] + 0.08, 3)])
        plan["level_windows"] = lv
    # radio-comms EQ over whole lines: [[first_line, last_line], ...] (band-limited, slightly driven)
    radio = []
    for l0, l1 in PROJECT.get("radio_lines", []):
        ws = [w for w in words if l0 <= w["line"] <= l1]
        radio.append([round(max(0.0, ws[0]["start"] - 0.05), 3), round(ws[-1]["end"] + 0.08, 3)])
    if radio:
        plan["voice_radio"] = radio
    with open(args.plan, "w", encoding="utf-8") as f:
        json.dump(plan, f, indent=2)
    run_process_audio(voice, args.plan, args.out)

    for w in words:
        w["accent"] = w["key"].strip("'") in ACCENT_WORDS
    timeline = {
        "project": PROJECT["name"],
        "width": PROJECT.get("width", 1080),
        "height": PROJECT.get("height", 1920),
        "duration": vdur + tail,
        "voice_duration": vdur,
        "tail": tail,
        "voice": voice,
        "caption_y": PROJECT.get("caption_y"),
        "caption_y_lines": PROJECT.get("caption_y_lines"),  # [[first_line, last_line, y]] per-line caption height
        "caption_maxw": PROJECT.get("caption_maxw"),
        "caption_active": PROJECT.get("caption_active"),
        "lines": [dict(sp, text=lines[sp["line"] - 1]) for sp in spans],
        "words": [{k: w[k] for k in ("line", "text", "key", "start", "end", "accent")} for w in words],
        "cues": cues,
        "energy": energy,
    }
    # louder master over whole lines: [first_line, last_line, gain], applied after loudness mastering
    mb = []
    last_line = max(w["line"] for w in words)
    for l0, l1, gain in PROJECT.get("master_boost", []):
        ws = [w for w in words if l0 <= w["line"] <= l1]
        end = ws[-1]["end"] + 0.25 if l1 < last_line else vdur + tail + 1.0
        mb.append([round(max(0.0, ws[0]["start"] - 0.15), 3) if l0 > 1 else -1.0, round(end, 3), gain])
    if mb:
        timeline["master_boost"] = mb
    if PROJECT.get("look"):
        timeline["look"] = PROJECT["look"]
    if PROJECT.get("master_lufs"):
        timeline["master_lufs"] = PROJECT["master_lufs"]
    with open(args.timeline, "w", encoding="utf-8") as f:
        json.dump(timeline, f, indent=1)
    print(f"wrote {args.plan}, {args.out}, {args.timeline} ({vdur:.2f}s)")


if __name__ == "__main__":
    main()
