#!/usr/bin/env python3
"""Cotton Candy viral Short: hand-drawn doodle stickman animation.

1080x1920, 30 fps, 40 s. Draws every frame with pycairo (marker lines on warm paper,
2-frame line boil), renders text with Pillow, and pipes raw frames to FFmpeg.

    python3 scripts/cotton_candy_doodle.py                 # full render
    python3 scripts/cotton_candy_doodle.py --preview 1.0,9.2,30   # PNG stills -> previews/
    python3 scripts/cotton_candy_doodle.py --sfx           # also write a version with comic SFX

Outputs: outputs/cotton_candy_viral.mp4 (silent, ready for voiceover/Foley)
         outputs/cotton_candy_viral_narration.txt (timestamped narration script)
"""
import math, os, sys, subprocess, random
import cairo
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT_DIR = os.path.join(ROOT, "scripts", "fonts")
F_CAP = os.path.join(FONT_DIR, "LuckiestGuy-Regular.ttf")
F_MARK = os.path.join(FONT_DIR, "PermanentMarker-Regular.ttf")

W, H, FPS, DUR = 1080, 1920, 30, 40.0
NFR = int(DUR * FPS)
CAP_Y = 1420


def hexc(h, a=None):
    c = tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
    return c if a is None else c + (a,)


INK = hexc("#161412")
PAPER = hexc("#FAF7F0")
HEADFILL = hexc("#FFFDF8")
BLUE = hexc("#2B8EFF")
RED = hexc("#FF3B30")
YEL = hexc("#F5C400")
PINK = hexc("#FF7EB6")
PINK_D = hexc("#E2559A")
PINK_L = hexc("#FFC2DD")
GREEN = hexc("#5CC97A")
BGL = hexc("#8C8378")      # background doodle lines (lighter than characters)
BGF = hexc("#EFE9DD")
SWEAT = hexc("#8FD3FF")

# ------------------------------------------------------------------ time / easing
def cl(x, a=0.0, b=1.0):
    return a if x < a else b if x > b else x


def ss(a, b, t):
    u = cl((t - a) / (b - a)) if b != a else (1.0 if t >= b else 0.0)
    return u * u * (3 - 2 * u)


def eout(a, b, t, p=3):
    u = cl((t - a) / (b - a))
    return 1 - (1 - u) ** p


def eback(a, b, t, s=1.9):
    u = cl((t - a) / (b - a))
    u -= 1
    return 1 + (s + 1) * u ** 3 + s * u ** 2


def lerp(a, b, u):
    return a + (b - a) * u


def kf(keys, t):
    """Smooth keyframes [(t, value_or_tuple), ...]."""
    if t <= keys[0][0]:
        return keys[0][1]
    for (t0, v0), (t1, v1) in zip(keys, keys[1:]):
        if t <= t1:
            u = ss(t0, t1, t)
            if isinstance(v0, tuple):
                return tuple(lerp(a, b, u) for a, b in zip(v0, v1))
            return lerp(v0, v1, u)
    return keys[-1][1]


def spring(t0, t, amp, freq=13, damp=7):
    if t < t0:
        return 0.0
    u = t - t0
    return amp * (1 - math.exp(-damp * u) * math.cos(freq * u))


# ------------------------------------------------------------------ frame state / wobble
class S:
    f = 0
    t = 0.0
    boil = 0
    kc = 0
    bounds = []


WOB = 1.7


def nz(k, i=0):
    x = math.sin(S.boil * 127.1 + k * 311.7 + i * 74.7) * 43758.5453
    return (x - math.floor(x)) * 2 - 1


def key():
    S.kc += 1
    return S.kc


def wob(pts, k, amp=WOB):
    return [(x + amp * nz(k, 2 * i), y + amp * nz(k, 2 * i + 1)) for i, (x, y) in enumerate(pts)]


def smooth_path(ctx, pts, closed=False):
    n = len(pts)
    if n < 2:
        return
    if n == 2 and not closed:
        ctx.move_to(*pts[0]); ctx.line_to(*pts[1]); return
    P = pts + pts[:3] if closed else [pts[0]] + pts + [pts[-1]]
    ctx.move_to(*(pts[0] if not closed else P[1]))
    rng = range(0, n) if closed else range(0, n - 1)
    for i in rng:
        p0, p1, p2, p3 = P[i], P[i + 1], P[i + 2], P[i + 3]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        ctx.curve_to(c1[0], c1[1], c2[0], c2[1], p2[0], p2[1])
    if closed:
        ctx.close_path()


def setc(ctx, c, a=1.0):
    if len(c) == 4:
        ctx.set_source_rgba(*c)
    else:
        ctx.set_source_rgba(c[0], c[1], c[2], a)


def line(ctx, pts, w=11, col=INK, closed=False, fill=None, alpha=1.0, amp=WOB, smooth=True):
    k = key()
    p = wob(pts, k, amp)
    if smooth:
        smooth_path(ctx, p, closed)
    else:
        ctx.move_to(*p[0])
        for q in p[1:]:
            ctx.line_to(*q)
        if closed:
            ctx.close_path()
    if fill is not None:
        setc(ctx, fill, alpha)
        if w > 0:
            ctx.fill_preserve()
        else:
            ctx.fill()
    if w > 0:
        setc(ctx, col, alpha)
        ctx.set_line_width(w)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.set_line_join(cairo.LINE_JOIN_ROUND)
        ctx.stroke()
    ctx.new_path()


def ell_pts(cx, cy, rx, ry, n=22, a0=0, a1=2 * math.pi, rot=0):
    out = []
    cr, sr = math.cos(rot), math.sin(rot)
    for i in range(n):
        a = a0 + (a1 - a0) * i / (n if a1 - a0 >= 2 * math.pi - 1e-6 else n - 1)
        x, y = rx * math.cos(a), ry * math.sin(a)
        out.append((cx + x * cr - y * sr, cy + x * sr + y * cr))
    return out


def circ(ctx, cx, cy, r, w=11, col=INK, fill=None, alpha=1.0, n=22):
    line(ctx, ell_pts(cx, cy, r, r, n), w, col, closed=True, fill=fill, alpha=alpha, amp=WOB * 0.8)


def ell(ctx, cx, cy, rx, ry, w=11, col=INK, fill=None, alpha=1.0, n=22, rot=0):
    line(ctx, ell_pts(cx, cy, rx, ry, n, rot=rot), w, col, closed=True, fill=fill, alpha=alpha, amp=WOB * 0.8)


def rect(ctx, x, y, w_, h_, w=10, col=INK, fill=None, alpha=1.0, r=10):
    # rounded rectangle drawn as a wobbly polyline
    pts = []
    for cx, cy, a0 in ((x + w_ - r, y + r, -math.pi / 2), (x + w_ - r, y + h_ - r, 0),
                       (x + r, y + h_ - r, math.pi / 2), (x + r, y + r, math.pi)):
        for j in range(4):
            a = a0 + (math.pi / 2) * j / 3
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    line(ctx, pts, w, col, closed=True, fill=fill, alpha=alpha, smooth=False)


def dot(ctx, x, y, r, col=INK, alpha=1.0):
    setc(ctx, col, alpha)
    ctx.arc(x, y, r, 0, 2 * math.pi)
    ctx.fill()


# ------------------------------------------------------------------ text sprites
_cache = {}


def tsprite(text, size, fill=(22, 20, 18), stroke=0, sfill=(255, 255, 255), font=F_CAP):
    k = (text, size, fill, stroke, sfill, font)
    if k in _cache:
        return _cache[k]
    f = ImageFont.truetype(font, size)
    d0 = ImageDraw.Draw(Image.new("RGBA", (4, 4)))
    bb = d0.textbbox((0, 0), text, font=f, stroke_width=stroke)
    w, h = bb[2] - bb[0] + 12, bb[3] - bb[1] + 12
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(img).text((6 - bb[0], 6 - bb[1]), text, font=f, fill=fill,
                             stroke_width=stroke, stroke_fill=sfill)
    arr = np.asarray(img).astype(np.float32)
    a = arr[..., 3:4] / 255.0
    rgb = arr[..., :3] * a
    bgra = np.dstack([rgb[..., 2], rgb[..., 1], rgb[..., 0], arr[..., 3]]).astype(np.uint8)
    data = bytearray(bgra.tobytes())
    surf = cairo.ImageSurface.create_for_data(data, cairo.FORMAT_ARGB32, w, h, w * 4)
    _cache[k] = (surf, data, w, h)
    return _cache[k]


def blit(ctx, spr, x, y, sc=1.0, rot=0.0, alpha=1.0):
    surf, _, w, h = spr
    sc = sc if abs(sc) > 0.02 else 0.02
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(sc, sc)
    ctx.set_source_surface(surf, -w / 2, -h / 2)
    ctx.paint_with_alpha(alpha)
    ctx.restore()


def text(ctx, s, x, y, size, fill=(22, 20, 18), stroke=0, sfill=(255, 255, 255), font=F_CAP, sc=1, rot=0, alpha=1):
    blit(ctx, tsprite(s, size, fill, stroke, sfill, font), x, y, sc, rot, alpha)


# ------------------------------------------------------------------ comic FX
def star_poly(cx, cy, r1, r2, n=12, rot=0):
    pts = []
    for i in range(n * 2):
        a = rot + math.pi * i / n
        r = r1 if i % 2 == 0 else r2
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def sfx(ctx, s, x, y, t0, col=YEL, size=110, rot=-0.12, life=1.0, tcol=(255, 255, 255)):
    ts = S.t - t0
    if ts < 0 or ts > life:
        return
    sc = max(0.03, eback(0, 0.16, ts, 2.4))
    a = 1 - ss(life * 0.7, life, ts)
    yy = y - 50 * ss(0.2, life, ts)
    spr = tsprite(s, size, tcol, 9, (22, 20, 18))
    w = spr[2]
    ctx.save()
    ctx.translate(x, yy)
    ctx.rotate(rot)
    ctx.scale(sc, sc)
    line(ctx, star_poly(0, 0, w * 0.62, w * 0.45, 13, ts * 0.6), 8, INK, closed=True, fill=col, alpha=a, smooth=False)
    ctx.restore()
    blit(ctx, spr, x, yy, sc, rot, a)


