#!/usr/bin/env python3
"""Turn a YouTube video into 3 captioned vertical clips for TikTok / YouTube Shorts.

    python auto_clipper.py "PASTE_YOUTUBE_LINK_HERE"

Streamer (facecam) on top, gameplay below. Say where the facecam is in the original video:

    python auto_clipper.py "LINK" --facecam bottom-left
    python auto_clipper.py "LINK" --facecam 0.00,0.68,0.24,0.32   (x,y,width,height, 0 to 1)
    python auto_clipper.py "LINK" --facecam bottom-left --facecam-below         (gameplay on top)

Results go to output_clips/. Downloads and transcripts are kept in clipper_work/,
so running again on the same video is much faster.
"""

import argparse
import importlib
import importlib.util
import json
import math
import os
import platform
import re
import shutil
import subprocess
import sys
import tempfile
from collections import Counter
from pathlib import Path

# ---------------------------------------------------------------- settings

TIKTOK_TAG = "@klfoltyn"
YOUTUBE_TAG = "@FoltynGaming3"
HASHTAGS = "#foltyn #gaming #gamingclips #fyp"

CLIP_COUNT = 3
MIN_LEN, MAX_LEN = 20.0, 45.0
LEAD_IN, TAIL = 0.25, 0.45      # breathing room around the first and last word
MAX_PAUSE = 6.0                 # never join speech across a longer break than this
CUT_PAUSE, KEEP_PAUSE = 1.0, 0.5   # quiet pauses over 1 s are cut down to 0.5 s
MIN_SEPARATION = 10.0           # seconds between two clips
SAMPLE_RATE = 16000             # what Whisper expects
WIDTH, HEIGHT = 1080, 1920
GAME_HEIGHT = 1280              # facecam layout: gameplay height, facecam gets the rest

FACECAM_PRESETS = {
    "top-left": (0.0, 0.0, 0.25, 0.30),
    "top-right": (0.75, 0.0, 0.25, 0.30),
    "bottom-left": (0.0, 0.70, 0.25, 0.30),
    "bottom-right": (0.75, 0.70, 0.25, 0.30),
}

# Words that signal each kind of moment. The mood also picks the caption style.
MOODS = {
    "win": "win won winner winning clutch clutched victory beat insane crazy goated goat "
           "legendary perfect finally yes yessir easy destroyed epic jackpot".split(),
    "fail": "lost lose losing dead died dying fail failed trash terrible worst ruined "
            "unlucky rip choked rigged".split(),
    "shock": "wow whoa woah what wtf omg god gosh impossible unreal unbelievable believe "
             "serious seriously wait huge massive".split(),
    "funny": "haha hahaha lol lmao bro bruh hilarious funny laughing dude stupid weird".split(),
    "scary": "run running scared scary help behind careful jumpscare terrifying creepy "
             "hide ahh ah aah".split(),
}
HYPE_PHRASES = ["no way", "oh my god", "oh my gosh", "let's go", "lets go", "are you kidding",
                "what the", "holy", "look at that", "did you see", "i can't believe",
                "get out", "no no no", "go go go", "you're joking", "how did"]
HYPE_WORDS = {w: mood for mood, words in MOODS.items() for w in words}

CURSE = re.compile(r"^(\w*fuck\w*|\w*shit\w*|bitch\w*|asshole\w*|ass|dick\w*|cunt\w*|bastard\w*|"
                   r"damn\w*|goddamn\w*|pussy|cock|whore\w*|slut\w*|nigg\w*|fag\w*|retard\w*|"
                   r"wtf|stfu)$")
BRANDS = re.compile(r"\b(stake|rain\s?bet|kalshi|polymarket|gamdom|roobet|casino|gambl\w*|"
                    # "GTA" alone is flagged because it could mean GTA 5. GTA 6 is not.
                    r"(?:gta|grand theft auto)(?!\s?(?:6|vi|six)\b)(?:\s?(?:5|v|five))?|los santos)\b", re.I)

WEAK_OPENERS = set("and but because or which that than then also with of to for".split())
INTRO_TALK = re.compile(r"\b(welcome back|what's up guys|subscribe|like button|sponsor\w*|"
                        r"today's video|link in the description|before we (?:start|begin))\b", re.I)

