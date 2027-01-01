#!/usr/bin/env python3
"""Turn raw Pips gameplay and a voiceover into a captioned 1080x1920 short.

    python pipeline.py --input raw_footage --voiceover audio/voiceover.wav --output output/pips.mp4

Choose the moments yourself by adding @start or @start-end, in seconds:

    python pipeline.py --input fail.mp4@12 game1.mp4@4 game2.mp4@8-20 game3.mp4@5 ...
"""

import argparse
import array
import difflib
import importlib.util
import json
import math
import platform
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
WIDTH, HEIGHT = 1080, 1920
VIDEO_TYPES = {".mp4", ".mov", ".m4v", ".mkv", ".webm"}
TAIL = 0.6               # seconds of picture after the last word
MIN_GAMEPLAY = 15.0      # campaign rule
LABEL_Y, CAPTION_Y = 250, 1400    # clear of the app's own buttons and text


def die(msg):
    sys.exit(f"\nERROR: {msg}")


def warn(msg):
    print(f"WARNING: {msg}")


def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", **kw)


def check_ffmpeg():
    if not (shutil.which("ffmpeg") and shutil.which("ffprobe")):
        how = {"Windows": "winget install Gyan.FFmpeg   (then open a new terminal)",
               "Darwin": "brew install ffmpeg"}.get(platform.system(), "sudo apt install ffmpeg")
        die(f"ffmpeg is not installed. Install it with:\n    {how}")
    if not re.search(r"\sass\s", run(["ffmpeg", "-hide_banner", "-filters"]).stdout):
        die("This ffmpeg can't burn in captions (it has no libass). Install a full build.")


def probe(path):
    out = run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)])
    if out.returncode:
        die(f"Can't read {path}: {out.stderr.strip()}")
    data = json.loads(out.stdout)
    video = next((s for s in data["streams"] if s["codec_type"] == "video"), None)
    info = {"duration": float(data["format"].get("duration", 0)), "video": bool(video),
            "audio": any(s["codec_type"] == "audio" for s in data["streams"])}
    if video:
        w, h = video["width"], video["height"]
        turn = next((d["rotation"] for d in video.get("side_data_list", []) if "rotation" in d), 0)
        info["width"], info["height"] = (h, w) if abs(int(turn)) % 180 == 90 else (w, h)
    return info


# ---------------------------------------------------------------- voiceover

