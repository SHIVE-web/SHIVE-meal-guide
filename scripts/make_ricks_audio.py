#!/usr/bin/env python3
"""Synthesise the extra sounds for the Ricks-style Cotton Candy Short (no downloads, numpy only).

  python3 scripts/make_ricks_audio.py sfx      -> assets/sfx/{spin_up,fabric_grab,metal_hum,smug_chuckle,q_pop,
                                                   counter_ticks,turbine,riser,irony_sting,slide_snap,sub_drop}.wav
  python3 scripts/make_ricks_audio.py music    -> assets/music/tension_pulse.wav, shaped to build/timeline.json:
      a low synth drone + soft 100 bpm pulse that ducks under every spoken word, swells in the gaps,
      rises into the 68,655 reveal and the twist, and cuts dead for the final freeze + sub drop.
"""
import json, os, sys, wave
import numpy as np

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(7)


def write(path, x, peak=0.89):
    x = np.asarray(x, dtype=np.float64)
    m = np.max(np.abs(x)) or 1.0
    x = x / m * peak
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with wave.open(path, "wb") as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    print("wrote", os.path.relpath(path, ROOT), f"{len(x) / SR:.2f}s")


def t_(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.005, r=0.1):
    e = np.ones(n); na, nr = int(a * SR), int(r * SR)
    if na: e[:na] = np.linspace(0, 1, na)
    if nr: e[-nr:] *= np.linspace(1, 0, nr) ** 2
    return e
def lp(x, a):  # one-pole low-pass, a in (0,1): smaller = darker
    y = np.empty_like(x); acc = 0.0; a = np.broadcast_to(np.asarray(a, dtype=np.float64), x.shape)
    for i, v in enumerate(x): acc += a[i] * (v - acc); y[i] = acc
    return y
def sweep(f0, f1, d, shape=1.0):
    t = t_(d); u = (t / d) ** shape; f = f0 * (f1 / f0) ** u
    return np.sin(2 * np.pi * np.cumsum(f) / SR)
def noise(d): return rng.standard_normal(int(d * SR))