def sweat(ctx, x, y, s=1.0, alpha=1.0):
    pts = [(x, y - 26 * s), (x + 14 * s, y), (x, y + 12 * s), (x - 14 * s, y)]
    line(ctx, [(x, y - 28 * s)] + ell_pts(x, y + 2 * s, 13 * s, 12 * s, 10, -0.2, math.pi + 0.2),
         5, INK, closed=True, fill=SWEAT, alpha=alpha)


def sparkle(ctx, x, y, r, col=PINK, alpha=1.0, rot=0):
    line(ctx, star_poly(x, y, r, r * 0.32, 4, rot), 0, col, closed=True, fill=col, alpha=alpha, smooth=False)


def speed_lines_h(ctx, x0, x1, y0, y1, n=9, alpha=0.8, w=6):
    for i in range(n):
        yy = lerp(y0, y1, (i + 0.5) / n) + 10 * nz(900 + i)
        ln = (x1 - x0) * (0.4 + 0.5 * abs(nz(950 + i)))
        xs = x0 + (x1 - x0 - ln) * abs(nz(980 + i))
        line(ctx, [(xs, yy), (xs + ln, yy)], w, INK, alpha=alpha)


def radial_lines(ctx, cx, cy, r0, r1, n=26, w=7, col=INK, alpha=0.7):
    for i in range(n):
        a = 2 * math.pi * i / n + 0.08 * nz(700 + i)
        rr0 = r0 * (1 + 0.15 * abs(nz(760 + i)))
        line(ctx, [(cx + rr0 * math.cos(a), cy + rr0 * math.sin(a)), (cx + r1 * math.cos(a), cy + r1 * math.sin(a))],
             w, col, alpha=alpha)


def cloud(ctx, x, y, r, alpha=1.0, seed=0):
    rnd = random.Random(seed)
    blobs = [(0, 0, 1.0)] + [((rnd.uniform(-1, 1)) * 0.9, rnd.uniform(-0.6, 0.5), rnd.uniform(0.55, 0.85)) for _ in range(6)]
    # glow
    g = cairo.RadialGradient(x, y, r * 0.3, x, y, r * 2.2)
    g.add_color_stop_rgba(0, 1, 0.55, 0.78, 0.45 * alpha)
    g.add_color_stop_rgba(1, 1, 0.55, 0.78, 0)
    ctx.set_source(g)
    ctx.arc(x, y, r * 2.2, 0, 2 * math.pi)
    ctx.fill()
    for bx, by, br in blobs:
        circ(ctx, x + bx * r, y + by * r, br * r * 0.75, 12, PINK_D, alpha=alpha, n=16)
    for bx, by, br in blobs:
        circ(ctx, x + bx * r, y + by * r, br * r * 0.75, 0, fill=PINK, alpha=alpha, n=16)
    for bx, by, br in blobs[:4]:
        circ(ctx, x + bx * r - br * r * 0.2, y + by * r - br * r * 0.25, br * r * 0.28, 0, fill=PINK_L, alpha=alpha * 0.9, n=12)


def cone(ctx, x, y, s=1.0, alpha=1.0, seed=3):
    # paper cone held at (x, y) with a pink cloud on top
    line(ctx, [(x - 22 * s, y - 20 * s), (x + 22 * s, y - 20 * s), (x, y + 60 * s)], 7 * s, INK, closed=True,
         fill=hexc("#FFF1C9"), alpha=alpha, smooth=False)
    cloud(ctx, x, y - 70 * s, 55 * s, alpha, seed)


def bill(ctx, x, y, rot, s=1.0):
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s)
    rect(ctx, -48, -26, 96, 52, 6, INK, fill=hexc("#9BE3A9"), r=6)
    circ(ctx, 0, 0, 16, 4, INK, fill=hexc("#D7F5DD"), n=12)
    ctx.restore()
    text(ctx, "$", x, y, int(34 * s), (22, 120, 50), rot=rot)


# ------------------------------------------------------------------ stickman
TOR, NK, R, UA, FA, TH, SH = 230, 26, 78, 118, 112, 128, 124
LW = 12


def vdir(a):
    r = math.radians(a)
    return math.sin(r), math.cos(r)