CAPTIONS = {
    "win": ['{q} 🏆 he actually pulled it off', '{q} 🔥 this should not have worked',
            '{q} 😤 built different'],
    "fail": ['{q} 💀 pain. just pain.', '{q} 😭 it was going so well', '{q} 🫠 how do you recover from this'],
    "shock": ['{q} 😱 nobody saw this coming', '{q} 🤯 I had to watch this twice',
              '{q} 😳 wait for it...'],
    "funny": ['{q} 😂 I am crying', '{q} 💀 he did NOT just say that', '{q} 🤣 send this to your duo'],
    "scary": ['{q} 😨 I would have quit', '{q} 👀 do not watch this alone', '{q} 🏃 RUN'],
    "hype": ['{q} ⚡ the energy is unmatched', '{q} 🔥 this escalated fast', '{q} 🎮 peak gaming'],
}
TITLES = {
    "win": ["{q} 🏆 He Actually Did It", "{q} 🔥 Unreal Play", "{q} 😤 Too Clean"],
    "fail": ["{q} 💀 Everything Went Wrong", "{q} 😭 So Close", "{q} 🫠 Instant Regret"],
    "shock": ["{q} 😱 Did That Just Happen?", "{q} 🤯 Unexpected Moment", "{q} 😳 Wait For It"],
    "funny": ["{q} 😂 Funniest Moment", "{q} 💀 I Can't Breathe", "{q} 🤣 Pure Chaos"],
    "scary": ["{q} 😨 Don't Look Behind You", "{q} 👀 This Got Creepy", "{q} 🏃 RUN!"],
    "hype": ["{q} ⚡ Pure Energy", "{q} 🔥 This Escalated Fast", "{q} 🎮 Peak Gaming"],
}


def step(msg):
    print(f"\n==> {msg}", flush=True)


def die(msg):
    sys.exit(f"\nERROR: {msg}")


# ---------------------------------------------------------------- 1. dependencies

def has(module):
    return importlib.util.find_spec(module) is not None


def pip_install(*packages):
    print("Installing:", ", ".join(packages), flush=True)
    result = subprocess.run([sys.executable, "-m", "pip", "install", "--upgrade", *packages])
    if result.returncode:
        activate = r".venv\Scripts\activate" if os.name == "nt" else "source .venv/bin/activate"
        die("Could not install the Python packages. If pip said 'externally-managed-environment', "
            f"make a virtual environment and run this tool again:\n"
            f"    {sys.executable} -m venv .venv\n    {activate}")
    importlib.invalidate_caches()


def js_runtime():
    """yt-dlp needs a JavaScript runtime for YouTube. Returns its option dict, or None."""
    for name in ("deno", "node"):
        path = shutil.which(name)
        if path:
            return {name: {"path": path}}
    if has("deno"):
        return {"deno": {"path": str(importlib.import_module("deno").find_deno_bin())}}
    return None


def check_ffmpeg():
    if not (shutil.which("ffmpeg") and shutil.which("ffprobe")):
        how = {"Windows": "winget install Gyan.FFmpeg    (then open a new terminal)",
               "Darwin": "brew install ffmpeg"}.get(platform.system(), "sudo apt install ffmpeg")
        die(f"ffmpeg is not installed. You need to install it yourself:\n    {how}")
    filters = subprocess.run(["ffmpeg", "-hide_banner", "-filters"], capture_output=True,
                             text=True, encoding="utf-8", errors="replace").stdout
    if not re.search(r"\sass\s", filters):
        die("Your ffmpeg was built without libass, so it can't burn in captions. "
            "Install a full build of ffmpeg.")


def check_dependencies(needs_download):
    step("Checking tools")
    check_ffmpeg()
    if needs_download:
        if not (has("yt_dlp") and has("yt_dlp_ejs")):
            pip_install("yt-dlp[default]")
        if not js_runtime():
            pip_install("deno")
    if not (has("faster_whisper") or has("whisper")):
        pip_install("faster-whisper")
    if not has("numpy"):
        pip_install("numpy")
    print("All tools are ready.")


# ---------------------------------------------------------------- 2. download

def video_id(url):
    match = re.search(r"(?:youtu\.be/|[?&]v=|/shorts/|/live/|/embed/)([\w-]{11})(?![\w-])", url)
    if not match:
        die("That doesn't look like a link to one YouTube video. Open the video itself (not the "
            "channel page), copy its link, and keep the quotes around it.")
    return match.group(1)


