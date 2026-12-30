#!/usr/bin/env python3
"""Fetch CC0 Poly Haven assets into assets/polyhaven/ for the 3D scenes.

  python3 scripts/polyhaven.py tex brick_wall_001 [1k|2k]   -> <id>/diff.jpg, nor_gl.jpg, rough.jpg, ao.jpg, disp.jpg
  python3 scripts/polyhaven.py hdri sunflowers_puresky [1k] -> <id>.hdr  (equirect lighting/reflections)
  python3 scripts/polyhaven.py search textures brick         -> matching asset ids

In a scene: polyTex("brick_wall_001", [rx, ry]) / polyHdri("sunflowers_puresky") from render/lib/surface.js.
"""
import json, os, sys, urllib.request
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "polyhaven")
API = "https://api.polyhaven.com"
UA = {"User-Agent": "video-pipeline/1.0"}

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()

def save(url, path):
    if os.path.exists(path): return path
    os.makedirs(os.path.dirname(path), exist_ok=True)
    data = get(url); open(path, "wb").write(data); print("got", os.path.relpath(path, ROOT), len(data) // 1024, "KB")
    return path

def tex(aid, res="1k"):
    files = json.loads(get(f"{API}/files/{aid}"))
    for key, name in [("Diffuse", "diff"), ("nor_gl", "nor_gl"), ("Rough", "rough"), ("AO", "ao"), ("Displacement", "disp")]:
        if key in files and res in files[key]:
            f = files[key][res].get("jpg") or files[key][res].get("png")
            save(f["url"], os.path.join(ROOT, aid, name + os.path.splitext(f["url"])[1]))

def hdri(aid, res="1k"):
    f = json.loads(get(f"{API}/files/{aid}"))["hdri"][res]["hdr"]
    save(f["url"], os.path.join(ROOT, aid + ".hdr"))

def search(kind, word):
    d = json.loads(get(f"{API}/assets?t={kind}"))
    print("\n".join(k for k, v in d.items() if word in k or word in " ".join(v.get("tags", []) + v.get("categories", []))))

if __name__ == "__main__":
    cmd, *a = sys.argv[1:]
    {"tex": tex, "hdri": hdri, "search": search}[cmd](*a)
