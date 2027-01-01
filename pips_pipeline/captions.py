#!/usr/bin/env python3
"""Print ready-to-paste post text for TikTok, YouTube Shorts and Instagram Reels.

    python captions.py --score 1240 --save output/post_text.txt
"""

import argparse
import sys
from pathlib import Path

URL = "pips.orbs.world"


def build(score=None):
    beat = f"Beat my {score}" if score else "Beat my score"
    return {
        "TIKTOK CAPTION":
            f"This free browser game humbled me in 3 seconds 💀 {beat} 👉 {URL}\n"
            "#ad #pips #browsergames #freegames #gaming",
        "YOUTUBE SHORTS TITLE":
            "This Free Browser Game Humbled Me in 3 Seconds 💀 #shorts",
        "YOUTUBE SHORTS DESCRIPTION":
            f"Play free in your browser, no download: https://{URL}\n"
            f"{beat} and drop yours in the comments.\n\n"
            "#ad #pips #browsergames #gaming",
        "INSTAGRAM REELS CAPTION":
            f"Zero. Points. 😭 Then I locked in.\n{beat} at {URL} and comment your high score 👇\n\n"
            "#ad #pips #browsergames #freegames #gamingreels",
    }


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--score", help="your real high score")
    p.add_argument("--save", type=Path, help="also write the text to this file")
    args = p.parse_args()
    text = "\n\n".join(f"===== {name} =====\n{body}" for name, body in build(args.score).items())
    text += ("\n\n(#ad is there because Content Rewards pays you for these posts. Also turn on the app's own\n"
             "paid-promotion setting when you upload.)\n")
    print(text)
    if args.save:
        args.save.parent.mkdir(parents=True, exist_ok=True)
        args.save.write_text(text, encoding="utf-8")


if __name__ == "__main__":
    main()