def download(url, work, cookies):
    vid = video_id(url)
    target, info_file = work / f"{vid}.mp4", work / f"{vid}.info.json"
    if target.exists():
        step(f"Already downloaded: {target}")
    else:
        step("Downloading at up to 1080p")
        import yt_dlp
        options = {
            "format": "bv*+ba/b",
            "format_sort": ["res:1080", "vcodec:h264", "acodec:aac"],
            "merge_output_format": "mp4",
            "postprocessors": [{"key": "FFmpegVideoRemuxer", "preferedformat": "mp4"}],
            "outtmpl": str(work / f"{vid}.%(ext)s"),
            "noplaylist": True,
        }
        if js_runtime():
            options["js_runtimes"] = js_runtime()
        if cookies:
            options["cookiesfrombrowser"] = (cookies,)
        try:
            with yt_dlp.YoutubeDL(options) as ydl:
                info = ydl.extract_info(f"https://www.youtube.com/watch?v={vid}")
        except yt_dlp.utils.DownloadError as error:
            die(f"The download failed: {error}\n\nThings to try:\n"
                f"  1. Update yt-dlp:  {sys.executable} -m pip install -U \"yt-dlp[default]\"\n"
                "  2. If YouTube asks you to sign in, add:  --cookies-from-browser chrome")
        if not target.exists():
            die("The download finished but no MP4 was produced.")
        info_file.write_text(json.dumps({"title": info.get("title", "")}), encoding="utf-8")
    title = ""
    if info_file.exists():
        title = json.loads(info_file.read_text(encoding="utf-8")).get("title", "")
    return target, title


def probe(video):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json",
                          str(video)], capture_output=True, text=True, encoding="utf-8")
    if out.returncode:
        die(f"Can't read {video}: {out.stderr.strip()}")
    data = json.loads(out.stdout)
    pictures = [s for s in data["streams"] if s["codec_type"] == "video"]
    if not pictures or not any(s["codec_type"] == "audio" for s in data["streams"]):
        die("The video needs both a picture and a sound track.")
    top, _, bottom = pictures[0].get("avg_frame_rate", "30/1").partition("/")
    fps = float(top) / float(bottom or 1) if float(bottom or 1) else 30.0
    return {"duration": float(data["format"]["duration"]), "fps": fps or 30.0,
            "width": pictures[0]["width"], "height": pictures[0]["height"]}


# ---------------------------------------------------------------- 3. transcribe

def read_audio(video):
    """The whole sound track as 16 kHz mono samples. Decoding with ffmpeg here avoids
    faster-whisper's own reader, which breaks with some PyAV versions."""
    import numpy as np
    result = subprocess.run(["ffmpeg", "-v", "error", "-i", str(video), "-map", "0:a:0", "-ac", "1",
                             "-ar", str(SAMPLE_RATE), "-f", "s16le", "-"], capture_output=True)
    if result.returncode or not result.stdout:
        die(f"ffmpeg could not read the video's sound. {result.stderr.decode(errors='replace')}")
    return np.frombuffer(result.stdout, dtype=np.int16).astype(np.float32) / 32768


def run_faster_whisper(audio, model_name, language, device, duration):
    from faster_whisper import WhisperModel
    model = WhisperModel(model_name, device=device,
                         compute_type="float16" if device == "cuda" else "int8")
    segments, _ = model.transcribe(audio, language=language, word_timestamps=True,
                                   vad_filter=True, condition_on_previous_text=False)
    words = []
    for segment in segments:
        words += [(w.start, w.end, w.word) for w in segment.words or []]
        print(f"\r  {min(100, 100 * segment.end / duration):3.0f}%", end="", flush=True)
    print()
    return words


def transcribe(video, audio, work, model_name, language, duration):
    cache = work / f"{video.stem}.{model_name.replace('/', '_')}.{language or 'auto'}.words.json"
    if cache.exists() and cache.stat().st_mtime >= video.stat().st_mtime:
        step("Using the saved transcript")
        return json.loads(cache.read_text(encoding="utf-8"))
    step(f"Transcribing with Whisper '{model_name}' (the slow part, especially without a GPU)")
    if has("faster_whisper"):
        import ctranslate2
        words = None
        if ctranslate2.get_cuda_device_count() > 0:
            try:
                words = run_faster_whisper(audio, model_name, language, "cuda", duration)
            except RuntimeError as error:
                print(f"\n  The GPU didn't work ({error}). Using the CPU instead.")
        if words is None:
            words = run_faster_whisper(audio, model_name, language, "cpu", duration)
    else:
        import whisper
        result = whisper.load_model(model_name).transcribe(
            audio, language=language, word_timestamps=True, condition_on_previous_text=False)
        words = [(w["start"], w["end"], w["word"])
                 for s in result["segments"] for w in s.get("words", [])]
    words = [{"start": round(float(a), 3), "end": round(float(b), 3), "text": t.strip()}
             for a, b, t in words if t.strip()]
    cache.write_text(json.dumps(words, ensure_ascii=False), encoding="utf-8")
    return words


