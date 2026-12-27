#!/usr/bin/env python3
"""Write an .srt caption file from build/timeline.json.

The captions use the same 1-3 word chunks as the burned-in captions (render/lib/core.js), and take their text from
inputs/script.txt (not from speech recognition), so upload them to YouTube/TikTok to replace auto-captions.

    python3 scripts/export_srt.py [out.srt]      (default: outputs/<name>_captions.srt)
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.load(open(os.path.join(ROOT, "build", "timeline.json")))
END_RE = re.compile(r"[.,?!…;:][\"”]?$")


def chunks(words):
    out, i = [], 0
    while i < len(words):
        grp = [words[i]]
        while len(grp) < 3:
            last, j = grp[-1], i + len(grp)
            if j >= len(words):
                break
            nx = words[j]
            if nx["line"] != last["line"] or END_RE.search(last["text"]):
                break
            txt = " ".join(w["text"] for w in grp) + " " + nx["text"]
            if len(txt) > 13 or nx["end"] - grp[0]["start"] > 0.55 or last.get("accent") or nx.get("accent"):
                break
            grp.append(nx)
        out.append(grp)
        i += len(grp)
    return out


def stamp(t):
    t = max(0.0, t)
    h, m = int(t // 3600), int(t % 3600 // 60)
    s = t % 60
    return f"{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}".replace(",1000", ",999")


def main():
    cs = chunks(TL["words"])
    dur = TL["duration"]
    name = json.load(open(os.path.join(ROOT, "inputs", "project.json"))).get("name", "video")
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "outputs", f"{name}_captions.srt")
    lines = []
    for k, g in enumerate(cs):
        a = g[0]["start"]
        b = min(cs[k + 1][0]["start"], g[-1]["end"] + 0.6) if k + 1 < len(cs) else min(dur, g[-1]["end"] + 1.0)
        text = " ".join(w["text"] for w in g).replace('"', "").replace("“", "").replace("”", "")
        lines += [str(k + 1), f"{stamp(a)} --> {stamp(b)}", text, ""]
    open(out, "w").write("\n".join(lines))
    print(f"wrote {out} ({len(cs)} captions)")


if __name__ == "__main__":
    main()