def sfx():
    S = os.path.join(ROOT, "assets/sfx")
    # machine spin-up: a whirr that climbs from 40 to 420 Hz with a glassy shimmer on top
    d = 2.4; t = t_(d)
    w = sweep(40, 420, d, 0.6) * 0.6 + sweep(80, 840, d, 0.6) * 0.25 + 0.12 * sweep(1800, 3600, d) * (t / d)
    w *= (0.6 + 0.4 * np.sin(2 * np.pi * 18 * t)) * env(len(t), 0.05, 0.4)
    write(f"{S}/spin_up.wav", w)
    # fabric grab: a short filtered noise rip with a thump
    d = 0.32; t = t_(d); n = lp(noise(d), 0.35) * np.exp(-t * 14) + 0.5 * np.sin(2 * np.pi * 90 * t) * np.exp(-t * 30)
    write(f"{S}/fabric_grab.wav", n * env(len(t), 0.002, 0.08))
    # metallic hum: 120 Hz mains hum + inharmonic metal partials, slow beating, 7 s
    d = 7.0; t = t_(d)
    h = sum(a * np.sin(2 * np.pi * f * t) for f, a in [(120, 1), (240, 0.5), (361, 0.25), (587, 0.15), (1210, 0.06)])
    h *= (0.8 + 0.2 * np.sin(2 * np.pi * 0.7 * t)) * env(len(t), 0.4, 1.0)
    write(f"{S}/metal_hum.wav", h, 0.6)
    # smug chuckle sting: three plucked notes stepping down, "heh-heh-heh", with a sly bend on the last
    out = np.zeros(int(0.9 * SR))
    for k, (f, st) in enumerate([(523, 0.0), (440, 0.17), (392, 0.34)]):
        dd = 0.5; tt = t_(dd); fb = f * (1 - 0.06 * (tt / dd)) if k == 2 else f
        note = (np.sin(2 * np.pi * np.cumsum(np.full(len(tt), 1.0) * fb) / SR) + 0.4 * np.sin(4 * np.pi * np.cumsum(np.full(len(tt), 1.0) * fb) / SR)) * np.exp(-tt * 9)
        i = int(st * SR); out[i:i + len(note)] += note[: len(out) - i]
    write(f"{S}/smug_chuckle.wav", out)
    # low "?" pop: a dull pop that bends upward like a question
    d = 0.42; t = t_(d); q = sweep(150, 420, d, 2.2) * np.exp(-t * 6) + 0.6 * np.sin(2 * np.pi * 70 * t) * np.exp(-t * 40)
    write(f"{S}/q_pop.wav", q * env(len(t), 0.002, 0.1))
    # counter ticks: register ticks that follow the board's ease-out roll (1.7 s) and climb in pitch
    d = 1.75; out = np.zeros(int(d * SR)); T = 1.7; prev = -1
    for i in range(int(T * SR)):
        u = i / SR / T; v = 1 - (1 - u) ** 3          # same curve as the scene's easeOut
        k = int(v * 34)
        if k != prev:
            prev = k; f = 1800 + 1400 * v; tt = t_(0.035); tick = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 160) + 0.3 * noise(0.035) * np.exp(-tt * 260)
            out[i:i + len(tick)] += tick[: len(out) - i]
    write(f"{S}/counter_ticks.wav", out, 0.7)
    # turbine whine: a rising whine with rotor flutter, 1.8 s
    d = 1.8; t = t_(d); tw = (sweep(300, 2600, d, 0.8) + 0.3 * sweep(600, 5200, d, 0.8)) * (0.7 + 0.3 * np.sin(2 * np.pi * (20 + 60 * t / d) * t))
    write(f"{S}/turbine.wav", tw * env(len(t), 0.2, 0.15), 0.7)
    # high-tension riser: noise swell + rising tone that stops dead at the end
    d = 1.6; t = t_(d); u = t / d
    r = lp(noise(d), 0.05 + 0.6 * u ** 2) * u ** 2 * 1.4 + 0.5 * sweep(220, 1760, d, 1.5) * u ** 1.5
    r[-int(0.01 * SR):] *= np.linspace(1, 0, int(0.01 * SR))
    write(f"{S}/riser.wav", r, 0.8)
    # irony sting: a muted "wah-wahh" (two falling notes through a wobbling filter)
    out = np.zeros(int(1.3 * SR))
    for st, f0, f1, dd in [(0.0, 330, 311, 0.4), (0.42, 294, 247, 0.8)]:
        tt = t_(dd); f = f0 * (f1 / f0) ** (tt / dd)
        ph = 2 * np.pi * np.cumsum(f) / SR; saw = sum(np.sin(k * ph) / k for k in range(1, 9))
        wob = 0.08 + 0.25 * (0.5 + 0.5 * np.sin(2 * np.pi * 5 * tt)); y = np.empty_like(saw); acc = 0.0
        for i, v in enumerate(saw): acc += wob[i] * (v - acc); y[i] = acc
        y *= env(len(tt), 0.02, 0.2); i = int(st * SR); out[i:i + len(y)] += y[: len(out) - i]
    write(f"{S}/irony_sting.wav", out)
    # sunglasses slide-snap: a quick rising slide, then a sharp plastic click
    d = 0.45; out = np.zeros(int(d * SR)); tt = t_(0.22)
    out[: len(tt)] += lp(noise(0.22), 0.2) * (tt / 0.22) * 0.6 + 0.3 * sweep(600, 2400, 0.22) * (tt / 0.22)
    tc = t_(0.06); click = (np.sin(2 * np.pi * 3200 * tc) + noise(0.06) * 0.6) * np.exp(-tc * 120); i = int(0.22 * SR); out[i:i + len(tc)] += click * 1.6
    write(f"{S}/slide_snap.wav", out)
    # sub drop: a click + sine falling from 90 to 28 Hz, 1.6 s
    d = 1.6; t = t_(d); sd = sweep(90, 28, d, 0.5) * np.exp(-t * 1.6) + 0.4 * np.sin(2 * np.pi * 55 * t) * np.exp(-t * 25)
    write(f"{S}/sub_drop.wav", sd * env(len(t), 0.001, 0.3))