def speech_parts(path, keep_pause):
    """The (start, end) parts of the voiceover to keep, with long pauses shortened."""
    rate, hop = 16000, 0.05
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(rate),
                          "-af", "highpass=f=90", "-f", "s16le", "-"], capture_output=True).stdout
    samples = array.array("h", raw[:len(raw) // 2 * 2])
    size = int(rate * hop)
    levels = [10 * math.log10(sum(x * x for x in samples[i:i + size]) / size / 32768 ** 2 + 1e-10)
              for i in range(0, len(samples) - size + 1, size)]
    if not levels or max(levels) < -50:
        die("The voiceover is silent. This campaign needs a spoken voiceover.")
    ranked = sorted(levels)
    floor, loud = ranked[len(ranked) // 20], ranked[len(ranked) * 9 // 10]
    limit = floor + (loud - floor) * 0.3     # adapts to how noisy the room is
    runs = []
    for k, level in enumerate(levels):
        if level > limit:
            if runs and k * hop - runs[-1][1] < 0.3:
                runs[-1][1] = (k + 1) * hop
            else:
                runs.append([k * hop, (k + 1) * hop])
    runs = [r for r in runs if r[1] - r[0] > 0.1]
    total, pad, parts = len(levels) * hop, keep_pause / 2, []
    for start, end in runs:
        start, end = max(0.0, start - pad), min(total, end + pad)
        if parts and start <= parts[-1][1]:
            parts[-1][1] = end
        else:
            parts.append([start, end])
    return parts


def prepare_voice(path, target, args):
    """Clean, tighten and level the voice. Returns its new length in seconds."""
    length = probe(path)["duration"]
    parts = [[0.0, length]] if args.keep_pauses else speech_parts(path, 0.24)
    kept = sum(b - a for a, b in parts)
    speed = min(args.max_speed, max(1.0, kept / (args.target_duration - TAIL)))
    pick = "+".join(f"between(t,{a:.3f},{b:.3f})" for a, b in parts)
    clean = "" if args.no_denoise else "afftdn=nr=14:nt=w:tn=1,"
    chain = (f"aresample=48000,highpass=f=80,{clean}aselect='{pick}',asetpts=N/SR/TB,atempo={speed:.4f},"
             "acompressor=threshold=-20dB:ratio=3:attack=8:release=120,loudnorm=I=-16:TP=-2:LRA=7,"
             "aresample=48000")
    out = run(["ffmpeg", "-v", "error", "-y", "-i", str(path), "-af", chain, "-ac", "1", str(target)])
    if out.returncode:
        die(f"Could not prepare the voiceover:\n{out.stderr[-1500:]}")
    final = probe(target)["duration"]
    print(f"Voiceover: {length:.1f}s -> {final:.1f}s (pauses trimmed, {speed:.2f}x speed)")
    if final + TAIL > args.target_duration + 1:
        warn(f"the video will be {final + TAIL:.0f}s, longer than the {args.target_duration:.0f}s target. "
             "Read the script a bit faster, or raise --max-speed.")
    return final


# ---------------------------------------------------------------- captions

def norm(word):
    return re.sub(r"[^a-z0-9]", "", word.lower())


def read_script(path, score):
    text = path.read_text(encoding="utf-8")
    if "[SCORE]" in text and not score:
        warn("the script has [SCORE] but you gave no --score, so the captions leave it out.")
        text = re.sub(r"\s*\[SCORE\][.!]?", "...", text)
    return [line.split() for line in text.replace("[SCORE]", score or "").splitlines() if line.strip()]


def spread(words, start, end):
    """Share a stretch of time between words, longer words getting more."""
    weights = [len(norm(w)) + 2 for w in words]
    step, t, out = (end - start) / max(1, sum(weights)), start, []
    for word, weight in zip(words, weights):
        out.append((word, t, t + weight * step))
        t += weight * step
    return out


def time_words(words, voice, length):
    """Give each script word its time in the voice. The script supplies the spelling and
    Whisper supplies the timing, so misheard words never reach the screen."""
    if not importlib.util.find_spec("faster_whisper"):
        warn("faster-whisper is not installed, so caption timing is a rough guess. "
             "Fix the times in the .srt file and run again with --srt.")
        return spread(words, 0.0, length)
    print("Timing captions to the voice...", flush=True)
    from faster_whisper import WhisperModel
    model = WhisperModel("small.en", device="cpu", compute_type="int8")
    import numpy as np
    # Decode with ffmpeg, because faster-whisper's own reader breaks with some PyAV versions.
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(voice), "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
                         capture_output=True).stdout
    audio = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768
    segments, _ = model.transcribe(audio, word_timestamps=True, condition_on_previous_text=False)
    heard = [(norm(w.word), w.start, w.end) for s in segments for w in s.words if norm(w.word)]
    match = difflib.SequenceMatcher(None, [norm(w) for w in words], [h[0] for h in heard], autojunk=False)
    timed = [None] * len(words)
    for block in match.get_matching_blocks():
        for k in range(block.size):
            _, start, end = heard[block.b + k]
            timed[block.a + k] = (words[block.a + k], start, end)
    found = sum(t is not None for t in timed)
    if found < len(words) * 0.5:
        warn(f"only {found} of {len(words)} script words were heard. If you changed the wording, "
             "update script.txt to match what you said.")
    i = 0
    while i < len(words):
        if timed[i] is None:
            j = i
            while j < len(words) and timed[j] is None:
                j += 1
            start = timed[i - 1][2] if i else 0.0
            end = timed[j][1] if j < len(words) else length
            timed[i:j] = spread(words[i:j], start, max(start + 0.1, end))
            i = j
        i += 1
    return timed


def caption_cues(lines, timed, length):
    """Short captions of up to 4 words that never run across two script lines."""
    cues, k = [], 0
    for line in lines:
        group = []
        for n, (word, start, end) in enumerate(timed[k:k + len(line)]):
            group.append((word, start, end))
            text = " ".join(w for w, _, _ in group)
            following = line[n + 1] if n + 1 < len(line) else None
            if (following is None or len(group) == 4 or len(text) + len(following) > 20
                    or word[-1] in ",.!?"):
                cues.append([group[0][1], group[-1][2], text])
                group = []
        k += len(line)
    for cue, later in zip(cues, cues[1:] + [[length + TAIL, 0, ""]]):
        cue[1] = max(cue[0] + 0.05, min(later[0], cue[1] + 0.5))
    return cues


def srt_time(t):
    ms = max(0, round(t * 1000))
    return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}"


def write_srt(path, cues):
    path.write_text("\n".join(f"{n}\n{srt_time(a)} --> {srt_time(b)}\n{t}\n"
                              for n, (a, b, t) in enumerate(cues, 1)), encoding="utf-8")


def read_srt(path):
    stamp = r"(\d+):(\d+):(\d+)[,.](\d+)"
    cues = []
    for block in re.split(r"\n\s*\n", path.read_text(encoding="utf-8-sig").replace("\r", "")):
        m = re.search(stamp + r"\s*-->\s*" + stamp + r"[^\n]*\n(.+)", block, re.S)
        if m:
            g = m.groups()
            a, b = (int(g[i]) * 3600 + int(g[i + 1]) * 60 + int(g[i + 2]) + float("0." + g[i + 3]) for i in (0, 4))
            cues.append([a, b, " ".join(g[8].split())])
    if not cues:
        die(f"No captions found in {path}.")
    return cues


def write_ass(path, cues, url, length, font):
    def stamp(t):
        cs = max(0, round(t * 100))
        return f"{cs // 360000}:{cs // 6000 % 60:02}:{cs // 100 % 60:02}.{cs % 100:02}"

    def clean(text):
        return re.sub(r"[{}\\]", "", text)

    keys = re.compile(r"pips|zero|free|^\d", re.I)
    style = "Style: {},{},{},{},&H00FFFFFF,&H00000000,&H{}000000,-1,0,0,0,100,100,0,0,{},{},{},5,40,40,40,1"
    out = ["[Script Info]", "ScriptType: v4.00+", f"PlayResX: {WIDTH}", f"PlayResY: {HEIGHT}", "WrapStyle: 2",
           "ScaledBorderAndShadow: yes", "", "[V4+ Styles]",
           "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, "
           "Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, "
           "Alignment, MarginL, MarginR, MarginV, Encoding",
           style.format("Cap", font, 92, "&H00FFFFFF", "80", 1, 9, 3),
           style.format("Url", font, 50, "&H00FFFFFF", "00", 3, 16, 0),
           "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
    line = "Dialogue: {},{},{},{},,0,0,0,,{{\\pos(540,{})\\fs{}}}{}"
    hook = min(3.0, length)     # the web address is bigger during the hook
    out.append(line.format(1, stamp(0), stamp(hook), "Url", LABEL_Y, 74, clean(url)))
    out.append(line.format(1, stamp(hook), stamp(length), "Url", LABEL_Y, 50, clean(url)))
    for start, end, text in cues:
        words = clean(text).split()
        shown = " ".join(w if "." in w.strip(".") else w.upper().rstrip(",.") for w in words) or " "
        size = min(92, int(1500 / max(1, len(shown))))
        coloured = " ".join(f"{{\\c&H00E5FF&}}{w}{{\\c&HFFFFFF&}}" if keys.search(w) else w
                            for w in shown.split())
        out.append(line.format(2, stamp(start), stamp(min(end, length)), "Cap", CAPTION_Y, size, coloured))
    path.write_text("\n".join(out) + "\n", encoding="utf-8")


# ---------------------------------------------------------------- gameplay

def parse_inputs(items, offset):
    """Files, folders, or file@start(-end) -> [(path, start, end or None)]"""
    clips = []
    for item in items:
        m = re.fullmatch(r"(.+)@(\d+(?:\.\d+)?)(?:-(\d+(?:\.\d+)?))?", item)
        if m and not Path(item).exists():
            clips.append((Path(m[1]), float(m[2]), float(m[3]) if m[3] else None))
        elif Path(item).is_dir():
            clips += [(p, offset, None) for p in sorted(Path(item).iterdir()) if p.suffix.lower() in VIDEO_TYPES]
        else:
            clips.append((Path(item), offset, None))
    if not clips:
        die("No gameplay found. Put your screen recordings in raw_footage/ and try again.")
    for path, _, _ in clips:
        if not path.is_file():
            die(f"Can't find {path}")
        if path.suffix.lower() not in VIDEO_TYPES:
            die(f"{path} is not a video. Screenshots and slideshows aren't allowed in this campaign.")
    return clips


def moving_parts(path, start, end, keep_still):
    """Parts of a clip where the picture moves, skipping loading screens and still menus."""
    if keep_still:
        return [(start, end)]
    log = run(["ffmpeg", "-hide_banner", "-nostats", "-ss", str(start), "-t", str(end - start), "-i", str(path),
               "-vf", "scale=320:-2,fps=10,freezedetect=n=0.001:d=1.2", "-an", "-f", "null", "-"]).stderr
    freezes = [float(x) for x in re.findall(r"freeze_start: ([\d.]+)", log)]
    thaws = [float(x) for x in re.findall(r"freeze_end: ([\d.]+)", log)]
    parts, t = [], 0.0
    for k, freeze in enumerate(freezes):
        parts.append((t, freeze + 0.3))
        t = thaws[k] if k < len(thaws) else end - start
    parts.append((t, end - start))
    return [(start + a, start + b) for a, b in parts if b - a >= 0.8]


def plan_shots(clips, length, pauses, args):
    """Choose which part of which clip is on screen when: one turn per clip, cut on voice pauses."""
    pools = []
    for path, start, end in clips:
        info = probe(path)
        if not info["video"]:
            die(f"{path} has no picture.")
        end = min(end or info["duration"], info["duration"])
        if start >= end:
            die(f"{path} is only {info['duration']:.1f}s long, so it can't start at {start:g}s.")
        pools.append({"path": path, "info": info, "parts": moving_parts(path, start, end, args.keep_still)})
    have = [sum(b - a for a, b in p["parts"]) for p in pools]
    if sum(have) < length:
        die(f"There are only {sum(have):.1f}s of moving gameplay, but the video is {length:.1f}s. Add more footage. "
            "(Repeating or freezing footage would break the campaign rules.)")
    # Equal turns; a short clip gives its spare time to the others.
    turns, left, todo = [0.0] * len(pools), length, set(range(len(pools)))
    while todo:
        share = left / len(todo)
        short = [i for i in todo if have[i] <= share]
        for i in short or list(todo):
            turns[i] = min(have[i], share)
            left -= turns[i]
            todo.discard(i)
    # Move each cut to a nearby pause in the voice when the footage allows it.
    for i in range(len(turns) - 1):
        cut = sum(turns[:i + 1])
        near = min(pauses, key=lambda p: abs(p - cut), default=cut)
        shift = near - cut
        if abs(shift) < 1.5 and 1 <= turns[i] + shift <= have[i] and 1 <= turns[i + 1] - shift <= have[i + 1]:
            turns[i] += shift
            turns[i + 1] -= shift
    shots = []
    for pool, turn in zip(pools, turns):
        for a, b in pool["parts"]:
            take = min(turn, b - a)
            if take > 0.05:
                shots.append({"path": pool["path"], "info": pool["info"], "start": a, "length": take})
                turn -= take
    return shots


def frame_filter(info, crop):
    """Fill 9:16, or keep the whole picture over a blurred copy when filling would cut gameplay off."""
    w, h = info["width"] * (crop[2] if crop else 1), info["height"] * (crop[3] if crop else 1)
    pre = f"crop=iw*{crop[2]}:ih*{crop[3]}:iw*{crop[0]}:ih*{crop[1]}," if crop else ""
    ratio = (w / h) / (WIDTH / HEIGHT)
    size = f"{WIDTH}:{HEIGHT}"
    fill = f"scale={size}:force_original_aspect_ratio=increase:flags=lanczos,crop={size}"
    if 0.95 <= ratio <= 1 / 0.95:
        return pre + fill
    return (pre + f"split[b][f];[b]scale=270:480:force_original_aspect_ratio=increase,crop=270:480,gblur=sigma=12,"
            f"eq=brightness=-0.12,scale={size}[bg];[f]scale={size}:force_original_aspect_ratio=decrease:"
            "force_divisible_by=2:flags=lanczos[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2")


def render_shot(shot, target, args):
    silent = [] if shot["info"]["audio"] else ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]
    frames = round(shot["length"] * args.fps)
    out = run(["ffmpeg", "-v", "error", "-y", "-ss", f"{shot['start']:.3f}", "-i", str(shot["path"]), *silent,
               "-filter_complex", f"[0:v:0]{frame_filter(shot['info'], args.crop)},setsar=1,fps={args.fps},"
               f"format=yuv420p[v];[{1 if silent else 0}:a:0]aresample=48000:async=1,apad[a]",
               "-map", "[v]", "-map", "[a]", "-frames:v", str(frames), "-t", f"{frames / args.fps:.4f}",
               "-c:v", "libx264", "-preset", "veryfast", "-crf", "14", "-c:a", "pcm_s16le", "-ac", "2", str(target)])
    if out.returncode:
        die(f"Could not process {shot['path']}:\n{out.stderr[-1500:]}")


def finish(tmp, count, length, args, output):
    """Join the shots, burn in text, and lower the game sound whenever the voice is speaking."""
    (tmp / "list.txt").write_text("".join(f"file 'shot{k}.mov'\n" for k in range(count)), encoding="utf-8")
    graph = ("[0:v]ass=text.ass,format=yuv420p[v];"
             "[1:a]aformat=channel_layouts=stereo,apad,asplit[voice][key];"
             f"[0:a]volume={args.game_volume}[game];"
             "[game][key]sidechaincompress=threshold=0.02:ratio=10:attack=15:release=350[low];"
             "[voice][low]amix=inputs=2:duration=shortest:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,"
             "aresample=48000[a]")
    out = run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-i", "list.txt", "-i", "voice.wav",
               "-filter_complex", graph, "-map", "[v]", "-map", "[a]", "-t", f"{length:.3f}",
               "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-profile:v", "high",
               "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "final.mp4"], cwd=tmp)
    if out.returncode:
        die(f"The final render failed:\n{out.stderr[-1500:]}")
    output.parent.mkdir(parents=True, exist_ok=True)
    shutil.move(str(tmp / "final.mp4"), str(output))


# ---------------------------------------------------------------- command line

def crop_box(text):
    try:
        x, y, w, h = (float(v) for v in text.split(","))
        assert 0 <= x and 0 <= y and w > 0 and h > 0 and x + w <= 1.0001 and y + h <= 1.0001
        return x, y, w, h
    except (ValueError, AssertionError):
        raise argparse.ArgumentTypeError("use x,y,width,height as fractions, such as 0,0.06,1,0.84")


def main():
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--input", nargs="+", default=[str(HERE / "raw_footage")], metavar="CLIP",
                   help="gameplay videos in order (hook first), or a folder; add @start or @start-end")
    p.add_argument("--voiceover", type=Path, required=True)
    p.add_argument("--srt", type=Path, help="captions to use, timed to the finished video")
    p.add_argument("--output", type=Path, default=HERE / "output" / "pips.mp4")
    p.add_argument("--url-text", default="pips.orbs.world")
    p.add_argument("--start-offset", type=float, default=0.0,
                   help="seconds to skip at the start of each clip that has no @start")
    p.add_argument("--script", type=Path, default=HERE / "script.txt", help="what the voiceover says")
    p.add_argument("--score", help="your real score, replacing [SCORE] in the captions")
    p.add_argument("--crop", type=crop_box, metavar="X,Y,W,H",
                   help="keep only this part of the footage, to remove browser bars (fractions 0 to 1)")
    p.add_argument("--target-duration", type=float, default=30.0)
    p.add_argument("--max-speed", type=float, default=1.25, help="fastest the voice may be sped up")
    p.add_argument("--keep-pauses", action="store_true", help="don't trim pauses in the voice")
    p.add_argument("--keep-still", action="store_true", help="don't skip parts where the picture is frozen")
    p.add_argument("--no-denoise", action="store_true")
    p.add_argument("--game-volume", type=float, default=0.5)
    p.add_argument("--fps", type=int, default=30, choices=(30, 60))
    p.add_argument("--font", default="Arial Black" if platform.system() in ("Windows", "Darwin") else "DejaVu Sans")
    args = p.parse_args()

    check_ffmpeg()
    if not args.voiceover.is_file():
        die(f"Can't find the voiceover {args.voiceover}. This campaign needs one.")
    if not probe(args.voiceover)["audio"]:
        die(f"{args.voiceover} has no sound.")
    if not args.target_duration > TAIL or args.max_speed < 1:
        die("--target-duration must be above 1 and --max-speed at least 1.")
    clips = parse_inputs(args.input, args.start_offset)

    with tempfile.TemporaryDirectory() as folder:
        tmp = Path(folder)
        voice_length = prepare_voice(args.voiceover, tmp / "voice.wav", args)
        length = math.ceil((voice_length + TAIL) * args.fps) / args.fps

        if args.srt:
            cues = read_srt(args.srt)
        else:
            lines = read_script(args.script, args.score)
            cues = caption_cues(lines, time_words([w for l in lines for w in l], tmp / "voice.wav", voice_length),
                                voice_length)
            srt = args.output.with_suffix(".srt")
            srt.parent.mkdir(parents=True, exist_ok=True)
            write_srt(srt, cues)
            print(f"Captions: {srt}  (edit it and run again with --srt to fix anything)")

        shots = plan_shots(clips, length, [c[0] for c in cues if c[0] > 1], args)
        # Work on whole frames so the picture is exactly as long as the sound.
        edge, used = 0.0, 0
        for shot in shots:
            edge += shot["length"]
            frames = round(edge * args.fps) - used
            used += frames
            shot["length"] = frames / args.fps
        shots = [s for s in shots if s["length"] > 0]
        for k, shot in enumerate(shots):
            print(f"  {shot['path'].name} from {shot['start']:.1f}s for {shot['length']:.1f}s", flush=True)
            render_shot(shot, tmp / f"shot{k}.mov", args)
        write_ass(tmp / "text.ass", cues, args.url_text, length, args.font)
        finish(tmp, len(shots), length, args, args.output)

    gameplay = sum(s["length"] for s in shots)
    report = {"url_text": args.url_text, "captions": " ".join(c[2] for c in cues), "gameplay_seconds": round(gameplay, 2),
              "clips": len(clips), "score_missing": not args.srt and not args.score and
              "[SCORE]" in args.script.read_text(encoding="utf-8")}
    args.output.with_suffix(".report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    if len(clips) < 3:
        warn(f"you used {len(clips)} gameplay clip(s). The campaign wants several rounds or games.")
    if gameplay < MIN_GAMEPLAY:
        warn(f"only {gameplay:.1f}s of gameplay. The campaign needs at least {MIN_GAMEPLAY:.0f}s.")
    print(f"\nDone: {args.output} ({length:.1f}s)\nNext: python check_compliance.py \"{args.output}\"")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit("\nStopped.")