# ---------------------------------------------------------------- 4. pick moments

def loudness_curve(audio, hop=0.25):
    """Loudness in dB for every `hop` seconds of the video."""
    import numpy as np
    size = int(SAMPLE_RATE * hop)
    blocks = audio[:len(audio) // size * size].reshape(-1, size)
    return 20 * np.log10(np.sqrt(np.mean(blocks ** 2, axis=1)) + 1e-5), hop


def clean(text):
    return re.sub(r"[^\w']", "", text.lower().replace("’", "'"))


def hype_points(words):
    """Excitement points per word, from single words, phrases and exclamation marks."""
    tokens = [clean(w["text"]) for w in words]
    points = [1.0 if t in HYPE_WORDS else 0.0 for t in tokens]
    for phrase in (p.split() for p in HYPE_PHRASES):
        for i in range(len(tokens) - len(phrase) + 1):
            if tokens[i:i + len(phrase)] == phrase:
                points[i] += 1.5
    return [p + (0.7 if "!" in w["text"] else 0) for p, w in zip(points, words)]


def overlap_ratio(a, b):
    """How much of the shorter text also appears in the longer one (0 to 1)."""
    def grams(text):
        t = [clean(x) for x in text.split()]
        return {tuple(t[i:i + 3]) for i in range(len(t) - 2)}
    a, b = grams(a), grams(b)
    return len(a & b) / min(len(a), len(b)) if a and b else 0.0


def quiet_cuts(words, levels, hop, typical):
    """For each word, the (start, end) of dead air to remove after it, or None.
    A pause that is loud (gameplay, laughing, screaming) is left in."""
    cuts = []
    for word, following in zip(words, words[1:]):
        a, b = word["end"], following["start"]
        middle = levels[int(a / hop) + 1:int(b / hop)]
        quiet = b - a > CUT_PAUSE and len(middle) and float(middle.mean()) < typical
        cuts.append((a + KEEP_PAUSE / 2, b - KEEP_PAUSE / 2) if quiet else None)
    return cuts + [None]


def candidates(words, levels, hop, duration):
    import numpy as np
    n = len(words)
    hype = np.concatenate([[0], np.cumsum(hype_points(words))])
    curses = np.concatenate([[0], np.cumsum([bool(CURSE.match(clean(w["text"]))) for w in words])])
    starts = np.array([w["start"] for w in words])
    gaps = [words[i + 1]["start"] - words[i]["end"] for i in range(n - 1)] + [99.0]
    ends_thought = [gaps[i] > 0.6 or words[i]["text"][-1] in ".!?" for i in range(n)]
    spoken = np.concatenate([levels[int(w["start"] / hop):int(w["end"] / hop) + 1] for w in words])
    typical = float(np.median(levels))
    # "Quiet" means well below the talking level, not just below average.
    cuts = quiet_cuts(words, levels, hop, float(np.median(spoken)) - 8)
    removed = [c[1] - c[0] if c else 0.0 for c in cuts]
    cut_total = np.concatenate([[0], np.cumsum(removed)])
    # Pauses that stay in count fully as dead air; removed ones still break the flow a little.
    dead = np.concatenate([[0], np.cumsum([max(0.0, g - x - 0.8) + 0.3 * x for g, x in zip(gaps, removed)])])
    spread = max(3.0, float(np.percentile(levels, 95)) - typical)
    skip_until = min(45.0, duration * 0.05) if duration > 300 else 0.0

    found = []
    for i in range(n):
        if (i and not ends_thought[i - 1]) or words[i]["start"] < skip_until:
            continue
        start = max(0.0, words[i]["start"] - LEAD_IN)
        if i:
            start = max(start, min(words[i - 1]["end"], words[i]["start"]))
        best = shortest = None
        for j in range(i, n):
            if j > i and gaps[j - 1] > MAX_PAUSE:
                break
            end = min(duration, words[j]["end"] + TAIL)
            if j + 1 < n:
                end = min(end, max(words[j]["end"], words[j + 1]["start"]))
            length = end - start - (cut_total[j] - cut_total[i])
            if length > MAX_LEN:
                break
            if length < MIN_LEN or not ends_thought[j]:
                continue
            chunk = levels[int(start / hop):max(int(start / hop) + 1, int(end / hop))]
            opening = levels[int(start / hop):int(start / hop) + int(3 / hop)]
            if not len(chunk) or not len(opening):
                continue
            opening_words = min(j + 1, np.searchsorted(starts, start + 3)) - i
            score = (
                2.0 * min(2.0, (hype[j + 1] - hype[i]) / length * 5)              # exciting words
                + 1.2 * min(2.0, (j + 1 - i) / length / 2.5)                      # fast speech
                + 1.5 * float(np.clip((chunk.mean() - typical) / spread, -1, 1))  # loud overall
                + 1.0 * float(np.clip((np.percentile(chunk, 90) - typical) / spread, -1, 1.5))
                + 0.6 * float(np.clip((opening.mean() - typical) / spread, -1, 1))
                + 0.4 * min(1.5, opening_words / 6)                               # strong start
                + 0.5 * min(1.5, float(hype[min(j + 1, i + 8)] - hype[i]))        # early hook
                - 4.0 * (dead[j] - dead[i]) / length                              # dead air
                - 2.0 * min(3, int(curses[j + 1] - curses[i]))                    # cursing
                - (0.6 if clean(words[i]["text"]) in WEAK_OPENERS else 0)
            )
            option = {"score": score, "start": start, "end": end, "i": i, "j": j}
            shortest = shortest or option
            if best is None or score > best["score"]:
                best = option
        # The shortest version is kept too: it can leave room for another clip nearby.
        options = [] if best is None else [best] if best is shortest else [best, shortest]
        for option in options:
            option["cuts"] = [c for c in cuts[option["i"]:option["j"]] if c]
            option["text"] = " ".join(w["text"] for w in words[option["i"]:option["j"] + 1])
            if INTRO_TALK.search(option["text"]):
                option["score"] -= 2.0
            found.append(option)
    return sorted(found, key=lambda c: -c["score"])


def pick_moments(words, levels, hop, duration):
    step(f"Picking the {CLIP_COUNT} best moments")
    pool = candidates(words, levels, hop, duration)

    def build_set(first, separation):
        chosen = [first]
        for c in pool:
            if len(chosen) == CLIP_COUNT:
                break
            clear = all(c["end"] + separation <= o["start"] or o["end"] + separation <= c["start"]
                        for o in chosen)
            # The text check catches a moment teased in the intro and shown again later.
            if clear and all(overlap_ratio(c["text"], o["text"]) < 0.35 for o in chosen):
                chosen.append(c)
        return chosen

    # Taking the single best moment first can block two good ones, so try many starting picks
    # and keep the best full set. Short videos may need clips that sit right next to each other.
    chosen = []
    for separation in (MIN_SEPARATION, 0.0):
        sets = [build_set(first, separation) for first in pool[:60]]
        chosen = max([chosen, *sets], key=lambda s: (len(s), sum(c["score"] for c in s)))
        if len(chosen) == CLIP_COUNT:
            break
    chosen = sorted(chosen, key=lambda c: -c["score"])
    return chosen


# ---------------------------------------------------------------- 5. render

def ass_time(seconds):
    cs = max(0, round(seconds * 100))
    return f"{cs // 360000}:{cs // 6000 % 60:02}:{cs // 100 % 60:02}.{cs % 100:02}"


def caption_groups(words):
    """Split words into short on-screen lines: up to 3 words or about 16 letters."""
    group = []
    for word in words:
        if group and (len(group) == 3
                      or len(" ".join(w["text"] for w in group)) + len(word["text"]) > 15
                      or word["start"] - group[-1]["end"] > 0.6
                      or group[-1]["text"][-1] in ".!?"):
            yield group
            group = []
        group.append(word)
    if group:
        yield group


def write_captions(path, words, end, font, y):
    lines = [
        "[Script Info]", "ScriptType: v4.00+", f"PlayResX: {WIDTH}", f"PlayResY: {HEIGHT}",
        "WrapStyle: 2", "ScaledBorderAndShadow: yes", "", "[V4+ Styles]",
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, "
        "Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, "
        "Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
        f"Style: Cap,{font},96,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,"
        "-1,0,0,0,100,100,0,0,1,9,3,5,40,40,40,1", "", "[Events]",
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ]
    groups = list(caption_groups(words))
    for g, group in enumerate(groups):
        texts = [re.sub(r"[{}\\]", "", w["text"]).upper().rstrip(".,") for w in group]
        size = min(96, int(1250 / max(1, len(" ".join(texts)))))
        limit = groups[g + 1][0]["start"] if g + 1 < len(groups) else end
        for k, word in enumerate(group):
            # Each word stays yellow until the next one starts, so the line never flickers.
            until = group[k + 1]["start"] if k + 1 < len(group) else min(limit, word["end"] + 0.35)
            if until <= word["start"]:
                continue
            text = " ".join(f"{{\\c&H00E5FF&}}{t}{{\\c&HFFFFFF&}}" if m == k else t
                            for m, t in enumerate(texts))
            lines.append(f"Dialogue: 0,{ass_time(word['start'])},{ass_time(until)},Cap,,"
                         f"0,0,0,,{{\\pos({WIDTH // 2},{y})\\fs{size}}}{text}")
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def fill(width, height):
    return (f"scale={width}:{height}:force_original_aspect_ratio=increase:flags=lanczos,"
            f"crop={width}:{height},setsar=1")


def kept_parts(clip, fps):
    """The (from, to) parts of the clip to keep, in seconds from its start. They are
    rounded to whole frames so picture and sound stay in sync across cuts."""
    edges = [clip["start"], *(t for cut in clip["cuts"] for t in cut), clip["end"]]
    edges = [round((t - clip["start"]) * fps) / fps for t in edges]
    return list(zip(edges[::2], edges[1::2]))


def new_time(t, clip, parts):
    """Where a moment of the original video lands in the finished clip."""
    t -= clip["start"]
    return sum(min(max(t, a), b) - a for a, b in parts)


def join_parts(source, parts, kind):
    """Filter text that cuts out the dead air. kind is 'v' or 'a'; the result is [cutv] or [cuta]."""
    a = "a" if kind == "a" else ""
    n = len(parts)
    text = f"{source}{a}split={n}" + "".join(f"[{kind}{k}]" for k in range(n)) + ";"
    for k, (begin, finish) in enumerate(parts):
        text += (f"[{kind}{k}]{a}trim={begin:.5f}:{finish:.5f},{a}setpts=PTS-STARTPTS[{kind}p{k}];")
    joined = "".join(f"[{kind}p{k}]" for k in range(n))
    return text + f"{joined}concat=n={n}:v={int(kind == 'v')}:a={int(kind == 'a')}[cut{kind}]"


def video_filter(parts, facecam, below, fps):
    text = join_parts(f"[0:v:0]fps={fps},", parts, "v") + ";"
    tail = "ass=clip.ass,format=yuv420p[v]"
    if not facecam:
        return f"{text}[cutv]{fill(WIDTH, HEIGHT)},{tail}"
    x, y, w, h = facecam
    return (f"{text}[cutv]split[a][b];[a]{fill(WIDTH, GAME_HEIGHT)}[game];"
            f"[b]crop=iw*{w}:ih*{h}:iw*{x}:ih*{y},{fill(WIDTH, HEIGHT - GAME_HEIGHT)}[face];"
            f"{'[game][face]' if below else '[face][game]'}vstack,{tail}")


def audio_filter(seek, parts):
    """Measure the clip first, so the volume is corrected evenly instead of pumping."""
    # Going to stereo before measuring matters: doing it afterwards makes mono videos quieter.
    chain = join_parts("[0:a:0]aformat=channel_layouts=stereo,", parts, "a") + ";[cuta]"
    target = "loudnorm=I=-14:TP=-1.5:LRA=11"
    out = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", *seek, "-filter_complex",
                          f"{chain}{target}:print_format=json[a]", "-map", "[a]", "-f", "null", "-"],
                         capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
    match = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", out)
    if match:
        m = json.loads(match.group(0))
        if "inf" not in m["input_i"] + m["input_tp"]:
            target += (f":measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
                       f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    return f"{chain}{target},aresample=48000[a]"


def render(video, clip, words, target, facecam, below, font, fps):
    parts = kept_parts(clip, fps)
    seek = ["-ss", f"{clip['start']:.3f}", "-t", f"{clip['end'] - clip['start']:.3f}", "-i", str(video.resolve())]
    spoken = [{"text": w["text"], "start": new_time(w["start"], clip, parts), "end": new_time(w["end"], clip, parts)}
              for w in words[clip["i"]:clip["j"] + 1]]
    # With the facecam at the bottom, captions sit on the seam so they don't cover the face.
    y = GAME_HEIGHT if facecam and below else 1400
    with tempfile.TemporaryDirectory() as tmp:
        write_captions(Path(tmp) / "clip.ass", spoken, sum(b - a for a, b in parts), font, y)
        # Running inside tmp lets the filter use a plain file name (Windows paths break it).
        result = subprocess.run(
            ["ffmpeg", "-v", "error", "-y", *seek,
             "-filter_complex", video_filter(parts, facecam, below, fps) + ";" + audio_filter(seek, parts),
             "-map", "[v]", "-map", "[a]",
             "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-profile:v", "high",
             "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "out.mp4"],
            cwd=tmp, capture_output=True, text=True, encoding="utf-8", errors="replace")
        if result.returncode:
            die(f"ffmpeg could not make {target.name}:\n{result.stderr[-2000:]}")
        shutil.move(str(Path(tmp) / "out.mp4"), str(target))


# ---------------------------------------------------------------- 6. captions.txt

def hook_quote(words):
    """The most exciting short line in the clip, without cursing or banned brands."""
    points = hype_points(words)
    best, best_score = "", 0.0
    first = 0
    for k, word in enumerate(words):
        last = k + 1 == len(words)
        if last or word["text"][-1] in ".!?" or words[k + 1]["start"] - word["end"] > 0.6:
            tokens = words[first:k + 1]
            if 2 <= len(tokens) <= 9 and not any(CURSE.match(clean(w["text"])) for w in tokens) \
                    and not BRANDS.search(" ".join(w["text"] for w in tokens)):
                score = sum(points[first:k + 1]) / math.sqrt(len(tokens))
                if score > best_score:
                    best, best_score = " ".join(w["text"] for w in tokens), score
            first = k + 1
    return best.strip(" .,!\"").upper()


def clip_mood(words):
    counts = Counter(HYPE_WORDS[t] for t in (clean(w["text"]) for w in words) if t in HYPE_WORDS)
    return counts.most_common(1)[0][0] if counts else "hype"


def stamp(seconds):
    s = int(seconds)
    return f"{s // 3600}:{s // 60 % 60:02}:{s % 60:02}" if s >= 3600 else f"{s // 60}:{s % 60:02}"


def write_posts(path, clips, words, video_title):
    out, used, quotes = [], Counter(), set()
    for number, clip in enumerate(clips, 1):
        spoken = words[clip["i"]:clip["j"] + 1]
        mood, quote = clip_mood(spoken), hook_quote(spoken)
        if not quote or quote in quotes:
            quote = f"FOLTYN MOMENT #{number}"
        else:
            quotes.add(quote)
            quote = f'"{quote}"'
        variant = used[mood]
        used[mood] += 1
        caption = CAPTIONS[mood][variant % 3].format(q=quote)
        title = f"{YOUTUBE_TAG} {TITLES[mood][variant % 3].format(q=quote)}"
        if len(title) > 100:   # YouTube's limit
            title = title[:99].rstrip() + "…"
        out += [f"===== clip_{number}.mp4  (from {stamp(clip['start'])} to {stamp(clip['end'])}) =====", "",
                "TIKTOK CAPTION:", f"{TIKTOK_TAG} {caption}", HASHTAGS, "",
                "YOUTUBE SHORTS TITLE:", title, ""]
        cursing = sorted({clean(w["text"]) for w in spoken if CURSE.match(clean(w["text"]))})
        brands = sorted({m.lower() for m in BRANDS.findall(clip["text"])})
        if cursing:
            out.append(f"!! CURSING HEARD: {', '.join(cursing)}")
        if brands:
            out.append(f"!! POSSIBLE BANNED BRAND OR GTA 5 MENTION: {', '.join(brands)}")
        if cursing or brands:
            out.append("")
    if BRANDS.search(video_title):
        out += [f"!! THE VIDEO'S TITLE MAY MENTION A BANNED BRAND OR GTA 5: {video_title}", ""]
    out += ["===== CHECK EVERY CLIP BEFORE POSTING =====",
            "[ ] No cursing (listen to the whole clip)",
            "[ ] No external logos on screen (Stake, Rainbet, Kalshi or similar)",
            "[ ] No GTA 5 footage",
            "The warnings above come only from the speech and the video title. This tool can't see",
            "logos or tell which game is on screen, so no warning does NOT mean the clip is clean."]
    path.write_text("\n".join(out) + "\n", encoding="utf-8")


# ---------------------------------------------------------------- command line

def facecam_box(text):
    if text in FACECAM_PRESETS:
        return FACECAM_PRESETS[text]
    try:
        x, y, w, h = (float(v) for v in text.split(","))
    except ValueError:
        raise argparse.ArgumentTypeError(
            f"use {', '.join(FACECAM_PRESETS)}, or four numbers like 0.0,0.7,0.25,0.3")
    if not (0 <= x and 0 <= y and w > 0 and h > 0 and x + w <= 1.0001 and y + h <= 1.0001):
        raise argparse.ArgumentTypeError("the numbers are fractions from 0 to 1 and must stay inside the frame")
    return x, y, w, h


def main():
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("url", help="YouTube link, or a video file on this computer")
    parser.add_argument("--facecam", type=facecam_box, metavar="WHERE",
                        help="put the facecam above the gameplay: a corner such as bottom-left, or x,y,w,h")
    parser.add_argument("--facecam-below", action="store_true",
                        help="with --facecam: gameplay on top and the facecam at the bottom")
    parser.add_argument("--model", default="small",
                        help="Whisper model: tiny, base, small (default), medium, large-v3")
    parser.add_argument("--language", help="spoken language, such as en (default: detect)")
    parser.add_argument("--font", default="Arial Black" if platform.system() in ("Windows", "Darwin")
                        else "DejaVu Sans", help="caption font installed on this computer")
    parser.add_argument("--cookies-from-browser", metavar="BROWSER",
                        help="use your YouTube sign-in from chrome, firefox, edge...")
    args = parser.parse_args()

    local = Path(args.url)
    is_local = not re.match(r"https?://", args.url) and local.is_file()
    if not is_local:
        video_id(args.url)      # catch a bad link before installing anything
    check_dependencies(needs_download=not is_local)

    work, output = Path("clipper_work"), Path("output_clips")
    work.mkdir(exist_ok=True)
    output.mkdir(exist_ok=True)

    video, title = (local, local.stem) if is_local else download(args.url, work, args.cookies_from_browser)
    info = probe(video)
    if min(info["width"], info["height"]) < 1080:
        print(f"Note: this video is only {info['width']}x{info['height']}, so the clips will look softer.")

    audio = read_audio(video)
    words = transcribe(video, audio, work, args.model, args.language, info["duration"])
    if not words:
        die("Whisper didn't find any speech in this video.")
    levels, hop = loudness_curve(audio)
    clips = pick_moments(words, levels, hop, info["duration"])
    if not clips:
        die("No 20 to 45 second moment with enough talking was found in this video.")

    for old in [*output.glob("clip_[0-9].mp4"), output / "captions.txt"]:
        old.unlink(missing_ok=True)
    fps = min(60, max(24, round(info["fps"])))
    for number, clip in enumerate(clips, 1):
        target = output / f"clip_{number}.mp4"
        print(f"  {target}: {stamp(clip['start'])} to {stamp(clip['end'])} "
              f"({sum(b - a for a, b in kept_parts(clip, fps)):.0f}s after cutting dead air)", flush=True)
        render(video, clip, words, target, args.facecam, args.facecam_below, args.font, fps)
    write_posts(output / "captions.txt", clips, words, title)

    step(f"Done: {len(clips)} clips and captions.txt are in {output.resolve()}")
    if len(clips) < CLIP_COUNT:
        print(f"WARNING: only {len(clips)} separate moments were good enough, so there are fewer "
              f"than {CLIP_COUNT} clips. Try a longer video.")
    print("Before posting, check every clip: no cursing, no external logos "
          "(Stake/Rainbet/Kalshi), no GTA 5 footage.")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit("\nStopped.")