def ik(p, t, l1, l2, bend=1):
    dx, dy = t[0] - p[0], t[1] - p[1]
    d = math.hypot(dx, dy)
    d = cl(d, abs(l1 - l2) + 1, l1 + l2 - 0.5)
    base = math.atan2(dy, dx)
    a = math.acos(cl((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1))
    e = (p[0] + l1 * math.cos(base + bend * a), p[1] + l1 * math.sin(base + bend * a))
    h = (p[0] + d * math.cos(base), p[1] + d * math.sin(base))
    return e, h


def track(ctx, x, y, r=0):
    """Record device-space extents for the frame-margin check."""
    for dx, dy in ((r, 0), (-r, 0), (0, r), (0, -r)):
        S.bounds.append(ctx.user_to_device(x + dx, y + dy))


def face(ctx, eyes="dot", brows=None, mouth="smile", look=(0, 0), glasses=None, blush=False):
    lx, ly = look
    ex, ey = 27, -6
    for sgn in (-1, 1):
        x, y = sgn * ex + lx, ey + ly
        e = eyes
        if eyes == "wink":
            e = "dot" if sgn < 0 else "happy"
        if e == "dot":
            dot(ctx, x, y, 9.5)
        elif e == "wide":
            circ(ctx, x, y - 2, 19, 6, INK, fill=(1, 1, 1), n=16)
            dot(ctx, x + lx * 0.3, y - 2 + ly * 0.3, 8)
        elif e == "half":
            line(ctx, [(x - 15, y - 3), (x + 15, y - 3)], 7)
            ctx.arc(x, y - 1, 9, 0, math.pi); setc(ctx, INK); ctx.fill()
        elif e == "happy":
            line(ctx, ell_pts(x, y + 6, 13, 11, 8, math.pi, 2 * math.pi), 7)
        elif e == "closed":
            line(ctx, ell_pts(x, y - 4, 13, 9, 8, 0, math.pi), 7)
        elif e == "x":
            line(ctx, [(x - 10, y - 10), (x + 10, y + 10)], 7)
            line(ctx, [(x + 10, y - 10), (x - 10, y + 10)], 7)
    if brows:
        for sgn in (-1, 1):
            bx = sgn * ex
            if brows == "angry":
                p = [(bx - sgn * 18, -40), (bx + sgn * 14, -26)]
            elif brows == "worried":
                p = [(bx - sgn * 16, -28), (bx + sgn * 14, -40)]
            elif brows == "raised":
                p = [(bx - 16, -40), (bx, -47), (bx + 16, -40)]
            elif brows == "smug":
                p = [(bx - 16, -36), (bx + 16, -36 - (10 if sgn > 0 else 0))]
            else:
                p = [(bx - 15, -34), (bx + 15, -34)]
            line(ctx, p, 8)
    my = 32
    if mouth == "smile":
        line(ctx, ell_pts(0, my - 10, 24, 14, 9, 0.35, math.pi - 0.35), 7)
    elif mouth == "grin":
        line(ctx, [(-30, my - 6)] + ell_pts(0, my - 6, 30, 22, 10, 0.05, math.pi - 0.05) + [(30, my - 6)], 6,
             INK, closed=True, fill=INK)
        line(ctx, [(-24, my - 2), (24, my - 2)], 6, (1, 1, 1))
    elif mouth == "laugh":
        line(ctx, ell_pts(0, my - 10, 36, 34, 14, 0, math.pi), 6, INK, closed=True, fill=INK)
        ell(ctx, 0, my + 14, 15, 8, 0, fill=hexc("#FF6F91"), n=10)
    elif mouth == "shout":
        ell(ctx, 0, my + 2, 24, 30, 6, INK, fill=INK, n=14)
        ell(ctx, 0, my + 18, 13, 8, 0, fill=hexc("#FF6F91"), n=10)
    elif mouth == "o":
        ell(ctx, 0, my + 2, 11, 15, 6, INK, fill=INK, n=12)
    elif mouth == "flat":
        line(ctx, [(-16, my), (16, my)], 7)
    elif mouth == "smirk":
        line(ctx, [(-20, my + 2), (4, my + 2), (22, my - 8)], 7)
    elif mouth == "tongue":
        line(ctx, ell_pts(0, my - 10, 24, 14, 9, 0.35, math.pi - 0.35), 7)
        ell(ctx, 14, my + 8, 9, 11, 5, INK, fill=hexc("#FF6F91"), n=10)
    elif mouth == "frown":
        line(ctx, ell_pts(0, my + 12, 20, 12, 9, math.pi + 0.4, 2 * math.pi - 0.4), 7)
    elif mouth == "upper":
        ell(ctx, 0, my + 4, 30, 14, 6, INK, fill=INK, n=14)
        line(ctx, [(-22, my - 2), (22, my - 2)], 6, (1, 1, 1))
    if blush:
        for sgn in (-1, 1):
            ell(ctx, sgn * 44, 18, 11, 6, 0, fill=hexc("#FF9BB8"), alpha=0.6, n=10)
    if glasses is not None:
        gy = glasses
        for sgn in (-1, 1):
            rect(ctx, sgn * ex - 23, ey - 16 + gy, 46, 30, 5, INK, fill=INK, r=9)
            line(ctx, [(sgn * ex - 12, ey - 8 + gy), (sgn * ex - 2, ey - 14 + gy)], 4, (1, 1, 1), alpha=0.85)
        line(ctx, [(-5, ey - 6 + gy), (5, ey - 6 + gy)], 6)


def accessory(ctx, acc):
    if acc == "mirror":
        line(ctx, [(-R * 0.97, -R * 0.24), (0, -R * 0.42), (R * 0.97, -R * 0.24)], 9)
        circ(ctx, -6, -R * 0.62, 31, 8, INK, fill=BLUE, n=18)
        circ(ctx, -6, -R * 0.62, 8, 4, INK, fill=HEADFILL, n=10)
        line(ctx, ell_pts(-6, -R * 0.62, 21, 21, 8, math.pi * 1.1, math.pi * 1.6), 5, (1, 1, 1), alpha=0.9)
    elif acc == "nurse":
        ctx.save()
        ctx.arc(0, 0, R + 2, 0, 2 * math.pi); ctx.clip()
        line(ctx, [(-R * 1.1, -R * 0.40), (0, -R * 0.52), (R * 1.1, -R * 0.40)], 26, RED)
        ctx.restore()
        rect(ctx, -19, -R * 0.50 - 19, 38, 38, 5, INK, fill=(1, 1, 1), r=6)
        line(ctx, [(0, -R * 0.50 - 12), (0, -R * 0.50 + 12)], 8, RED)
        line(ctx, [(-12, -R * 0.50), (12, -R * 0.50)], 8, RED)
    elif acc == "tophat":
        ctx.save(); ctx.rotate(math.radians(-6))
        top = -R * 0.84
        rect(ctx, -R * 0.6, top - R * 1.3, R * 1.2, R * 1.3, 9, INK, fill=YEL, r=6)
        rect(ctx, -R * 0.6, top - 30, R * 1.2, 20, 0, fill=INK, r=2)
        ell(ctx, 0, top, R * 1.02, 14, 9, INK, fill=YEL, n=20)
        ctx.restore()


def stick(ctx, x, y, s=1.0, lean=0.0, tilt=0.0, neck=0.0, armL=None, armR=None, legL=None, legR=None,
          fc=None, acc=None, shrug=0.0, hold=None, head_scale=1.0):
    """Hip at world (x, y). Arms: ('a', upper_deg, fore_deg) local angles (0 = down, 90 = right,
    180 = up) or ('t', world_x, world_y, bend). Returns world points of hands and head."""
    fc = fc or {}
    armL = armL or ("a", -18, -8)
    armR = armR or ("a", 18, 8)
    legL = legL or ("a", -14, -6)
    legR = legR or ("a", 14, 6)
    th = math.radians(lean)
    ct, st_ = math.cos(th), math.sin(th)

    def to_world(px, py):
        return (x + s * (px * ct - py * st_), y + s * (px * st_ + py * ct))

    def to_local(wx, wy):
        dx, dy = (wx - x) / s, (wy - y) / s
        return (dx * ct + dy * st_, -dx * st_ + dy * ct)

    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(th)
    ctx.scale(s, s)
    shy = -TOR + 22 - shrug
    neck_top = (0, -TOR - NK - neck)
    hc = (0, neck_top[1] - R * head_scale)

    def limb(origin, spec, l1, l2, outward):
        if spec[0] == "a":
            dx, dy = vdir(spec[1]); e = (origin[0] + dx * l1, origin[1] + dy * l1)
            dx2, dy2 = vdir(spec[2]); h = (e[0] + dx2 * l2, e[1] + dy2 * l2)
        else:
            tl = to_local(spec[1], spec[2])
            e, h = ik(origin, tl, l1, l2, spec[3] if len(spec) > 3 else 1)
        return e, h

    # legs
    feet = []
    for spec, sgn in ((legL, -1), (legR, 1)):
        k, f_ = limb((0, 0), spec, TH, SH, sgn)
        line(ctx, [(0, 0), k, f_], LW)
        line(ctx, [f_, (f_[0] + sgn * 24, f_[1] + 2)], LW)
        feet.append(f_)
        track(ctx, f_[0] + sgn * 24, f_[1], 6)
    # torso + neck
    line(ctx, [(0, 0), (0, -TOR * 0.5), (0, -TOR)], LW)
    line(ctx, [(0, -TOR), neck_top], LW)
    # head
    ctx.save()
    ctx.translate(*hc)
    ctx.rotate(math.radians(tilt))
    ctx.scale(head_scale, head_scale)
    circ(ctx, 0, 0, R, 11, INK, fill=HEADFILL, n=26)
    track(ctx, 0, 0, R + 4)
    if acc == "tophat":
        track(ctx, 0, -R * 2.2, 0)
    face(ctx, **fc)
    accessory(ctx, acc)
    ctx.restore()
    # arms
    hands = {}
    for spec, sgn, nm in ((armL, -1, "L"), (armR, 1, "R")):
        o = (sgn * 4, shy)
        e, h = limb(o, spec, UA, FA, sgn)
        line(ctx, [o, e, h], LW)
        dot(ctx, h[0], h[1], 11)
        track(ctx, h[0], h[1], 10)
        hands[nm] = to_world(*h)
    ctx.restore()
    out = {"hands": hands, "head": to_world(*hc), "neck": to_world(0, -TOR), "hip": (x, y),
           "R": R * s * head_scale}
    if hold:
        for nm, kind, *args in hold:
            hx, hy = hands[nm]
            if kind == "mug":
                mug(ctx, hx, hy, s)
            elif kind == "cone":
                cone(ctx, hx, hy - 10 * s, s * (args[0] if args else 1.0))
            elif kind == "bag":
                sugar_bag(ctx, hx, hy, s * (args[0] if args else 1.0))
    return out


def mug(ctx, x, y, s=1.0):
    rect(ctx, x - 24 * s, y - 34 * s, 48 * s, 58 * s, 7 * s, INK, fill=hexc("#FFFFFF"), r=6 * s)
    line(ctx, ell_pts(x + 30 * s, y - 6 * s, 13 * s, 15 * s, 9, -math.pi / 2, math.pi / 2), 7 * s)
    for i in range(2):
        xx = x - 8 * s + i * 16 * s
        line(ctx, [(xx, y - 44 * s), (xx + 7 * s, y - 60 * s), (xx - 3 * s, y - 76 * s), (xx + 5 * s, y - 92 * s)],
             5 * s, BGL, alpha=0.8)


def sugar_bag(ctx, x, y, s=1.0):
    pts = [(x - 95 * s, y + 110 * s), (x - 105 * s, y - 40 * s), (x - 70 * s, y - 120 * s), (x - 30 * s, y - 100 * s),
           (x, y - 130 * s), (x + 35 * s, y - 100 * s), (x + 75 * s, y - 122 * s), (x + 105 * s, y - 40 * s),
           (x + 95 * s, y + 110 * s)]
    line(ctx, pts, 10 * s, INK, closed=True, fill=hexc("#FFFFFF"))
    text(ctx, "SUGAR", x, y + 10 * s, int(54 * s), (22, 20, 18), rot=-0.05)
    for i in range(3):
        sparkle(ctx, x - 60 * s + i * 60 * s, y - 70 * s, 12 * s, PINK, 0.9, i)


def mini(ctx, x, y, s, phase, t, holdcone=False, cheer=False):
    """Small crowd stickman, feet at (x, y)."""
    bob = abs(math.sin(t * 6 + phase)) * 10 * s * (2.2 if cheer else 1)
    hip = y - 250 * s - bob
    lw = max(4, 11 * s)
    sw = math.sin(t * 6 + phase) * 10
    line(ctx, [(x, hip), (x - 40 * s, y - bob * 0.2)], lw)
    line(ctx, [(x, hip), (x + 40 * s, y - bob * 0.2)], lw)
    top = hip - 210 * s
    line(ctx, [(x, hip), (x, top)], lw)
    shy = top + 30 * s
    if cheer:
        line(ctx, [(x, shy), (x - 70 * s, shy - 120 * s - sw * s)], lw)
        line(ctx, [(x, shy), (x + 70 * s, shy - 120 * s + sw * s)], lw)
    else:
        line(ctx, [(x, shy), (x - 60 * s, shy + 150 * s)], lw)
        line(ctx, [(x, shy), (x + 75 * s, shy + 90 * s)], lw)
    hr = 70 * s
    circ(ctx, x, top - hr, hr, lw, INK, fill=HEADFILL, n=14)
    dot(ctx, x - 22 * s, top - hr - 5 * s, max(2.5, 8 * s))
    dot(ctx, x + 22 * s, top - hr - 5 * s, max(2.5, 8 * s))
    line(ctx, ell_pts(x, top - hr + 14 * s, 20 * s, 12 * s, 7, 0.4, math.pi - 0.4), max(3, 6 * s))
    if holdcone:
        cone(ctx, x + 75 * s, shy + 60 * s, s * 0.9, seed=int(phase * 10))


def tooth_buddy(ctx, x, y, s=1.0, scared=True):
    pts = [(x - 50 * s, y - 60 * s), (x - 25 * s, y - 75 * s), (x, y - 62 * s), (x + 25 * s, y - 75 * s), (x + 50 * s, y - 60 * s),
           (x + 48 * s, y), (x + 30 * s, y + 70 * s), (x + 12 * s, y + 70 * s), (x, y + 25 * s), (x - 12 * s, y + 70 * s),
           (x - 30 * s, y + 70 * s), (x - 48 * s, y)]
    line(ctx, pts, 8 * s, INK, closed=True, fill=(1, 1, 1))
    for sgn in (-1, 1):
        circ(ctx, x + sgn * 17 * s, y - 25 * s, 10 * s, 4 * s, INK, fill=(1, 1, 1), n=10)
        dot(ctx, x + sgn * 17 * s, y - 23 * s, 4.5 * s)
    ell(ctx, x, y + 2 * s, 8 * s, 10 * s, 4 * s, INK, fill=INK, n=10)
    if scared:
        sweat(ctx, x + 55 * s, y - 70 * s, 0.9 * s)


# ------------------------------------------------------------------ backgrounds
FLOOR = 1490


def floor_lines(ctx, y0=FLOOR, xspan=(-700, 1800), ybot=3300, col=BGL):
    line(ctx, [(xspan[0], y0), (xspan[1], y0)], 7, col)
    for i in range(-10, 21):
        x0 = 540 + (i - 5) * 150
        line(ctx, [(x0, y0 + 4), (540 + (x0 - 540) * 2.6, y0 + 520)], 4, col, alpha=0.35)
    for yy in (y0 + 110, y0 + 260, y0 + 450):
        line(ctx, [(xspan[0], yy), (xspan[1], yy)], 4, col, alpha=0.35)


def floor_props(ctx, kind):
    if kind == "office":
        sugar_bag(ctx, 110, 1720, 0.75); sugar_bag(ctx, 250, 1760, 0.6)
        rect(ctx, 820, 1640, 220, 150, 8, INK, fill=hexc("#F3E6C8"), r=8)
        text(ctx, "SUGAR", 930, 1715, 52, (140, 131, 120), font=F_MARK)
        tooth_buddy(ctx, 1000, 1585, 0.6, scared=True)
    elif kind == "shop":
        for i, c in enumerate((RED, BLUE, GREEN, PINK)):
            rect(ctx, 60 + i * 120, 1660 - (i % 2) * 40, 110, 110, 7, INK, fill=c, alpha=0.9, r=10)
        rect(ctx, 760, 1640, 280, 160, 8, INK, fill=hexc("#F3E6C8"), r=8)
        text(ctx, "LOLLIPOPS", 900, 1720, 44, (140, 131, 120), font=F_MARK)
    elif kind == "fair":
        for i in range(7):
            mini(ctx, 70 + i * 160, 1930 + (i % 2) * 30, 0.42, i * 1.3, S.t, holdcone=(i % 3 == 0), cheer=(i % 2 == 0))
    elif kind == "hall":
        line(ctx, [(90, 1700), (130, 1560), (200, 1560), (240, 1700)], 8, INK, closed=True, fill=hexc("#E8A06A"), smooth=False)
        for a in (-0.6, -0.2, 0.2, 0.6):
            line(ctx, [(165, 1560), (165 + 120 * math.sin(a), 1560 - 140 * math.cos(a))], 9, GREEN)


def bg_office(ctx, cal=True):
    rect(ctx, -700, 1130, 2500, FLOOR - 1130, 0, fill=hexc("#E6F0FF"), alpha=0.7, r=1)
    line(ctx, [(-700, 1130), (1800, 1130)], 6, BGL)
    floor_lines(ctx)
    # window
    rect(ctx, 820, 420, 240, 300, 7, BGL, fill=hexc("#F2F8FF"), r=6)
    line(ctx, [(940, 420), (940, 720)], 6, BGL)
    line(ctx, [(820, 570), (1060, 570)], 6, BGL)
    # tooth poster
    rect(ctx, 60, 420, 200, 250, 7, BGL, fill=hexc("#FFFFFF"), r=6)
    tooth_buddy(ctx, 160, 520, 0.95, scared=False)
    text(ctx, "SMILE!", 160, 635, 40, (140, 131, 120), font=F_MARK)
    # ceiling lamp
    line(ctx, [(540, -300), (540, 250)], 5, BGL)
    line(ctx, [(470, 300), (540, 240), (610, 300)], 7, BGL, closed=True, fill=hexc("#FFF4C8"))
    if cal:
        rect(ctx, 455, 430, 170, 170, 7, BGL, fill=(1, 1, 1), r=6)
        rect(ctx, 455, 430, 170, 46, 0, fill=RED, alpha=0.85, r=4)
        text(ctx, "1897", 540, 545, 64, (22, 20, 18), font=F_CAP)


def machine(ctx, x, on=0.0, t=0.0, puff_t0=None):
    """Spinning sugar machine standing on the floor at x."""
    shake = on * 6
    jx, jy = shake * math.sin(t * 61), shake * math.cos(t * 53)
    ctx.save(); ctx.translate(jx, jy)
    line(ctx, [(x - 90, FLOOR), (x - 60, 1290), (x + 60, 1290), (x + 90, FLOOR)], 10, INK, closed=True,
         fill=hexc("#D9D2C5"), smooth=False)
    rect(ctx, x - 40, 1350, 80, 70, 7, INK, fill=hexc("#FFFFFF"), r=6)
    dot(ctx, x, 1385, 10, RED)
    # bowl
    line(ctx, ell_pts(x, 1240, 175, 52, 18, 0, math.pi) + [(x - 175, 1240)], 10, INK, closed=True, fill=hexc("#EDE7DA"))
    ell(ctx, x, 1240, 175, 48, 10, INK, fill=hexc("#FFFFFF"), n=24)
    # spinner
    rect(ctx, x - 32, 1196, 64, 46, 8, INK, fill=hexc("#C9C2B6"), r=8)
    ang = t * 40 * on
    for i in range(4):
        a = ang + i * math.pi / 2
        line(ctx, [(x, 1210), (x + 60 * math.cos(a), 1210 + 16 * math.sin(a))], 7)
    if on > 0.3:
        for i in range(5):
            a0 = ang * 0.5 + i * 1.25
            line(ctx, ell_pts(x, 1205, 120 + 12 * i, 30 + 4 * i, 8, a0, a0 + 1.0), 5, INK, alpha=0.55 * on)
    ctx.restore()
    if puff_t0 is not None and t > puff_t0:
        for j in range(12):
            tj = puff_t0 + j * 0.38
            u = t - tj
            if 0 < u < 2.6:
                cloud(ctx, x + math.sin(j * 2.1 + u * 1.5) * 60 + (j % 3 - 1) * 40, 1185 - u * 170,
                      26 + u * 30, alpha=1 - ss(1.9, 2.6, u), seed=j)


def lever(ctx, pull, t):
    rect(ctx, 110, 940, 90, 150, 8, INK, fill=hexc("#E3DCCD"), r=6)
    a = math.radians(lerp(-62, 38, pull))
    px, py = 155, 1015
    kx, ky = px + 150 * math.cos(a), py + 150 * math.sin(a)
    line(ctx, [(px, py), (kx, ky)], 12)
    circ(ctx, kx, ky, 22, 8, INK, fill=RED, n=14)
    line(ctx, [(155, 1090), (170, FLOOR - 4), (600, FLOOR - 4)], 6, BGL, alpha=0.8)
    return kx, ky


def bg_shop(ctx):
    rect(ctx, -700, 1130, 2500, FLOOR - 1130, 0, fill=hexc("#FFF6D6"), alpha=0.8, r=1)
    floor_lines(ctx)
    rect(ctx, 150, 330, 780, 130, 8, BGL, fill=(1, 1, 1), r=10)
    text(ctx, "CANDY SHOP", 540, 398, 92, (198, 150, 0))
    for i in range(10):
        x0 = -40 + i * 120
        line(ctx, [(x0, 500), (x0 + 120, 500), (x0 + 120, 610), (x0 + 60, 650), (x0, 610)], 6, BGL, closed=True,
             fill=YEL if i % 2 == 0 else (1, 1, 1), alpha=0.95, smooth=False)
    rect(ctx, 700, 1170, 420, 330, 8, BGL, fill=hexc("#F3E6C8"), r=6)
    # candy jar
    rect(ctx, 790, 960, 150, 210, 7, INK, fill=hexc("#F4FBFF"), alpha=0.95, r=24)
    rect(ctx, 805, 935, 120, 34, 7, INK, fill=YEL, r=6)
    cols = [RED, BLUE, GREEN, YEL, PINK]
    for i in range(14):
        cx = 815 + (i % 4) * 34 + (i // 4 % 2) * 14
        cy = 1145 - (i // 4) * 36
        circ(ctx, cx, cy, 15, 4, INK, fill=cols[i % 5], n=10)
    text(ctx, "REAL CANDY", 870, 1240, 40, (120, 100, 70), font=F_MARK)


def bg_fair(ctx):
    rect(ctx, -900, 1180, 2900, 2600, 0, fill=hexc("#EEF6E2"), alpha=0.8, r=1)
    line(ctx, [(-900, 1180), (2000, 1180)], 6, BGL)
    # pavilion
    line(ctx, [(-260, 1180), (-260, 760), (1340, 760), (1340, 1180)], 7, BGL, smooth=False)
    line(ctx, ell_pts(540, 760, 420, 330, 20, math.pi, 2 * math.pi), 7, BGL)
    for i in range(9):
        x0 = -200 + i * 190
        line(ctx, [(x0, 820), (x0, 1170)], 5, BGL, alpha=0.6)
    # bunting
    for row, yy in enumerate((260, 420)):
        pts = [(-700 + i * 120, yy + 40 * math.sin(i * 0.9)) for i in range(25)]
        line(ctx, pts, 4, BGL)
        for i, (px, py) in enumerate(pts[:-1]):
            col = [RED, BLUE, YEL, PINK][(i + row) % 4]
            line(ctx, [(px + 10, py), (px + 70, py + 6), (px + 40, py + 60)], 3, BGL, closed=True, fill=col, alpha=0.8, smooth=False)


def booth(ctx, x=540):
    for px in (x - 230, x + 230):
        line(ctx, [(px, 1210), (px, 760)], 10)
    line(ctx, [(x - 270, 790), (x + 270, 790), (x + 250, 720), (x - 250, 720)], 9, INK, closed=True, fill=PINK, smooth=False)
    for i in range(9):
        cx = x - 240 + i * 60
        line(ctx, ell_pts(cx, 790, 30, 26, 8, 0, math.pi), 7, INK, fill=PINK_L if i % 2 else PINK)
    rect(ctx, x - 250, 560, 500, 140, 9, INK, fill=(1, 1, 1), r=12)
    text(ctx, "FAIRY FLOSS", x, 612, 74, (226, 85, 154))
    text(ctx, "- 25¢ -", x, 668, 52, (255, 59, 48))


def booth_front(ctx, x=540):
    rect(ctx, x - 260, 1040, 520, 175, 9, INK, fill=(1, 1, 1), r=8)
    for i in range(8):
        x0 = x - 260 + i * 65
        if i % 2 == 0:
            rect(ctx, x0 + 4, 1046, 58, 164, 0, fill=PINK, alpha=0.85, r=2)
    rect(ctx, x - 270, 1020, 540, 34, 9, INK, fill=hexc("#F3E6C8"), r=6)


def bg_hall(ctx):
    rect(ctx, -700, 1130, 2500, FLOOR - 1130, 0, fill=hexc("#E6F0FF"), alpha=0.7, r=1)
    line(ctx, [(-700, 1130), (1800, 1130)], 6, BGL)
    floor_lines(ctx)
    rect(ctx, 690, 700, 270, 790, 10, INK, fill=hexc("#E9D2B4"), r=8)
    rect(ctx, 725, 760, 200, 300, 6, BGL, r=8)
    rect(ctx, 725, 1110, 200, 300, 6, BGL, r=8)
    dot(ctx, 930, 1110, 13, YEL)
    rect(ctx, 700, 560, 250, 120, 8, INK, fill=(1, 1, 1), r=10)
    text(ctx, "FILLINGS", 825, 600, 58, (22, 20, 18))
    text(ctx, "$$$", 825, 652, 54, (40, 160, 80))


# ------------------------------------------------------------------ camera + impacts
IMPACTS = [  # (time, shake px, zoom punch)
    (0.75, 30, 0.14), (3.85, 14, 0.06), (4.5, 8, 0.04), (8.1, 22, 0.08), (10.7, 10, 0.05),
    (12.5, 10, 0.06), (15.4, 12, 0.07), (17.5, 8, 0.05), (19.9, 10, 0.05), (21.6, 8, 0.05),
    (25.0, 8, 0.05), (25.45, 12, 0.06), (29.0, 26, 0.09), (29.45, 14, 0.07), (32.5, 8, 0.05),
    (33.9, 8, 0.05), (34.6, 18, 0.0), (37.0, 8, 0.05), (38.05, 6, 0.04),
]
CUTS = [3.0, 7.5, 12.5, 17.5, 25.0, 32.5, 37.0]


def shake_punch(t):
    sx = sy = p = 0.0
    for ti, amp, pu in IMPACTS:
        if t >= ti:
            d = math.exp(-9 * (t - ti))
            sx += amp * d * math.sin((t - ti) * 71 + ti)
            sy += amp * d * math.cos((t - ti) * 57 + ti * 2)
            p += pu * math.exp(-7 * (t - ti))
    return sx, sy, p


# ------------------------------------------------------------------ scenes
def mor_face(**k):
    return dict(k)


def s1_cam(t):
    z = kf([(0, 1.0), (0.7, 1.06), (1.05, 1.28), (3.0, 1.34)], t)
    fx, fy = kf([(0, (560, 800)), (1.05, (575, 790)), (3.0, (560, 780))], t)
    return z, fx, fy


def s1(ctx, t):
    bg_office(ctx, cal=False)
    machine(ctx, 800, 0, t)
    hit = 0.75
    slow = t if t < hit else hit + (t - hit) * 0.3
    # Morrison
    if t < hit:
        mx, my, ml = 430, 1230, 0
        bob = math.sin(t * 9) * 4
        fc = dict(eyes="dot" if t < 0.45 else "wide", brows="angry" if t < 0.45 else "raised",
                  mouth="tongue" if t < 0.45 else "o", look=(8, 0))
        stick(ctx, mx, my + bob, 1.0, ml, armL=("t", 395, 700, 1), armR=("t", 505, 700, -1), fc=fc, acc="mirror",
              hold=None)
        sugar_bag(ctx, 450, 640 + bob, 0.95)
    else:
        u = eout(hit, 3.0, t, 2)
        mx, my, ml = lerp(430, 405, u), lerp(1230, 1170, u), lerp(-4, -16, u)
        fc = dict(eyes="wide", brows="raised", mouth="o", look=(10, -4))
        stick(ctx, mx, my, 1.0, ml, tilt=-8, armL=("a", -150, -170), armR=("a", 160, 175),
              legL=("a", -30, 10), legR=("a", 40, 70), fc=fc, acc="mirror")
        sweat(ctx, mx - 70, my - 420, 1.0)
        sweat(ctx, mx + 80, my - 440, 0.8)
    # patient tackle
    if t < hit:
        u = eout(0, hit, t, 2)
        px, py = lerp(1300, 720, u), lerp(1100, 1170, u) - 120 * math.sin(math.pi * u)
        pl = -78
        speed_lines_h(ctx, px + 120, px + 520, py - 140, py + 140, 7, 0.7)
    else:
        u = eout(hit, 3.0, t, 2)
        px, py, pl = lerp(720, 690, u), lerp(1170, 1130, u), lerp(-78, -72, u)
    stick(ctx, px, py, 0.95, pl, tilt=-6, armL=("a", 175, 160), armR=("a", 185, 200),
          legL=("a", 30, -40), legR=("a", 60, -10),
          fc=dict(eyes="dot", brows="angry", mouth="shout", look=(0, -6)))
    # explosion
    if t >= hit:
        u = t - hit
        rnd = random.Random(7)
        for i in range(70):
            a = rnd.uniform(0, 2 * math.pi); sp = rnd.uniform(220, 900) * 0.35
            x = 470 + math.cos(a) * sp * u * 2.6
            y = 560 + math.sin(a) * sp * u * 2.2 - 40 * u
            r = rnd.uniform(8, 20)
            if i % 6 == 0 and y < 760:
                cloud(ctx, x, y, r * 2.2, 1 - ss(1.6, 2.25, u), seed=i)
            else:
                sparkle(ctx, x, y, r, [PINK, YEL, (1, 1, 1)][i % 3], 1 - ss(1.8, 2.25, u), u * 3 + i)
        if u < 0.25:
            circ(ctx, 460, 600, 80 + u * 900, 14, PINK, alpha=1 - u * 4)
    floor_props(ctx, "office")


def s1_screen(ctx, t):
    sfx(ctx, "BOOM!", 560, 470, 0.75, YEL, 150, -0.12, 1.2)
    sfx(ctx, "!!", 250, 760, 0.85, RED, 90, 0.15, 1.1)


def s2_cam(t):
    z = kf([(0, 1.0), (4.5, 1.12)], t)
    return z, kf([(0, 520), (4.5, 540)], t), 780


def s2(ctx, t):
    T = t + 3.0
    bg_office(ctx)
    pull = ss(3.55, 3.85, T)
    on = ss(3.85, 4.6, T)
    machine(ctx, 760, on, T, puff_t0=4.35)
    kx, ky = lever(ctx, pull, T)
    if T >= 3.85 and T < 4.35:
        for i in range(5):
            a = i * 1.26 + T * 9
            pts = [(155 + math.cos(a) * 60, 1000 + math.sin(a) * 60)]
            for j in range(4):
                pts.append((pts[-1][0] + 30 * math.cos(a) + 18 * nz(300 + i * 5 + j),
                            pts[-1][1] + 30 * math.sin(a) + 18 * nz(320 + i * 5 + j)))
            line(ctx, pts, 6, BLUE if i % 2 else YEL, smooth=False)
    reach = ss(3.0, 3.5, T)
    hand = (lerp(300, kx, reach), lerp(1060, ky, reach))
    after = T > 3.95
    bob = math.sin(T * 8) * 5 if after else 0
    fc = dict(eyes="dot", brows="angry", mouth="tongue", look=(-10, 0)) if not after else \
        dict(eyes="dot", brows="raised", mouth="grin", look=(12, -4))
    armR = ("a", 30, 10) if not after else ("a", 150 + 12 * math.sin(T * 10), 175)
    stick(ctx, 330, 1230 + bob, 1.0, -4 if not after else 3, armL=("t", hand[0], hand[1], -1), armR=armR,
          fc=fc, acc="mirror")
    if after:
        radial_lines(ctx, 760, 1210, 230, 330, 18, 6, INK, 0.35 * on)
    floor_props(ctx, "office")


def s2_screen(ctx, t):
    T = t + 3.0
    sfx(ctx, "BZZT!", 200, 470, 3.85, BLUE, 120, -0.15, 1.1)
    sfx(ctx, "WHIRRR!", 800, 760, 4.5, PINK, 115, 0.1, 1.6)


def s3_cam(t):
    z = kf([(0, 1.06), (5, 1.18)], t)
    return z, 570, kf([(0, 770), (0.8, 740), (3.2, 730), (5, 760)], t)


def s3(ctx, t):
    T = t + 7.5
    bg_office(ctx)
    machine(ctx, 880, 1, T, puff_t0=7.0)
    # Morrison neck stretch
    neck = 0.0
    if T >= 8.1:
        neck = spring(8.1, T, 165, 16, 6)
    if T >= 10.7:
        neck = 165 * math.exp(-6 * (T - 10.7)) * math.cos(18 * (T - 10.7))
    shrug = 26 * ss(11.0, 11.25, T) * (1 - ss(12.2, 12.5, T))
    mx = 400
    mfc = dict(eyes="half", brows=None, mouth="flat" if T < 11.0 else "smirk", look=(4, 0))
    sip = 1.0 - ss(10.9, 11.2, T)
    head_y = 1230 - TOR - NK - neck - R
    mug_t = (lerp(500, 520, 1 - sip), lerp(head_y + 40, 1060, 1 - sip))
    armL = ("a", -30, -8) if T < 11.0 else ("a", -70 - shrug, -110 - shrug * 2)
    mo = stick(ctx, mx, 1230, 1.0, 0, neck=neck, shrug=shrug, armL=armL, armR=("t", mug_t[0], mug_t[1], 1),
               fc=mfc, acc="mirror", hold=[("R", "mug")])
    # nurse
    enter = eout(7.5, 7.95, T, 3)
    nx = lerp(1180, 640, enter) + (5 * math.sin(T * 70) if 8.1 < T < 10.7 else 0)
    if T > 10.7:
        nx += 50 * eout(10.7, 11.2, T)
    collar = mo["neck"]
    grab = T < 10.7
    nfc = dict(eyes="dot", brows="angry", mouth="shout", look=(-8, 0)) if T < 10.7 else \
        dict(eyes="wide", brows="worried", mouth="o", look=(-8, 0))
    lift = 18 * ss(8.0, 8.15, T) if grab else 0
    narmL = ("t", collar[0] + 30, collar[1] - lift + 10, 1) if grab else ("a", -40, -60)
    stick(ctx, nx, 1230, 0.97, -6 if grab else 4, tilt=-6, armL=narmL, armR=("a", 40 + 30 * math.sin(T * 12), 70),
          fc=nfc, acc="nurse")
    if 8.1 < T < 10.7:
        for i in range(3):
            ph = (T * 2.2 + i * 0.33) % 1
            sweat(ctx, nx + 90 + ph * 80, 830 - ph * 40 + i * 30, 0.8, 1 - ph)
        speed_lines_h(ctx, mx - 90, mx + 90, head_y - 260, head_y - 120, 0)
        for i in range(5):  # vertical stretch lines next to the neck
            yy = head_y + 120 + i * 30
            line(ctx, [(mx - 40, yy), (mx - 70, yy)], 5, INK, alpha=0.5)
            line(ctx, [(mx + 40, yy), (mx + 70, yy)], 5, INK, alpha=0.5)
    floor_props(ctx, "office")


def s3_screen(ctx, t):
    sfx(ctx, "YANK!", 760, 560, 8.1, RED, 125, 0.12, 1.2)
    sfx(ctx, "SLURP", 300, 600, 9.3, BLUE, 80, -0.12, 0.9)
    sfx(ctx, "BOING!", 330, 520, 10.7, YEL, 110, -0.1, 0.9)


def s4_cam(t):
    z = kf([(0, 1.06), (2.9, 1.16), (3.0, 1.22), (5, 1.26)], t)
    fx = kf([(0, 260), (0.35, 560), (5, 570)], t)
    return z, fx, 780


def s4(ctx, t):
    T = t + 12.5
    bg_shop(ctx)
    laugh = T < 15.4
    bob = abs(math.sin(T * 13)) * 18 if laugh else 0
    fc = dict(eyes="happy", brows=None, mouth="laugh", look=(0, 0)) if laugh else \
        dict(eyes="wide", brows="raised", mouth="o", look=(-14, -6))
    tilt = -12 if laugh else 4
    armL = ("a", -100, -88) if laugh else ("a", -60, -30)
    armR = ("t", 585, 1110, -1) if laugh else ("a", 150, 200)
    stick(ctx, 540, 1230 - bob, 1.0, 3 * math.sin(T * 13) if laugh else 0, tilt=tilt, armL=armL, armR=armR,
          shrug=bob * 0.6, fc=fc, acc="tophat")
    if laugh:
        for i in range(2):
            ph = (T * 2.5 + i * 0.5) % 1
            sweat(ctx, 450 - ph * 90, 860 - ph * 30, 0.7, 1 - ph)
    if T > 15.0:
        cx = lerp(-150, 230, eout(15.0, 16.2, T, 2))
        cloud(ctx, cx, 760 + 15 * math.sin(T * 3), 70, seed=9)
    if T > 15.6:
        for i, (ox, sz, t0) in enumerate(((0, 110, 15.6), (95, 80, 15.85))):
            if T > t0:
                text(ctx, "?", 520 + ox, 560 + 10 * math.sin(T * 5 + i), sz, (22, 20, 18), 8, (255, 255, 255),
                     sc=eback(t0, t0 + 0.2, T))
    if T > 16.3:
        sweat(ctx, 630, 760, 1.0)
    floor_props(ctx, "shop")


def s4_screen(ctx, t):
    for i, t0 in enumerate((12.85, 13.45, 14.05, 14.65)):
        x = [250, 830, 300, 800][i]
        y = [560, 520, 420, 380][i]
        sfx(ctx, "HA!", x, y, t0, YEL, 105, (-0.2 if i % 2 else 0.2), 0.9)
    sfx(ctx, "??", 820, 620, 15.45, PINK, 110, 0.1, 1.2)


SPIRAL_N = 120


def spiral_pts():
    pts = []
    for i in range(SPIRAL_N):
        u = (i + 1) / SPIRAL_N
        th = math.pi / 2 - 0.25 + u * 4.3 * math.pi
        r = 300 + u * 640
        pts.append((540 + r * 0.86 * math.cos(th), 1260 + r * 1.3 * math.sin(th), i))
    return pts


SPIRAL = spiral_pts()


def s5_cam(t):
    T = t + 17.5
    z = kf([(17.5, 1.7), (19.0, 1.62), (19.6, 1.1), (21.6, 1.06), (24.7, 0.5), (25, 0.5)], T)
    fx = 540
    fy = kf([(17.5, 690), (19.0, 700), (19.6, 990), (21.6, 1000), (24.7, 1280)], T)
    return z, fx, fy


def s5(ctx, t):
    T = t + 17.5
    bg_fair(ctx)
    n = 3 if T < 21.6 else int(lerp(3, SPIRAL_N, eout(21.6, 24.6, T, 2)))
    people = []
    for x, y, i in SPIRAL:
        if i < n:
            t_app = 21.6 + 3.0 * (1 - (1 - i / SPIRAL_N) ** 0.5) if i >= 3 else 17.0
            people.append((y, x, i, t_app))
    behind = [p for p in people if p[0] < 1215]
    front = [p for p in people if p[0] >= 1215]

    def draw_people(lst):
        for y, x, i, t_app in sorted(lst):
            drop = 140 * (1 - eback(t_app, t_app + 0.3, T)) if T < t_app + 0.3 else 0
            s = 0.3 * (0.82 + 0.28 * (y - 300) / 1900)
            mini(ctx, x, y - drop, s, i * 1.7, T, holdcone=(i % 4 == 1), cheer=(i % 6 == 0 and T > 22))

    draw_people(behind)
    booth(ctx)
    bob = math.sin(T * 7) * 6
    ctx.save(); ctx.rectangle(-2000, -2000, 5000, 3240); ctx.clip()
    stick(ctx, 540, 1235 + bob, 0.9, 0, armL=("a", -150 + 10 * math.sin(T * 8), -170), armR=("t", 680, 1000, -1),
          fc=dict(eyes="dot", brows="raised", mouth="grin", look=(8, 0)), acc="mirror", hold=[("R", "cone", 1.0)])
    ctx.restore()
    booth_front(ctx)
    draw_people(front)


def s5_screen(ctx, t):
    T = t + 17.5
    # banner
    a = ss(17.5, 17.8, T)
    ctx.save(); bs = max(0.03, eback(17.5, 17.8, T)); ctx.translate(540, 210); ctx.scale(bs, bs)
    line(ctx, [(-430, -70), (430, -70), (470, 0), (430, 70), (-430, 70), (-470, 0)], 9, INK, closed=True, fill=(1, 1, 1),
         alpha=a, smooth=False)
    ctx.restore()
    text(ctx, "1904 WORLD'S FAIR", 540, 212, 84, (43, 142, 255), sc=eback(17.5, 17.8, T), alpha=a)
    # rival foreground
    if T > 19.35:
        up = eback(19.35, 19.75, T)
        hy = 1745 + (1 - up) * 400
        shocked = T > 21.9
        fc = dict(eyes="half", brows="smug", mouth="smirk", look=(10, 0)) if not shocked else \
            dict(eyes="wide", brows="worried", mouth="o", look=(12, -8))
        stick(ctx, 190, hy, 0.58, -4 if not shocked else -10, armL=("a", -30, -10),
              armR=("a", 90, 0) if not shocked else ("a", 150, 200),
              fc=fc, acc="tophat")
        if not shocked:
            tx, ty = 190 + 0.58 * (UA + 4), hy - 0.58 * (TOR - 22 - FA)
            circ(ctx, tx, ty, 12, 7, INK, fill=HEADFILL, n=10)
            line(ctx, [(tx, ty + 8), (tx, ty + 34)], 8)
        if not shocked:
            ro_h = (190 + 0.58 * (UA + 4), hy - 0.58 * (TOR - 22) + 0.58 * FA)
        
        if shocked:
            sweat(ctx, 270, hy - 260, 0.8)
            sweat(ctx, 110, hy - 280, 0.7)
    sfx(ctx, "FLOP!", 360, 1250, 19.9, RED, 100, -0.15, 1.3)
    sfx(ctx, "WHOA!", 820, 520, 22.2, YEL, 105, 0.12, 1.2)


def s6_cam(t):
    return kf([(0, 1.0), (7.5, 1.08)], t), 540, 800


def counter_val(T):
    return int(round(68655 * eout(25.3, 29.4, T, 3)))


def s6(ctx, t):
    T = t + 25.0
    bg_fair(ctx)
    # sign board
    flip = 1.0
    if 30.15 < T < 30.45:
        flip = abs(math.cos((T - 30.15) / 0.3 * math.pi))
    diagram = T >= 30.3
    ctx.save(); ctx.translate(540, 420); ctx.scale(1, max(0.02, flip)); ctx.translate(-540, -420)
    rect(ctx, 150, 250, 780, 340, 10, INK, fill=(1, 1, 1), r=16)
    if not diagram:
        text(ctx, "BOXES SOLD", 540, 310, 60, (140, 131, 120), font=F_MARK)
        s = f"{counter_val(T):,}"
        s = s.rjust(6)
        pop = 1 + 0.25 * math.exp(-8 * (T - 29.4)) if T > 29.4 else 1
        for i, ch in enumerate(s):
            x = 540 + (i - 2.5) * 118
            if ch != ",":
                rect(ctx, x - 50, 360, 100, 140, 7, INK, fill=hexc("#FFF0F6"), r=10)
            if ch.strip():
                text(ctx, ch, x, 432, 112, (226, 85, 154), 6, (255, 255, 255), sc=pop)
    else:
        circ(ctx, 340, 430, 70, 9, INK, fill=hexc("#E3DCCD"))
        for i in range(8):
            a = i * math.pi / 4 + T * 4
            dot(ctx, 340 + 52 * math.cos(a), 430 + 52 * math.sin(a), 8)
            pts = [(340 + (75 + j * 30) * math.cos(a + j * 0.15), 430 + (75 + j * 30) * math.sin(a + j * 0.15)) for j in range(5)]
            line(ctx, pts, 5, PINK_D)
        text(ctx, "HOT SUGAR", 340, 300, 44, (255, 59, 48))
        text(ctx, "TINY HOLES", 340, 560, 44, (43, 142, 255))
        line(ctx, [(500, 430), (610, 430)], 10)
        line(ctx, [(585, 405), (612, 430), (585, 455)], 10, smooth=False)
        cloud(ctx, 760, 430, 75, seed=21)
        text(ctx, "FLOSS!", 760, 545, 50, (226, 85, 154))
    ctx.restore()
    # Morrison celebrating
    jump = abs(math.sin(T * 8)) * 34
    mo = stick(ctx, 300, 1230 - jump, 1.0, 0, armL=("a", -150 - 8 * math.sin(T * 16), -170),
               armR=("a", 155 + 8 * math.sin(T * 16), 172),
               fc=dict(eyes="happy", brows="raised", mouth="laugh"), acc="mirror", hold=[("R", "cone", 1.1)])
    # rival + jaw drop
    rx = 790
    drop0 = 28.4
    shocked = T > 26.0
    fc = dict(eyes="wide", brows="worried", mouth="o" if T < drop0 else "upper", look=(-12, -6)) if shocked else \
        dict(eyes="half", brows="smug", mouth="smirk")
    ro = stick(ctx, rx, 1230, 1.0, 0, armL=("a", -40, -20), armR=("a", 30, 10), fc=fc, acc="tophat")
    if shocked:
        sweat(ctx, rx + 90, 820, 0.9)
    if T >= drop0:
        hx, hy = ro["head"]
        my0 = hy + 46
        u = T - drop0
        fall_t = 0.6
        if u < fall_t:
            jy = my0 + (FLOOR - 20 - my0) * (u / fall_t) ** 2
        else:
            v = u - fall_t
            jy = FLOOR - 20 - abs(math.sin(v * 9)) * 70 * math.exp(-4 * v)
        line(ctx, [(hx - 26, my0), (hx - 30, jy - 8)], 5)
        line(ctx, [(hx + 26, my0), (hx + 30, jy - 8)], 5)
        line(ctx, [(hx - 36, jy - 10)] + ell_pts(hx, jy - 10, 36, 26, 10, 0, math.pi) + [(hx + 36, jy - 10)], 7,
             INK, closed=True, fill=INK)
        line(ctx, [(hx - 26, jy - 4), (hx + 26, jy - 4)], 6, (1, 1, 1))
        ell(ctx, hx, jy + 6, 13, 7, 0, fill=hexc("#FF6F91"), n=10)
    # flying bills
    for i in range(28):
        t0 = 25.4 + i * 0.13
        u = T - t0
        if 0 < u < 3.2:
            side = -1 if i % 2 else 1
            x = 540 + side * (60 + 260 * u) + 40 * math.sin(u * 5 + i)
            y = 900 - 700 * u + 520 * u * u
            bill(ctx, x, y, math.sin(u * 6 + i) * 0.8, 1.0)
    floor_props(ctx, "fair")


def s6_screen(ctx, t):
    sfx(ctx, "CHA-CHING!", 560, 1180, 25.45, GREEN, 74, 0.1, 1.3)
    sfx(ctx, "CLONK!", 870, 1290, 29.0, YEL, 92, -0.1, 1.0)
    sfx(ctx, "68,655!", 540, 660, 29.45, PINK, 110, -0.06, 1.4)


def s7_cam(t):
    T = t + 32.5
    z = kf([(32.5, 1.04), (34.6, 1.08), (34.95, 1.72), (37.0, 1.85)], T)
    fx = kf([(32.5, 560), (34.6, 560), (34.95, 425)], T)
    fy = kf([(32.5, 790), (34.6, 790), (34.95, 870)], T)
    return z, fx, fy


def s7(ctx, t):
    T = min(t + 32.5, 34.6)      # freeze frame from 34.6
    bg_hall(ctx)
    tooth_buddy(ctx, 1000, 1610, 1.1 + 0.05 * math.sin(T * 20))
    floor_props(ctx, "hall")
    slide = ss(33.1, 33.8, T)
    gy = lerp(-150, 0, slide)
    hx = 420 + 1.05 * 60
    head_y = 1230 - 1.05 * (TOR + NK + R)
    armR = ("t", hx + 10, head_y + gy * 1.05 - 10, -1) if T < 34.0 else ("t", 520, 1110, 1)
    stick(ctx, 420, 1230, 1.05, 0, armL=("t", 330, 1120, -1), armR=armR,
          fc=dict(eyes="dot", brows="smug", mouth="smirk" if T > 33.6 else "flat", glasses=gy), acc="mirror")
    if T > 33.9:
        sparkle(ctx, 470, head_y - 10, 30 * (1 - ss(33.9, 34.5, T)) + 6, (1, 1, 1), 1.0, T * 3)
        sparkle(ctx, 470, head_y - 10, 18, YEL, 0.9, T * 3)


def s7_screen(ctx, t):
    T = t + 32.5
    sfx(ctx, "SHING!", 820, 640, 33.9, BLUE, 100, 0.12, 0.9)
    if T >= 34.6:
        a = ss(34.6, 34.8, T)
        g = cairo.RadialGradient(540, 880, 300, 540, 880, 1100)
        g.add_color_stop_rgba(0, 0, 0, 0, 0)
        g.add_color_stop_rgba(1, 0.08, 0.02, 0.06, 0.6 * a)
        ctx.set_source(g); ctx.paint()
        radial_lines(ctx, 540, 900, 520, 1300, 34, 9, INK, 0.55 * a)
        if T < 34.7:
            ctx.set_source_rgba(1, 1, 1, 0.8 * (1 - (T - 34.6) / 0.1)); ctx.paint()
        sfx(ctx, "DIABOLICAL", 540, 420, 35.6, RED, 96, -0.08, 1.6)


def s8_cam(t):
    return kf([(0, 1.0), (3, 1.07)], t), 540, 790


def s8(ctx, t):
    T = t + 37.0
    # sunburst behind
    ctx.save()
    for i in range(16):
        a0 = i * math.pi / 8 + T * 0.3
        ctx.move_to(540, 860)
        ctx.arc(540, 860, 1800, a0, a0 + math.pi / 16)
        ctx.close_path()
        setc(ctx, PINK_L if i % 2 else hexc("#CFE5FF"), 0.45)
        ctx.fill()
    ctx.restore()
    floor_lines(ctx)
    bob = abs(math.sin(T * 6)) * 10
    wink = T > 38.0
    hip = 1250 - bob
    fc = dict(eyes="wink" if wink else "dot", brows="smug", mouth="grin", look=(0, 0), blush=wink)
    o = stick(ctx, 540, hip, 1.09, 0, armL=("t", 460, hip - 30, -1), armR=("t", 585, hip - 175, -1), fc=fc, acc="mirror")
    # pointing hand toward the viewer (foreshortened)
    hx, hy = o["hands"]["R"]
    pz = 1 + 0.08 * math.sin(T * 6)
    circ(ctx, hx + 10, hy - 6, 58 * pz, 12, INK, fill=HEADFILL, n=18)
    circ(ctx, hx + 14, hy - 16, 26 * pz, 10, INK, fill=HEADFILL, n=12)
    for i in range(8):
        a = i * math.pi / 4 + 0.2
        r0 = 82 + 8 * math.sin(T * 10)
        line(ctx, [(hx + 10 + r0 * math.cos(a), hy - 6 + r0 * math.sin(a)), (hx + 10 + (r0 + 28) * math.cos(a), hy - 6 + (r0 + 28) * math.sin(a))], 6, INK, alpha=0.6)
    if T > 38.05:
        sparkle(ctx, 610, hip - 1.08 * 340, 26 * (1 - ss(38.05, 38.6, T)) + 4, YEL, 1.0, T * 4)


def s8_screen(ctx, t):
    T = t + 37.0
    sfx(ctx, "SEND IT!", 540, 470, 38.6, BLUE, 110, -0.08, 1.4)


SCENES = [
    (0.0, 3.0, s1_cam, s1, s1_screen),
    (3.0, 7.5, s2_cam, s2, s2_screen),
    (7.5, 12.5, s3_cam, s3, s3_screen),
    (12.5, 17.5, s4_cam, s4, s4_screen),
    (17.5, 25.0, s5_cam, s5, s5_screen),
    (25.0, 32.5, s6_cam, s6, s6_screen),
    (32.5, 37.0, s7_cam, s7, s7_screen),
    (37.0, 40.0, s8_cam, s8, s8_screen),
]

# ------------------------------------------------------------------ captions
BEATS = [
    (0.10, 2.95, "PUT THE SUGAR DOWN, DOC!"),
    (3.05, 7.40, "1897. A dentist built a screaming machine that spun sugar into clouds."),
    (7.55, 12.40, "His nurse grabs his collar: \"We pull rotten teeth all day!\" He shrugs: \"Trust the spin.\""),
    (12.55, 17.40, "The candy guy next door laughs. \"Who pays for air?\""),
    (17.55, 24.90, "1904 World's Fair. 25¢ a box. Everyone says it'll flop. Then the line wraps the whole building."),
    (25.05, 32.40, "68,655 boxes sold! Melting sugar through tiny holes made a fortune."),
    (32.55, 36.90, "Invent the rot. Sell the cure. Honestly, diabolical."),
    (37.05, 39.85, "Send this to your dentist and see if they deny it."),
]
KEYC = {
    "sugar": (255, 126, 182), "doc": (43, 142, 255), "1897": (43, 142, 255), "dentist": (43, 142, 255),
    "screaming": (255, 59, 48), "clouds": (255, 126, 182), "nurse": (255, 59, 48), "collar": (255, 59, 48),
    "rotten": (255, 59, 48), "trust": (43, 142, 255), "spin": (43, 142, 255), "laughs": (255, 59, 48),
    "air": (255, 126, 182), "1904": (43, 142, 255), "25¢": (255, 59, 48), "flop": (255, 59, 48),
    "line": (255, 126, 182), "building": (255, 126, 182), "68,655": (255, 126, 182), "fortune": (43, 142, 255),
    "rot": (255, 59, 48), "cure": (43, 142, 255), "diabolical": (255, 59, 48), "deny": (255, 59, 48),
    "holes": (255, 126, 182), "candy": (255, 126, 182),
}


def build_words():
    words = []
    for a, b, s in BEATS:
        toks = s.split()
        wts = [len(w.strip('".,!?:')) + 2.5 + (3 if w[-1] in ".!?:" else 0) for w in toks]
        tot = sum(wts)
        t = a
        chunk, chunks = [], []
        for w, wt in zip(toks, wts):
            d = (b - a) * wt / tot
            chunk.append((w, t, t + d))
            t += d
            plain = " ".join(c[0] for c in chunk)
            if w[-1] in ".!?:," or len(chunk) >= 3 or len(plain) >= 15:
                chunks.append(chunk); chunk = []
        if chunk:
            chunks.append(chunk)
        for i, ch in enumerate(chunks):
            end = chunks[i + 1][0][1] if i + 1 < len(chunks) else b
            words.append((ch[0][1], end, ch))
    return words


WORDS = build_words()


def captions(ctx, t):
    for t0, t1, ch in WORDS:
        if t0 <= t < t1:
            break
    else:
        return
    size = 92
    sprs = []
    for w, a, b in ch:
        k = w.strip('".,!?:').lower()
        col = KEYC.get(k, (22, 20, 18))
        sprs.append((w.upper(), a, col))
    gap = 26
    widths = [tsprite(w, size, c, 9)[2] for w, a, c in sprs]
    total = sum(widths) + gap * (len(widths) - 1)
    sc = min(1.0, 980 / total)
    # soft box
    vis = [i for i, (w, a, c) in enumerate(sprs) if t >= a]
    if not vis:
        return
    bw = total * sc + 60
    a_in = ss(t0, t0 + 0.08, t)
    rect(ctx, 540 - bw / 2, CAP_Y - 72, bw, 140, 0, fill=(1, 1, 1), alpha=0.72 * a_in, r=28)
    x = 540 - total * sc / 2
    for i, ((w, a, c), wd) in enumerate(zip(sprs, widths)):
        cx = x + wd * sc / 2
        if t >= a:
            pop = 1 + 0.32 * (1 - eout(a, a + 0.14, t, 2))
            cur = (i == vis[-1])
            yy = CAP_Y - (8 if cur else 0) * (1 - ss(a, a + 0.2, t))
            blit(ctx, tsprite(w, size, c, 9), cx, yy, sc * pop, 0, 1)
        x += (wd + gap) * sc


# ------------------------------------------------------------------ paper
def make_paper():
    rng = np.random.default_rng(3)
    base = np.array([240, 247, 250], np.float32)  # BGR of #FAF7F0
    n = rng.normal(0, 3.2, (H // 2, W // 2)).astype(np.float32)
    n = np.kron(n, np.ones((2, 2), np.float32))
    yy, xx = np.mgrid[0:H, 0:W]
    vig = 1 - 0.07 * (((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
    img = np.clip(base[None, None, :] * vig[..., None] + n[..., None], 0, 255).astype(np.uint8)
    bgra = np.dstack([img, np.full((H, W), 255, np.uint8)])
    data = bytearray(bgra.tobytes())
    return cairo.ImageSurface.create_for_data(data, cairo.FORMAT_ARGB32, W, H, W * 4), data


PAPER_SURF, _PAPER_DATA = make_paper()


# ------------------------------------------------------------------ frame
def render_frame(f):
    S.f = f
    S.t = t = f / FPS
    S.boil = f // 2
    S.kc = 0
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    ctx = cairo.Context(surf)
    ctx.set_source_surface(PAPER_SURF, 0, 0)
    ctx.paint()
    for a, b, camf, world, screen in SCENES:
        if a <= t < b or (b == DUR and t >= a):
            break
    tl = t - a
    z, fx, fy = camf(tl)
    sx, sy, p = shake_punch(t)
    z *= 1 + p
    ctx.save()
    ctx.translate(W / 2 + sx, H * 0.45 + sy)
    ctx.scale(z, z)
    ctx.translate(-fx, -fy)
    S.bounds = []
    world(ctx, tl)
    bnds = S.bounds
    ctx.restore()
    ctx.save(); ctx.translate(sx * 0.5, sy * 0.5)
    screen(ctx, tl)
    ctx.restore()
    # whoosh lines on cuts
    for c in CUTS:
        u = t - c
        if 0 <= u < 0.2:
            for i in range(14):
                yy = 120 + i * 130 + 20 * nz(400 + i)
                x0 = -200 + 1500 * (u / 0.2) - 300 * abs(nz(420 + i))
                line(ctx, [(x0, yy), (x0 + 380, yy)], 8, INK, alpha=0.5 * (1 - u / 0.2))
    captions(ctx, t)
    bad = [(x, y) for x, y in bnds if x < 12 or x > W - 12 or y < 12 or y > H - 4]
    return surf, bad


def surf_bytes(surf):
    surf.flush()
    return bytes(surf.get_data())


def main():
    args = sys.argv[1:]
    os.makedirs(os.path.join(ROOT, "outputs"), exist_ok=True)
    if args and args[0] == "--preview":
        os.makedirs(os.path.join(ROOT, "previews"), exist_ok=True)
        for ts in args[1].split(","):
            f = int(round(float(ts) * FPS))
            surf, bad = render_frame(f)
            p = os.path.join(ROOT, "previews", f"cc_{float(ts):06.2f}.png")
            surf.write_to_png(p)
            print(p, "OUT OF FRAME" if bad else "")
        return
    out = os.path.join(ROOT, "outputs", "cotton_candy_viral.mp4")
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}", "-r", str(FPS),
           "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
           "-movflags", "+faststart", out]
    pr = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    issues = []
    for f in range(NFR):
        surf, bad = render_frame(f)
        if bad:
            issues.append(f)
        pr.stdin.write(surf_bytes(surf))
        if f % 150 == 0:
            print(f"frame {f}/{NFR}", flush=True)
    pr.stdin.close()
    pr.wait()
    print("wrote", out)
    if issues:
        print(f"margin check: {len(issues)} frames touch the edge, e.g. t=" +
              ", ".join(f"{i / FPS:.2f}" for i in issues[:12]))
    else:
        print("margin check: all characters inside the frame")
    write_narration()
    if "--sfx" in args:
        add_sfx(out)


def write_narration():
    notes = [
        "[UP, shock] +3.5 st, fast, shouted",
        "[BASE -> UP on 'screaming'] quick, excited",
        "[QUOTE] nurse: angry +3 st | 'Trust the spin': calm -2 st, slow",
        "[QUOTE, smug] rival +2.5 st with a drawl; laugh on 'laughs'",
        "[BASE, building] faster each sentence; punch 'flop', lift on 'wraps'",
        "[UP, reveal] +4 st flick on '68,655!'",
        "[deadpan] -3 st; 0.2 s pause before 'Honestly, diabolical.'",
        "[sly, playful] smile in the voice; hold 0.8 s after 'deny it.'",
    ]
    names = ["HOOK", "SETUP", "CONFLICT", "RIVAL", "ESCALATION", "PAYOFF", "TWIST", "CTA"]
    lines = ["COTTON CANDY: timestamped narration (matches cotton_candy_viral.mp4, 40.0 s)",
             "Read each line inside its window. Captions in the video follow these exact words.", ""]
    total = 0
    for (a, b, s), n, nt in zip(BEATS, names, notes):
        wc = len(s.split())
        total += wc
        lines.append(f"[{a:05.2f} - {b:05.2f}]  {n}  ({wc} words, {wc / (b - a) * 60:.0f} wpm)")
        lines.append(f"    {s}")
        lines.append(f"    delivery: {nt}")
        lines.append("")
    lines.append(f"Total: {total} words in 40 s.")
    lines.append("")
    lines.append("Visual cue sheet for Foley (seconds):")
    cues = [(0.75, "BOOM! sugar bag explodes"), (3.85, "BZZT! lever pulled"), (4.50, "WHIRRR! machine spins up"),
            (8.10, "YANK! nurse grabs collar, neck stretches"), (9.30, "SLURP coffee"), (10.70, "BOING! neck snaps back"),
            (12.85, "HA! HA! rival laughing (to 15.3)"), (15.45, "?? rival freezes, cloud drifts in"),
            (17.50, "1904 WORLD'S FAIR banner pop"), (19.90, "FLOP! rival thumbs down"),
            (21.60, "crowd line grows (to 24.6)"), (25.45, "CHA-CHING! counter starts"),
            (29.00, "CLONK! jaw hits the floor"), (29.45, "68,655! counter lands"),
            (30.30, "board flips to mechanism diagram"), (33.90, "SHING! sunglasses on"),
            (34.60, "freeze-zoom hit"), (35.60, "DIABOLICAL stamp"), (38.05, "wink sparkle"), (38.60, "SEND IT! pop")]
    for c, d in cues:
        lines.append(f"    {c:05.2f}  {d}")
    p = os.path.join(ROOT, "outputs", "cotton_candy_viral_narration.txt")
    open(p, "w").write("\n".join(lines) + "\n")
    print("wrote", p)


def add_sfx(video):
    sfxdir = os.path.join(ROOT, "assets", "sfx")
    cues = [(0.0, "drop_whoosh", 0.5), (0.75, "boom", 0.6), (3.0, "cut_whoosh", 0.4), (3.85, "crt_on", 0.5),
            (4.5, "fan_whir", 0.35), (7.5, "cut_whoosh", 0.4), (8.1, "rope_snap", 0.5), (9.3, "slurp", 0.5),
            (10.7, "boing", 0.5), (12.5, "zip", 0.4), (13.0, "honk", 0.25), (15.45, "slide_up", 0.4),
            (17.5, "time_whoosh", 0.4), (19.9, "wah", 0.45), (21.6, "crowd_murmur", 0.35), (25.45, "kaching", 0.55),
            (26.0, "coins", 0.4), (28.4, "slide_down", 0.45), (29.0, "bonk", 0.6), (29.45, "kaching", 0.55),
            (30.2, "paper", 0.4), (32.5, "cut_whoosh", 0.4), (33.9, "shing", 0.55), (34.6, "thwump", 0.6),
            (35.6, "stamp", 0.5), (37.0, "pop", 0.4), (38.05, "sparkle", 0.45), (38.6, "tada", 0.5)]
    ins, fl = [], []
    for i, (t, n, v) in enumerate(cues):
        p = os.path.join(sfxdir, n + ".wav")
        if not os.path.exists(p):
            continue
        ins += ["-i", p]
        fl.append(f"[{len(ins) // 2}:a]adelay={int(t * 1000)}|{int(t * 1000)},volume={v}[a{i}]")
    labels = "".join(f"[a{i}]" for i in range(len(cues)) if f"[a{i}]" in ";".join(fl))
    n_in = labels.count("[")
    fc = ";".join(fl) + f";{labels}amix=inputs={n_in}:normalize=0,atrim=0:{DUR},volume=1.6,alimiter=limit=0.7[out]"
    out = video.replace(".mp4", "_sfx.mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", video] + ins +
                   ["-filter_complex", fc, "-map", "0:v", "-map", "[out]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                    "-shortest", out], check=True)
    print("wrote", out)


if __name__ == "__main__":
    main()
