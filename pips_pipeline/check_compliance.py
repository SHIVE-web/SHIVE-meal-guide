#!/usr/bin/env python3
"""Check a finished video against the Pips campaign rules before uploading.

    python check_compliance.py output/pips.mp4 --post-text output/post_text.txt

Exits with 1 if a check fails. Some rules need your eyes; those are listed at the end.
"""

import argparse
import importlib.util
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

URL = "pips.orbs.world"
MIN_SECONDS, MAX_SECONDS = 15, 60
MANUAL = [
    "All footage is your own screen recording of pips.orbs.world",
    "You created a PIP and played at least 3 games, and several rounds or games are shown",
    "The first 2 seconds are gameplay, not the homepage or a loading screen",
    "No stretch is only menus",
    "What the voice says is true in your footage: the zero score in 3 seconds, the final score, "
    "and that new games drop daily",
    "No notifications, names or private details are visible",
    "The paid-promotion setting is on when you upload, and #ad is in the caption",
]


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("video", type=Path)
    p.add_argument("--post-text", type=Path, help="file with the text you will post")
    args = p.parse_args()
    if not shutil.which("ffprobe"):
        sys.exit("ERROR: ffmpeg is not installed. See README.md.")
    out = run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(args.video)])
    if out.returncode:
        sys.exit(f"ERROR: can't read {args.video}: {out.stderr.strip()}")
    data = json.loads(out.stdout)
    video = next((s for s in data["streams"] if s["codec_type"] == "video"), {})
    audio = any(s["codec_type"] == "audio" for s in data["streams"])
    seconds = float(data["format"].get("duration", 0))
    failed = False

    def show(ok, text):
        nonlocal failed
        failed |= ok is False
        print({True: "[PASS] ", False: "[FAIL] ", None: "[CHECK]"}[ok], text)

    size = f"{video.get('width')}x{video.get('height')}"
    show(size == "1080x1920", f"Size is {size} (needs 1080x1920)")
    show(MIN_SECONDS <= seconds <= MAX_SECONDS, f"Length is {seconds:.1f}s (allowed {MIN_SECONDS} to {MAX_SECONDS}, "
         "best 25 to 30)")
    show(audio, "Has a sound track")

    scan = run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(args.video), "-vf",
                "crop=iw:ih*0.45:0:ih*0.22,scale=320:-2,fps=10,freezedetect=n=0.001:d=2", "-af", "volumedetect",
                "-f", "null", "-"]).stderr
    if audio:
        level = re.search(r"mean_volume: (-?[\d.]+|-inf)", scan)
        level = float(level[1]) if level else -99
        show(level > -35, f"Sound is loud enough ({level:.0f} dB average)")
    still = sum(float(x) for x in re.findall(r"freeze_duration: ([\d.]+)", scan))
    if len(re.findall("freeze_start", scan)) > len(re.findall("freeze_end", scan)):
        still += seconds - float(re.findall(r"freeze_start: ([\d.]+)", scan)[-1])
    show(seconds - still >= MIN_SECONDS, f"{seconds - still:.0f}s of moving picture (needs {MIN_SECONDS}s of gameplay)")

    report_file = args.video.with_suffix(".report.json")
    if report_file.exists():
        report = json.loads(report_file.read_text(encoding="utf-8"))
        show(URL in report["url_text"], f"'{report['url_text']}' label is burned in")
        show(bool(report["captions"].strip()), "Captions are burned in")
        show(True if report["clips"] >= 3 else None, f"{report['clips']} gameplay clip(s) used (aim for 3 or more)")
        if report["score_missing"]:
            show(None, "No score was given, so the captions say 'hit...' with no number. Add --score")
    else:
        show(None, f"No pipeline report found. Check yourself that {URL} and captions are on screen")

    if audio and importlib.util.find_spec("faster_whisper"):
        from faster_whisper import WhisperModel
        segments, _ = WhisperModel("small.en", device="cpu", compute_type="int8").transcribe(read_audio(args.video))
        heard = " ".join(s.text for s in segments)
        said = re.search(r"\bpips\b", heard, re.I)
        show(True if said else None, 'The voice says "Pips"' if said else
             'Could not hear "Pips" clearly. Listen and make sure the voice says it')
        if not heard.strip():
            show(False, "No speech found. A voiceover is required")
    else:
        show(None, 'Listen and make sure there is a voiceover that says "Pips"')

    if args.post_text:
        text = args.post_text.read_text(encoding="utf-8")
        show(URL in text, f"Post text contains {URL}")
        show(True if re.search(r"#ad\b", text) else None, "Post text says it is an ad (#ad)")
    else:
        show(None, f"Make sure {URL} is in your post text (or pass --post-text)")

    print("\nCheck these yourself:")
    for item in MANUAL:
        print("  [ ]", item)
    print("\nRESULT:", "NOT READY, fix the FAIL lines above." if failed else
          "automatic checks passed. Finish the list above before posting.")
    sys.exit(1 if failed else 0)


def read_audio(path):
    """Decode with ffmpeg, because faster-whisper's own reader breaks with some PyAV versions."""
    import numpy as np
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
                         capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768


if __name__ == "__main__":
    main()