def sfx_bubble():
    S = os.path.join(ROOT, "assets/sfx")
    # bubble crackle: a quick run of bright little pops, like squeezing a sheet of bubble wrap
    d = 1.1; out = np.zeros(int(d * SR)); r = np.random.default_rng(11)
    for k in range(16):
        st = 0.02 + k * 0.06 + r.uniform(-0.015, 0.015); f = r.uniform(900, 1800); tt = t_(0.05)
        p = (np.sin(2 * np.pi * f * tt) * 0.5 + r.standard_normal(len(tt))) * np.exp(-tt * 140) * r.uniform(0.5, 1.0)
        i = int(st * SR); out[i:i + len(p)] += p[: len(out) - i]
    write(f"{S}/bubble_crackle.wav", out)
    # dull press: a flat, popless squish (the bubble wrap that won't pop)
    d = 0.35; tt = t_(d); q = lp(noise(d), 0.08) * np.exp(-tt * 9) + 0.4 * np.sin(2 * np.pi * 110 * tt) * np.exp(-tt * 14)
    write(f"{S}/dull_press.wav", q * env(len(tt), 0.01, 0.1))


def sfx_cart():
    S = os.path.join(ROOT, "assets/sfx")
    # squeaky wheel: a wobbling high squeal with a rattle, repeating as the wheel turns
    d = 1.2; tt = t_(d); f = 2200 + 260 * np.sin(2 * np.pi * 5.5 * tt) + 120 * np.sin(2 * np.pi * 13 * tt)
    ph = 2 * np.pi * np.cumsum(f) / SR; gate = (0.5 + 0.5 * np.sin(2 * np.pi * 3.2 * tt)) ** 3
    sq = (np.sin(ph) + 0.3 * np.sin(2 * ph)) * gate * 0.5 + lp(noise(d), 0.3) * 0.25 * (0.5 + 0.5 * np.sin(2 * np.pi * 16 * tt))
    write(f"{S}/cart_squeak.wav", sq * env(len(tt), 0.02, 0.2))
    # wrench: three ratchet clicks then a ringing metal clank
    out = np.zeros(int(0.9 * SR))
    for k in range(3):
        c = t_(0.03); i = int((0.04 + k * 0.09) * SR); out[i:i + len(c)] += noise(0.03) * np.exp(-c * 260) * 0.8
    c = t_(0.55); i = int(0.34 * SR); ring = sum(np.sin(2 * np.pi * fr * c) * np.exp(-c * dk) for fr, dk in [(820, 7), (1370, 9), (2210, 12), (3100, 16)])
    out[i:i + len(c)] += (ring * 0.4 + noise(0.55) * np.exp(-c * 60) * 0.7)[: len(out) - i]
    write(f"{S}/wrench_clank.wav", out)
    # apron thud: soft cloth slap into a low floor thump
    d = 0.5; tt = t_(d); th = np.sin(2 * np.pi * (70 + 60 * np.exp(-tt * 18)) * tt) * np.exp(-tt * 9) + lp(noise(d), 0.15) * np.exp(-tt * 30) * 0.8
    write(f"{S}/apron_thud.wav", th)
    # wheel roll: low rubber rumble on tiles with a click every tile seam, fading in and out (1.6 s)
    d = 1.6; tt = t_(d); rum = lp(noise(d), 0.04) * 1.6 * (0.7 + 0.3 * np.sin(2 * np.pi * 7 * tt))
    clk = np.zeros_like(tt)
    for b in np.arange(0.05, d, 0.11):
        c = t_(0.02); i = int(b * SR); n_ = min(len(c), len(clk) - i); clk[i:i + n_] += rng.standard_normal(n_) * np.exp(-c[:n_] * 300) * 0.35
    write(f"{S}/cart_roll.wav", (rum + clk) * env(len(tt), 0.15, 0.5))


def formant(x, f, bw):  # two-pole resonator (vowel formant)
    r = np.exp(-np.pi * bw / SR); c = 2 * r * np.cos(2 * np.pi * f / SR); y = np.zeros_like(x); y1 = y2 = 0.0
    for i, v in enumerate(x): y0 = v + c * y1 - r * r * y2; y[i] = y0; y2, y1 = y1, y0
    return y * (1 - r)


def sfx_bridge():
    S = os.path.join(ROOT, "assets/sfx")
    # crowd laugh: 9 voices of "ha-ha-ha" (glottal pulse train through 'ah' formants), each its own pitch and rhythm
    d = 2.2; tt = t_(d); mix = np.zeros_like(tt)
    for v in range(9):
        f0 = rng.uniform(130, 330); rate = rng.uniform(4.2, 6.2); st = rng.uniform(0, 0.35); ln = rng.uniform(1.1, 1.8)
        f = f0 * (1 + 0.08 * np.sin(2 * np.pi * rate * tt)) * np.exp(-0.15 * tt)
        src = (np.mod(np.cumsum(f) / SR, 1.0) < 0.12).astype(float) - 0.12 + 0.25 * noise(d) * 0.2
        vow = formant(src, rng.uniform(700, 900), 90) * 1.0 + formant(src, rng.uniform(1100, 1350), 110) * 0.6 + formant(src, 2600, 200) * 0.2
        gate = np.clip(np.sin(2 * np.pi * rate * (tt - st)), 0, 1) ** 1.5 * ((tt > st) & (tt < st + ln)) * np.exp(-(tt - st).clip(0) * 0.6)
        mix += vow * gate * rng.uniform(0.6, 1.0)
    write(f"{S}/crowd_laugh.wav", mix * env(len(tt), 0.05, 0.5))
    # cart bump: wooden wheel hits the joint lip - knock + low body thump + rattle of the cake cart
    d = 0.6; tt = t_(d)
    thump = np.sin(2 * np.pi * (55 + 90 * np.exp(-tt * 25)) * tt) * np.exp(-tt * 10)
    knock = sum(np.sin(2 * np.pi * fr * tt) * np.exp(-tt * dk) for fr, dk in [(310, 28), (520, 34), (870, 45)]) * 0.5
    rat = np.zeros_like(tt)
    for b in (0.07, 0.12, 0.19, 0.26):
        c = t_(0.025); i = int(b * SR); rat[i:i + len(c)] += noise(0.025) * np.exp(-c * 220) * 0.35
    write(f"{S}/cart_bump.wav", thump + knock + rat)
    # steel groan: slow bowed-metal moan (inharmonic partials gliding down) over a sub rumble with creaks
    d = 2.6; tt = t_(d); gl = 1 - 0.18 * (tt / d)
    moan = sum(np.sin(2 * np.pi * np.cumsum(fr * gl * (1 + 0.01 * np.sin(2 * np.pi * 3.1 * tt))) / SR) * a for fr, a in [(92, 1), (151, 0.6), (237, 0.45), (389, 0.25)])
    rum = lp(noise(d), 0.01) * 3
    cr = np.zeros_like(tt)
    for b in rng.uniform(0.2, 2.3, 7):
        c = t_(0.06); i = int(b * SR); cr[i:i + len(c)] += noise(0.06) * np.exp(-c * 70) * 0.25
    write(f"{S}/steel_groan.wav", (moan * 0.5 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * tt)) + rum + cr) * env(len(tt), 0.4, 0.6))
    # saw: back-and-forth hand-saw strokes on steel (bright rasp, pitch rises on each push)
    d = 1.4; tt = t_(d); stroke = np.sin(2 * np.pi * 3.0 * tt)
    rasp = lp(noise(d), 0.6) * np.abs(stroke) ** 0.7
    tone = np.sin(2 * np.pi * np.cumsum(1800 + 500 * stroke) / SR) * 0.15 * np.abs(stroke)
    write(f"{S}/saw_zip.wav", (rasp + tone) * env(len(tt), 0.02, 0.15))
    # car horn: two-tone vintage roadster "aa-oo-gah"
    d = 0.7; tt = t_(d); f = 320 + 140 * np.clip(tt / 0.25, 0, 1) - 60 * np.clip((tt - 0.4) / 0.3, 0, 1)
    ph = 2 * np.pi * np.cumsum(f) / SR; hn = sum(np.sign(np.sin(k * ph)) / k for k in (1, 2, 3))
    write(f"{S}/car_horn.wav", lp(hn, 0.25) * env(len(tt), 0.02, 0.12))


def music():
    tl = json.load(open(os.path.join(ROOT, "build/timeline.json")))
    D = tl["duration"] + 1.0; t = t_(D); ws = tl["words"]
    L = lambda n: tl["lines"][n - 1]["start"]
    key = lambda k, line: next(w["start"] for w in ws if w["key"] == k and w["line"] == line)
    pj = json.load(open(os.path.join(ROOT, "inputs/project.json")))
    # music_peaks: [[word, line], [word, line]] = the big reveal and the twist; music_end: [word, line] = dead stop
    (k1, l1), (k2, l2) = pj.get("music_peaks", [["sixtyeight", 15], ["dentist", 19]])
    ke, le = pj.get("music_end", ["out", 22])
    t68, tTwist, tEnd = key(k1, l1), key(k2, l2), key(ke, le) + 0.15
    # drone: A1 + E2 through a slowly breathing low-pass, plus a sub
    ph = 2 * np.pi * t
    saw = sum(np.sin(k * 55.0 * ph) / k for k in range(1, 12)) + 0.6 * sum(np.sin(k * 82.41 * ph * 1.002) / k for k in range(1, 8))
    cut = 0.02 + 0.015 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.11 * t))
    drone = np.empty_like(saw); acc = 0.0
    for i, v in enumerate(saw): acc += cut[i] * (v - acc); drone[i] = acc
    drone = drone * 1.6 + 0.35 * np.sin(55 * ph / 2)
    # pulse: soft sub thump on every beat at 100 bpm + a muted tick on the off-beats
    beat = 60 / 100; pulse = np.zeros_like(t)
    for b in np.arange(0, D, beat):
        i = int(b * SR); tt = t_(0.25); k = np.sin(2 * np.pi * (60 * np.exp(-tt * 9) + 38) * tt) * np.exp(-tt * 11)
        pulse[i:i + len(k)] += k[: len(pulse) - i] * 0.9
        j = int((b + beat / 2) * SR); tk = t_(0.03); hh = rng.standard_normal(len(tk)) * np.exp(-tk * 200) * 0.12
        pulse[j:j + len(tk)] += hh[: len(pulse) - j]
    bed = drone * 0.55 + pulse * 0.7
    # gain: duck hard under speech (-7 dB), breathe up in the gaps, rise into the reveal and the twist, cut at the end
    speech = np.zeros_like(t)
    for w in ws:
        a, b = int(max(0, w["start"] - 0.04) * SR), int((w["end"] + 0.06) * SR); speech[a:b] = 1
    sm = np.convolve(speech, np.ones(int(0.12 * SR)) / int(0.12 * SR), mode="same")
    # music_duck_depth: how far the bed dips under each spoken word (0.55 = -7 dB; set per project to hit a target)
    g = 1.0 - float(pj.get("music_duck_depth", 0.55)) * sm
    for tp, pre in [(t68, 1.6), (tTwist, 1.4)]:
        u = np.clip((t - (tp - pre)) / pre, 0, 1); g *= 1 + 0.9 * u ** 2 * (t < tp + 0.25)
    g *= np.clip((tEnd - t) / 0.04, 0, 1)                      # dead stop for the freeze + sub drop
    g *= np.clip(t / 0.6, 0, 1)
    # music_comedy: a light plucked bounce on top of the drone (a bouncy comedy-tension bed, not pure suspense)
    if pj.get("music_comedy"):
        notes = [220.0, 261.6, 329.6, 293.7, 246.9, 329.6, 392.0, 329.6]
        pl = np.zeros_like(t)
        for n_i, b in enumerate(np.arange(beat / 2, D, beat)):
            fr = notes[n_i % len(notes)]; tt = t_(0.22); k = (np.sin(2 * np.pi * fr * tt) + 0.3 * np.sin(4 * np.pi * fr * tt)) * np.exp(-tt * 22)
            i = int(b * SR); pl[i:i + len(k)] += k[: len(pl) - i] * 0.35
        bed = bed + pl
    outp = os.path.join(ROOT, pj.get("music", {}).get("file", "assets/music/tension_pulse.wav"))
    write(outp, bed * g, 0.7)


if __name__ == "__main__":
    what = sys.argv[1] if len(sys.argv) > 1 else "all"
    if what in ("sfx", "all"): sfx(); sfx_bubble()
    if what == "bubble": sfx_bubble()
    if what == "cart": sfx_cart()
    if what == "bridge": sfx_bridge()
    if what in ("music", "all"): music()
