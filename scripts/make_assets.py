"""Synthesize the music beds, ambience beds and action SFX used by the Shorts.

Everything is generated procedurally (no downloads), so the build is reproducible.
Output: assets/music/*.wav and assets/sfx/*.wav (44.1 kHz, 16-bit, mono).
"""
import os
import wave

import numpy as np
from scipy import signal

SR = 44100
RNG = np.random.default_rng(7)
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets")


def save(path, x, peak=0.9):
    x = np.asarray(x, dtype=np.float64)
    m = np.max(np.abs(x)) or 1.0
    x = x / m * peak
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


def t_axis(dur):
    return np.arange(int(round(dur * SR))) / SR


def noise(dur):
    return RNG.standard_normal(int(round(dur * SR)))


def noisen(n):
    return RNG.standard_normal(int(n))


def bp(x, lo, hi, order=2):
    sos = signal.butter(order, [lo, hi], btype="band", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def lp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, btype="low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, btype="high", fs=SR, output="sos"), x)


def env_ad(n, a, d, curve=4.0):
    """Attack/decay envelope over n samples (a, d in seconds)."""
    t = np.arange(n) / SR
    e = np.where(t < a, t / max(a, 1e-4), np.exp(-(t - a) * curve / max(d, 1e-4)))
    return e


def fade_edges(x, fi=0.01, fo=0.05):
    n = len(x)
    a, b = int(fi * SR), int(fo * SR)
    x = x.copy()
    if a:
        x[:a] *= np.linspace(0, 1, a)
    if b:
        x[-b:] *= np.linspace(1, 0, b)
    return x


# ---------------------------------------------------------------- SFX

def thwump():
    d = 0.6
    t = t_axis(d)
    f = 95 * np.exp(-t * 9) + 42
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(len(t), 0.002, 0.35, 5)
    knock = bp(noise(d), 500, 1600) * env_ad(len(t), 0.0005, 0.06, 6)
    click = hp(noise(d), 3000) * env_ad(len(t), 0.0002, 0.012, 6)
    air = bp(noise(d), 200, 900) * env_ad(len(t), 0.001, 0.18, 4) * 0.4
    return fade_edges(body * 1.0 + knock * 0.6 + click * 0.25 + air, 0.0005, 0.08)


def flame_whoosh():
    d = 1.3
    t = t_axis(d)
    n = noise(d)
    # sweep a band upward
    out = np.zeros_like(n)
    seg = int(0.05 * SR)
    for i in range(0, len(n), seg):
        c = 250 + 1600 * (i / len(n)) ** 0.7
        out[i:i + seg] = bp(n[i:i + seg + 2000], c * 0.6, c * 1.8)[:len(out[i:i + seg])]
    out = lp(out, 4000)
    e = np.clip(t / 0.18, 0, 1) * np.exp(-np.clip(t - 0.25, 0, None) * 3.2)
    rumble = lp(noise(d), 160) * e * 1.5
    return fade_edges(out * e + rumble + crackle_layer(d, 18) * 0.5 * e, 0.003, 0.2)


def crackle_layer(dur, rate):
    n = int(dur * SR)
    x = np.zeros(n)
    k = RNG.poisson(rate * dur)
    for p in RNG.integers(0, n - 800, k):
        ln = int(RNG.integers(60, 500))
        amp = RNG.uniform(0.2, 1.0)
        x[p:p + ln] += hp(noisen(ln), 1500) * env_ad(ln, 0.0002, ln / SR, 6) * amp
    return x


def fire_crackle(dur=6.0):
    t = t_axis(dur)
    roar = lp(noise(dur), 300) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.7 * t))
    return fade_edges(roar * 0.5 + crackle_layer(dur, 22), 0.3, 0.6)


def ember_pop():
    d = 0.5
    x = crackle_layer(d, 30) * 0.6
    t = t_axis(d)
    pop = bp(noise(d), 900, 3000) * env_ad(len(t), 0.0003, 0.03, 6)
    return fade_edges(x + pop, 0.001, 0.1)


def blow():
    d = 1.1
    t = t_axis(d)
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5
    x = bp(noise(d), 300, 2500) * e + lp(noise(d), 400) * e * 0.6
    return fade_edges(x, 0.01, 0.1)


def rub_sticks(dur=2.4):
    t = t_axis(dur)
    stroke = 0.5 + 0.5 * np.sin(2 * np.pi * 3.2 * t)
    x = bp(noise(dur), 600, 3500) * stroke ** 2 + bp(noise(dur), 150, 500) * stroke * 0.5
    return fade_edges(x, 0.05, 0.2)


def carve(dur=2.0):
    n = int(dur * SR)
    x = np.zeros(n)
    for p in np.arange(0.05, dur - 0.3, 0.42):
        i = int(p * SR)
        ln = int(0.22 * SR)
        x[i:i + ln] += bp(noisen(ln), 1200, 5000) * env_ad(ln, 0.02, 0.2, 3)
    return fade_edges(x, 0.01, 0.1)


def hiss_rise():
    d = 1.6
    t = t_axis(d)
    e = (t / d) ** 1.6
    x = hp(noise(d), 2500) * e
    f = 300 + 900 * (t / d) ** 2
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * e * 0.15
    return fade_edges(x + tone, 0.01, 0.06)


def soft_whoosh():
    d = 0.6
    t = t_axis(d)
    e = np.sin(np.pi * t / d) ** 2
    x = bp(noise(d), 400, 2200) * e
    return fade_edges(x, 0.005, 0.05)


def pop():
    d = 0.25
    t = t_axis(d)
    f = 900 * np.exp(-t * 30) + 300
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(len(t), 0.001, 0.08, 6)
    return fade_edges(x, 0.0005, 0.05)


def engine_roar():
    d = 3.2
    t = t_axis(d)
    rev = np.clip(t / 0.5, 0, 1) ** 0.5 * (1 + 0.6 * np.exp(-((t - 0.9) / 0.4) ** 2))
    f0 = 38 + 34 * rev
    ph = 2 * np.pi * np.cumsum(f0) / SR
    saw = signal.sawtooth(ph) + 0.5 * signal.sawtooth(ph * 2.01) + 0.3 * np.sin(ph * 0.5)
    chug = 0.7 + 0.3 * np.sign(np.sin(ph / 2))
    x = lp(saw * chug, 900) + lp(noise(d), 600) * 0.4 * rev
    e = np.clip(t / 0.08, 0, 1) * np.where(t > d - 1.0, np.clip((d - t) / 1.0, 0, 1), 1)
    return fade_edges(x * e * rev, 0.005, 0.3)


def rain(dur=8.0):
    x = bp(noise(dur), 800, 7000) * 0.5 + lp(noise(dur), 500) * 0.3
    n = len(x)
    for p in RNG.integers(0, n - 400, int(60 * dur)):
        ln = 200
        x[p:p + ln] += hp(noisen(ln), 2000) * env_ad(ln, 0.0002, 0.004, 6) * RNG.uniform(0.3, 1.2)
    return fade_edges(x, 0.4, 0.8)


def jungle(dur=24.0):
    t = t_axis(dur)
    bed = bp(noise(dur), 2000, 6000) * 0.05 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.13 * t))
    insects = np.sin(2 * np.pi * 4200 * t) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 38 * t))) * 0.012
    x = bed + insects
    for start in RNG.uniform(0.3, dur - 1.0, 26):
        i = int(start * SR)
        kind = RNG.integers(0, 3)
        notes = RNG.integers(2, 5)
        for k in range(notes):
            ln = int(RNG.uniform(0.06, 0.14) * SR)
            tt = np.arange(ln) / SR
            base = RNG.uniform(1800, 3800)
            if kind == 0:
                f = base + 900 * tt / tt[-1]
            elif kind == 1:
                f = base * (1 + 0.15 * np.sin(2 * np.pi * 30 * tt))
            else:
                f = base * 1.3 - 1000 * tt / tt[-1]
            chirp = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / tt[-1]) ** 2
            j = i + k * int(0.17 * SR)
            if j + ln < len(x):
                x[j:j + ln] += chirp * RNG.uniform(0.08, 0.2)
    return fade_edges(x, 1.0, 1.0)


# ---------------------------------------------------------------- SFX: elevator Short

def bell(freqs, amps, dur, decay):
    t = t_axis(dur)
    x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * decay * (1 + i * 0.6)) for i, (f, a) in enumerate(zip(freqs, amps)))
    return x * np.clip(t / 0.002, 0, 1)


def elevator_ding():
    a = bell([1318.5, 2637, 3600, 4800], [1, 0.35, 0.18, 0.08], 1.6, 2.2)
    b = bell([1046.5, 2093, 2900, 4100], [1, 0.35, 0.18, 0.08], 1.8, 2.0)
    out = np.zeros(int(2.3 * SR))
    out[:len(a)] += a
    j = int(0.42 * SR)
    out[j:j + len(b)] += b[: len(out) - j]
    return fade_edges(out, 0.001, 0.2)


def bell_ding():
    x = bell([1567.98, 3923, 5100, 7020], [1, 0.4, 0.25, 0.1], 1.6, 2.6)
    x[: int(0.01 * SR)] += hp(noisen(int(0.01 * SR)), 3000) * 0.3
    return fade_edges(x, 0.0005, 0.2)


def door_slide():
    d = 1.0
    t = t_axis(d)
    e = np.sin(np.pi * np.clip(t / 0.85, 0, 1)) ** 1.5
    x = lp(noise(d), 700) * e * 0.8 + np.sin(2 * np.pi * 95 * t) * e * 0.15
    k = int(0.85 * SR)
    th = np.sin(2 * np.pi * 70 * t[: len(t) - k]) * env_ad(len(t) - k, 0.002, 0.08, 6)
    x[k:] += th * 0.8
    return fade_edges(x, 0.01, 0.05)


def time_whoosh():
    d = 1.3
    t = t_axis(d)
    e = (t / d) ** 2.2 * np.clip((d - t) / 0.12, 0, 1)
    f = 300 + 2600 * (t / d) ** 2
    tone = sum(np.sin(2 * np.pi * np.cumsum(f * m) / SR) for m in (1, 1.5, 2.01)) * 0.12
    x = bp(noise(d), 300, 6000) * 0.6 + tone
    return fade_edges(x * e, 0.01, 0.06)


def clop():
    n = int(0.07 * SR)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 900 * t) * 0.5 + bp(noisen(n), 600, 2500)) * env_ad(n, 0.0005, 0.03, 6)


def street(dur=12.0):
    t = t_axis(dur)
    x = lp(bp(noise(dur), 150, 900), 700) * 0.12 * (0.8 + 0.2 * np.sin(2 * np.pi * 0.21 * t))
    c = clop()
    k = 0.6
    while k < dur - 1:
        for off in (0, 0.11):
            j = int((k + off) * SR)
            x[j:j + len(c)] += c * RNG.uniform(0.25, 0.4)
        k += 0.46 + RNG.uniform(-0.03, 0.03)
    return fade_edges(x, 0.5, 1.0)


def rope_snap():
    d = 0.7
    t = t_axis(d)
    crack = hp(noise(d), 2500) * env_ad(len(t), 0.0005, 0.03, 8) * 1.4
    f = 220 * np.exp(-t * 3) + 70
    twang = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * env_ad(len(t), 0.001, 0.5, 4) * 0.35
    whip = bp(noise(d), 1200, 5000) * np.exp(-((t - 0.06) / 0.05) ** 2) * 0.7
    return fade_edges(crack + lp(twang, 2500) + whip, 0.0005, 0.08)


def crash():
    d = 1.6
    t = t_axis(d)
    thud = np.sin(2 * np.pi * np.cumsum(60 + 80 * np.exp(-t * 12)) / SR) * env_ad(len(t), 0.002, 0.4, 5) * 1.2
    noise_b = lp(noise(d), 3000) * env_ad(len(t), 0.002, 0.5, 5) * 0.8
    x = thud + noise_b
    for _ in range(26):
        j = int(RNG.uniform(0.0, 0.7) * SR)
        n = int(0.05 * SR)
        fr = RNG.uniform(500, 1600)
        tt = np.arange(n) / SR
        x[j:j + n] += (np.sin(2 * np.pi * fr * tt) + bp(noisen(n), 800, 4000)) * env_ad(n, 0.0005, 0.03, 6) * RNG.uniform(0.2, 0.6)
    return fade_edges(x, 0.0005, 0.2)


def hammer():
    out = np.zeros(int(1.1 * SR))
    for k in range(3):
        n = int(0.25 * SR)
        tt = np.arange(n) / SR
        hit = (np.sin(2 * np.pi * 320 * tt) * 0.8 + np.sin(2 * np.pi * 1450 * tt) * 0.25 * np.exp(-tt * 40)
               + bp(noisen(n), 1500, 6000) * np.exp(-tt * 120) * 0.6) * env_ad(n, 0.0005, 0.12, 6)
        j = int(k * 0.3 * SR)
        out[j:j + n] += hit * (1 - k * 0.1)
    return fade_edges(out, 0.0005, 0.1)


VOWELS = {"a": (730, 1090, 2440), "o": (570, 840, 2410), "e": (530, 1840, 2480), "u": (440, 1020, 2240)}


def voice_babble(dur, f0, vowel, env):
    t = t_axis(dur)
    if not np.isscalar(f0):
        t = t[: len(f0)]
        f0 = f0[: len(t)]
    vib = 1 + 0.03 * np.sin(2 * np.pi * RNG.uniform(4, 6) * t)
    f = f0 * vib if np.isscalar(f0) else f0 * vib
    src = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) + 0.3 * noisen(len(t))
    out = sum(bp(src, fm * 0.85, fm * 1.15) * g for fm, g in zip(VOWELS[vowel], (1, 0.6, 0.3)))
    if not np.isscalar(env):
        m = min(len(out), len(env))
        return out[:m] * env[:m]
    return out * env


def crowd_murmur(dur=14.0):
    x = np.zeros(int(dur * SR))
    for _ in range(18):
        start = RNG.uniform(0, 1.5)
        k = start
        f0 = RNG.uniform(95, 230)
        while k < dur - 0.4:
            ln = RNG.uniform(0.12, 0.3)
            n = int(ln * SR)
            e = np.sin(np.pi * np.arange(n) / n) ** 2
            v = voice_babble(ln, f0 * RNG.uniform(0.9, 1.15), "aoeu"[RNG.integers(0, 4)], e)
            j = int(k * SR)
            x[j:j + n] += v[: len(x) - j] * RNG.uniform(0.3, 1.0)
            k += ln + RNG.uniform(0.02, 0.5)
    return fade_edges(lp(x, 2500), 1.0, 1.5)


def ratchet():
    out = np.zeros(int(2.2 * SR))
    k = 0.0
    gap = 0.075
    while k < 2.0:
        n = int(0.03 * SR)
        tt = np.arange(n) / SR
        click = (np.sin(2 * np.pi * 2900 * tt) + 0.6 * np.sin(2 * np.pi * 4700 * tt) + bp(noisen(n), 2000, 7000)) * env_ad(n, 0.0003, 0.012, 6)
        j = int(k * SR)
        out[j:j + n] += click * 0.6
        k += gap
        gap *= 1.012
    t = t_axis(2.2)
    out += lp(noise(2.2), 400) * 0.15 * np.clip(t / 0.1, 0, 1)
    return fade_edges(out, 0.01, 0.3)


def shing():
    d = 1.0
    t = t_axis(d)
    x = sum(a * np.sin(2 * np.pi * f * t) for f, a in ((2800, 1), (4150, 0.6), (6300, 0.4), (8100, 0.25)))
    x = x * env_ad(len(t), 0.03, 0.6, 4) * 0.5 + hp(noise(d), 4000) * env_ad(len(t), 0.05, 0.15, 5) * 0.4
    return fade_edges(x, 0.003, 0.2)


def axe_chop():
    d = 0.6
    t = t_axis(d)
    thunk = np.sin(2 * np.pi * np.cumsum(140 + 260 * np.exp(-t * 40)) / SR) * env_ad(len(t), 0.001, 0.18, 5)
    crack = bp(noise(d), 1500, 7000) * env_ad(len(t), 0.0005, 0.04, 7) * 1.2
    woody = bp(noise(d), 300, 1200) * env_ad(len(t), 0.001, 0.12, 6) * 0.6
    swish = bp(noise(d), 800, 3000) * np.exp(-((t - 0.0) / 0.03) ** 2) * 0.3
    return fade_edges(thunk + crack + woody + swish, 0.0005, 0.1)


def gasp():
    d = 1.1
    x = np.zeros(int(d * SR))
    for _ in range(22):
        ln = RNG.uniform(0.35, 0.6)
        n = int(ln * SR)
        tt = np.arange(n) / SR
        e = np.clip(tt / 0.07, 0, 1) * np.exp(-np.clip(tt - 0.07, 0, None) * 6)
        v = "ao"[RNG.integers(0, 2)]
        br = sum(bp(noisen(n), fm * 0.8, fm * 1.2) * g for fm, g in zip(VOWELS[v], (1, 0.7, 0.4)))
        f0 = RNG.uniform(180, 380) * (1 + 0.25 * tt / ln)
        vo = voice_babble(ln, f0, v, 1.0) * 0.25
        j = int(RNG.uniform(0, 0.12) * SR)
        seg = (br + vo[:n]) * e * RNG.uniform(0.5, 1.0)
        x[j:j + n] += seg[: len(x) - j]
    return fade_edges(x, 0.005, 0.2)


def clank():
    d = 1.4
    t = t_axis(d)
    parts = ((380, 1, 3), (1015, 0.7, 4.5), (1730, 0.5, 6), (2620, 0.35, 8), (3480, 0.2, 10))
    ring = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * dcy) for f, a, dcy in parts)
    hit = bp(noise(d), 1000, 8000) * env_ad(len(t), 0.0003, 0.03, 7) * 1.5
    thud = np.sin(2 * np.pi * np.cumsum(55 + 60 * np.exp(-t * 20)) / SR) * env_ad(len(t), 0.002, 0.3, 5) * 1.3
    return fade_edges(ring * 0.6 + hit + thud, 0.0003, 0.3)


def drop_whoosh():
    d = 0.4
    t = t_axis(d)
    f = 1800 * np.exp(-t * 4)
    x = bp(noise(d), 500, 3500) * np.sin(np.pi * t / d) ** 2 + np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.15 * np.sin(np.pi * t / d)
    return fade_edges(x, 0.003, 0.05)


def cheer():
    d = 4.0
    t = t_axis(d)
    x = np.zeros(len(t))
    for _ in range(24):
        ln = RNG.uniform(1.2, 2.6)
        n = int(ln * SR)
        tt = np.arange(n) / SR
        f0 = RNG.uniform(160, 380) * (1 + 0.35 * np.clip(tt / 0.3, 0, 1)) * (1 - 0.15 * tt / ln)
        e = np.clip(tt / 0.08, 0, 1) * np.clip((ln - tt) / 0.5, 0, 1)
        v = voice_babble(ln, f0, "aeo"[RNG.integers(0, 3)], e)
        j = int(RNG.uniform(0, 0.35) * SR)
        x[j:j + n] += v[: len(x) - j] * RNG.uniform(0.4, 1.0)
    claps = np.zeros(len(t))
    for _ in range(900):
        s = RNG.uniform(0.1, 3.8)
        n = int(0.012 * SR)
        j = int(s * SR)
        c = bp(noisen(n), RNG.uniform(900, 1600), RNG.uniform(2500, 5000)) * env_ad(n, 0.0003, 0.008, 6)
        claps[j:j + n] += c[: len(t) - j] * RNG.uniform(0.3, 1.0)
    ce = np.clip(t / 0.2, 0, 1) * np.clip((d - t) / 1.2, 0, 1)
    return fade_edges(lp(x, 4000) * 0.6 + claps * ce * 0.9, 0.01, 0.3)


def boing():
    d = 0.9
    t = t_axis(d)
    f = 180 + 170 * np.exp(-t * 3) * (1 + 0.35 * np.sin(2 * np.pi * 14 * t) * np.exp(-t * 2))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * np.sin(2 * np.pi * np.cumsum(2 * f) / SR)
    snap = hp(noise(d), 3000) * env_ad(len(t), 0.0005, 0.02, 8)
    return fade_edges(x * env_ad(len(t), 0.002, 0.7, 4) + snap, 0.0005, 0.1)


def build_rise():
    d = 3.0
    t = t_axis(d)
    e = (t / d) ** 1.5 * np.clip((d - t) / 0.15, 0, 1)
    f = 90 * 2 ** (t / d * 2.5)
    tone = (signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * 0.3 + np.sin(2 * np.pi * np.cumsum(f * 2) / SR) * 0.2)
    x = lp(tone, 2500) * e + bp(noise(d), 400, 5000) * e * 0.5
    for k in np.arange(0.3, 2.8, 0.42):
        n = int(0.25 * SR)
        tt = np.arange(n) / SR
        j = int(k * SR)
        x[j:j + n] += np.sin(2 * np.pi * np.cumsum(50 + 70 * np.exp(-tt * 25)) / SR) * env_ad(n, 0.002, 0.15, 5) * (0.4 + 0.4 * k / d)
    return fade_edges(x, 0.01, 0.1)


def cable_hum():
    d = 3.0
    t = t_axis(d)
    e = np.clip(t / 0.4, 0, 1) * np.clip((d - t) / 0.8, 0, 1)
    x = (np.sin(2 * np.pi * 60 * t) + 0.5 * np.sin(2 * np.pi * 120 * t) + 0.2 * np.sin(2 * np.pi * (400 + 60 * t) * t)) * 0.4 + lp(noise(d), 300) * 0.3
    return fade_edges(x * e, 0.01, 0.2)


# ---------------------------------------------------------------- MUSIC: old-time pizzicato (elevator Short)

def pluck(freq, dur, amp=1.0, bright=0.5):
    """Karplus-Strong plucked string."""
    n = int(dur * SR)
    p = max(2, int(SR / freq))
    buf = lp(noisen(p), 2000 + 6000 * bright) if p > 20 else noisen(p)
    out = np.empty(n)
    buf = list(buf)
    k = 0.996
    for i in range(n):
        v = buf[i % p]
        out[i] = v
        buf[i % p] = k * 0.5 * (v + buf[(i + 1) % p])
    return out * amp * np.clip(np.arange(n) / (0.002 * SR), 0, 1)


def tuba(freq, dur, amp=1.0):
    t = t_axis(dur)
    x = signal.sawtooth(2 * np.pi * freq * t) * 0.6 + np.sin(2 * np.pi * freq * t)
    return lp(x, 500) * np.clip(t / 0.02, 0, 1) * np.exp(-t * 3.5) * amp


def oldtime_bed():
    bpm = 120
    beat = 60.0 / bpm
    bars = 34
    dur = bars * 4 * beat
    n = int(dur * SR) + SR
    out = np.zeros(n)
    F = lambda m: 440.0 * 2 ** ((m - 69) / 12)  # midi -> Hz
    # F major ragtime-ish loop: F, D7, Gm, C7 ...
    prog = [(41, [65, 69, 72]), (38, [66, 69, 72]), (43, [67, 70, 74]), (36, [64, 67, 70])]
    mel = [77, 76, 77, 81, 79, 77, 74, 72, 74, 76, 77, 79, 81, 79, 77, 76]
    cache = {}

    def P(m, d, a, br=0.5):
        key = (m, d, br)
        if key not in cache:
            cache[key] = pluck(F(m), d, 1.0, br)
        return cache[key] * a

    for bar in range(bars):
        root, ch = prog[(bar // 2) % 4]
        bs = bar * 4 * beat
        for b in (0, 2):  # oom
            x = tuba(F(root if b == 0 else root + 7), 0.45, 0.55)
            j = int((bs + b * beat) * SR)
            out[j:j + len(x)] += x[: n - j]
        for b in (1, 3):  # pah: pizzicato chord
            for m in ch:
                x = P(m, 0.35, 0.16, 0.35)
                j = int((bs + b * beat) * SR)
                out[j:j + len(x)] += x[: n - j]
        if bar % 8 < 6:  # melody with breathing room
            for k in range(8):
                if (bar * 8 + k) % 5 == 4:
                    continue
                m = mel[(bar * 8 + k) % 16] + (2 if (bar // 8) % 2 else 0)
                x = P(m, 0.4, 0.22 if k % 2 else 0.3, 0.7)
                j = int((bs + k * beat / 2) * SR)
                out[j:j + len(x)] += x[: n - j]
        for k in range(4):  # soft brush on the beat
            sl = int(0.06 * SR)
            j = int((bs + k * beat) * SR)
            out[j:j + sl] += hp(noisen(sl), 4000) * env_ad(sl, 0.002, 0.05, 5) * 0.05
    out = out[: int(dur * SR)]
    return fade_edges(out, 0.02, 0.02)


# ---------------------------------------------------------------- MUSIC

def marimba_note(freq, dur=1.2, amp=1.0):
    t = t_axis(dur)
    x = (np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 4 * t) * np.exp(-t * 18)
         + 0.15 * np.sin(2 * np.pi * freq * 10 * t) * np.exp(-t * 40))
    return x * np.exp(-t * 4.5) * amp * np.clip(t / 0.003, 0, 1)


def music_bed():
    bpm = 104
    beat = 60.0 / bpm
    bars = 16
    dur = bars * 4 * beat
    n = int(dur * SR) + SR * 2
    out = np.zeros(n)
    # D major pentatonic, playful and curious
    scale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99]
    chords = [(146.83, 220.0, 293.66), (123.47, 185.0, 246.94), (98.0, 146.83, 196.0), (110.0, 164.81, 220.0)]
    pattern = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 6, 5, 4, 3, 2]
    for bar in range(bars):
        ch = chords[bar % 4]
        bs = bar * 4 * beat
        # soft pad
        pt = t_axis(4 * beat + 0.5)
        pad = sum(np.sin(2 * np.pi * f * pt) + 0.3 * np.sin(2 * np.pi * f * 2.002 * pt) for f in ch)
        pad *= np.minimum(1, pt / 0.4) * np.minimum(1, (4 * beat + 0.5 - pt) / 0.5) * 0.06
        i = int(bs * SR)
        out[i:i + len(pad)] += pad[: n - i]
        # bass pluck on beats 1 and 3
        for b in (0, 2):
            bn = marimba_note(ch[0] / 2, 0.9, 0.5)
            j = int((bs + b * beat) * SR)
            out[j:j + len(bn)] += bn[: n - j]
        # marimba eighth notes, with rests for air
        for k in range(8):
            if (bar * 8 + k) % 7 == 6:
                continue
            idx = (pattern[(bar * 8 + k) % 16] + (bar // 4)) % len(scale)
            nn = marimba_note(scale[idx], 0.8, 0.32 if k % 2 else 0.42)
            j = int((bs + k * beat / 2) * SR)
            out[j:j + len(nn)] += nn[: n - j]
        # shaker
        for k in range(8):
            sl = int(0.05 * SR)
            j = int((bs + k * beat / 2 + beat / 4) * SR)
            out[j:j + sl] += hp(noisen(sl), 5000) * env_ad(sl, 0.002, 0.04, 5) * 0.08
    out = out[: int(dur * SR)]
    # loop-friendly: crossfade tail into head
    return fade_edges(out, 0.02, 0.02)


def cable_snap():
    """Steel cable letting go: sharp crack, metallic twang falling in pitch, ringing tail."""
    d = 1.2
    t = t_axis(d)
    crack = hp(noise(d), 3000) * env_ad(len(t), 0.0003, 0.025, 8) * 1.6
    f = 900 * np.exp(-t * 5) + 180
    twang = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(len(t), 0.001, 0.7, 3) * 0.5
    ring = sum(a * np.sin(2 * np.pi * fr * t) * np.exp(-t * dc) for fr, a, dc in ((1320, 0.4, 5), (2210, 0.25, 7), (3470, 0.15, 9)))
    return fade_edges(crack + twang + ring * 0.5, 0.0003, 0.2)


def heartbeat():
    """Two low thumps (lub-dub) for a tension beat."""
    d = 0.9
    t = t_axis(d)
    x = np.zeros(len(t))
    for t0, a in ((0.0, 1.0), (0.24, 0.75)):
        tt = np.clip(t - t0, 0, None)
        x += a * np.sin(2 * np.pi * np.cumsum(45 + 40 * np.exp(-tt * 30)) / SR) * np.exp(-tt * 14) * (t >= t0)
    return fade_edges(lp(x, 400), 0.002, 0.1)


def rope_creak(dur=1.0):
    """Hemp rope straining: slow stick-slip creaks."""
    t = t_axis(dur)
    x = np.zeros(len(t))
    k = 0.0
    while k < dur - 0.15:
        n = int(RNG.uniform(0.08, 0.16) * SR)
        tt = np.arange(n) / SR
        f = RNG.uniform(260, 420) * (1 + 0.6 * tt / tt[-1])
        pulse = (np.sin(2 * np.pi * np.cumsum(f) / SR) > 0.6).astype(float) - 0.2
        seg = bp(pulse, 300, 2500) * np.sin(np.pi * tt / tt[-1]) * RNG.uniform(0.5, 1.0)
        j = int(k * SR)
        x[j:j + n] += seg[: len(x) - j]
        k += RNG.uniform(0.12, 0.22)
    return fade_edges(x * (0.4 + 0.6 * t / dur), 0.01, 0.1)


def cut_whoosh():
    """Short airy swish for hard cuts."""
    d = 0.32
    t = t_axis(d)
    f_env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 3
    x = bp(noise(d), 700, 4000) * f_env
    return fade_edges(x, 0.003, 0.04)


def end_sting():
    """Final button: pizzicato chord plus a low tuba note with a soft bell on top."""
    d = 1.6
    n = int(d * SR)
    x = np.zeros(n)
    for fr in (196.0, 246.94, 293.66, 392.0):
        p = pluck(fr, 1.2, 0.6, 0.6)
        x[: len(p)] += p[:n]
    tb = tuba(98.0, 1.0, 0.8)
    x[: len(tb)] += tb[:n]
    t = t_axis(d)[:n]
    x += sum(a * np.sin(2 * np.pi * fr * t) * np.exp(-t * 3.5) for fr, a in ((1568, 0.12), (2349, 0.06)))
    return fade_edges(x, 0.002, 0.4)



# ---------------------------------------------------------------- Nobel long-form SFX

def boom():
    """Big explosion: sub thump, crackling body, long rumble tail."""
    d = 3.2
    t = t_axis(d)
    sub = np.sin(2 * np.pi * np.cumsum(38 + 70 * np.exp(-t * 6)) / SR) * env_ad(len(t), 0.004, 1.6, 3) * 1.2
    body = lp(noise(d), 1800) * env_ad(len(t), 0.002, 0.9, 3) * 1.1
    crack = hp(noise(d), 2500) * env_ad(len(t), 0.0005, 0.08, 6) * 0.9
    rumble = lp(noise(d), 220) * np.exp(-t * 1.1) * 1.4
    deb = np.zeros(len(t))
    for _ in range(40):
        j = int(RNG.uniform(0.2, 2.2) * SR); n = int(0.03 * SR)
        deb[j:j + n] += bp(noisen(n), 800, 5000) * env_ad(n, 0.0005, 0.02, 6) * RNG.uniform(0.05, 0.25)
    return fade_edges(sub + body + crack + rumble + deb, 0.001, 0.6)


def paper():
    """Newspaper rustle / page snap."""
    d = 0.7
    t = t_axis(d)
    x = bp(noise(d), 1500, 9000) * (np.abs(np.sin(2 * np.pi * 9 * t)) ** 3) * np.exp(-t * 3)
    snap = hp(noise(d), 3000) * np.exp(-((t - 0.32) / 0.02) ** 2) * 1.2
    return fade_edges(x * 0.8 + snap, 0.005, 0.1)


def stamp():
    """Rubber stamp slam on a desk."""
    d = 0.6
    t = t_axis(d)
    thud = np.sin(2 * np.pi * np.cumsum(90 + 140 * np.exp(-t * 40)) / SR) * env_ad(len(t), 0.0008, 0.15, 5) * 1.3
    smack = bp(noise(d), 600, 4000) * env_ad(len(t), 0.0005, 0.04, 6)
    return fade_edges(thud + smack, 0.0005, 0.1)


def typewriter(dur=2.0):
    t = t_axis(dur)
    x = np.zeros(len(t))
    k = 0.05
    while k < dur - 0.1:
        n = int(0.025 * SR); j = int(k * SR)
        x[j:j + n] += (bp(noisen(n), 2000, 7000) + np.sin(2 * np.pi * 1800 * np.arange(n) / SR) * 0.3) * env_ad(n, 0.0003, 0.015, 6) * RNG.uniform(0.5, 1)
        k += RNG.uniform(0.07, 0.16)
    bell = np.sin(2 * np.pi * 2600 * t) * np.exp(-np.clip(t - (dur - 0.3), 0, None) * 8) * (t > dur - 0.3) * 0.3
    return fade_edges(x + bell, 0.005, 0.05)


def press(dur=4.0):
    """Printing press: rhythmic clank-chunk with a rolling hum."""
    t = t_axis(dur)
    x = lp(noise(dur), 300) * 0.25 + np.sin(2 * np.pi * 55 * t) * 0.1
    k = 0.0
    while k < dur - 0.45:
        for off, f, a in ((0.0, 260, 0.7), (0.23, 520, 0.4)):
            n = int(0.12 * SR); j = int((k + off) * SR); tt = np.arange(n) / SR
            x[j:j + n] += (np.sin(2 * np.pi * f * tt) + bp(noisen(n), 800, 4000) * 0.6) * env_ad(n, 0.0008, 0.08, 6) * a
        k += 0.46
    return fade_edges(x, 0.2, 0.3)


def scribble():
    d = 1.4
    t = t_axis(d)
    x = bp(noise(d), 2500, 8000) * (0.5 + 0.5 * np.sin(2 * np.pi * 7 * t) ** 2) * 0.6
    return fade_edges(x, 0.05, 0.2)


def tick(dur=3.0):
    t = t_axis(dur)
    x = np.zeros(len(t))
    for k in np.arange(0.0, dur - 0.05, 0.5):
        n = int(0.02 * SR); j = int(k * SR)
        x[j:j + n] += hp(noisen(n), 3000) * env_ad(n, 0.0002, 0.008, 6) * (1.0 if int(k * 2) % 2 == 0 else 0.7)
    return x


def applause(dur=4.0):
    t = t_axis(dur)
    claps = np.zeros(len(t))
    for _ in range(1400):
        n = int(0.012 * SR); j = int(RNG.uniform(0, dur - 0.05) * SR)
        claps[j:j + n] += bp(noisen(n), 900, 5000) * env_ad(n, 0.0003, 0.008, 6) * RNG.uniform(0.2, 0.6)
    return fade_edges(claps * np.clip(t / 0.3, 0, 1), 0.01, 0.8)


def gavel():
    out = np.zeros(int(0.9 * SR))
    for k in range(2):
        n = int(0.3 * SR); tt = np.arange(n) / SR
        hit = (np.sin(2 * np.pi * 220 * tt) + np.sin(2 * np.pi * 660 * tt) * 0.4 + bp(noisen(n), 800, 4000) * np.exp(-tt * 80)) * env_ad(n, 0.0005, 0.12, 6)
        j = int(k * 0.32 * SR); out[j:j + n] += hit
    return fade_edges(out, 0.0005, 0.1)


def fuse(dur=1.6):
    t = t_axis(dur)
    x = hp(noise(dur), 3500) * (0.6 + 0.4 * RNG.random(len(t)) ** 8) * 0.5
    return fade_edges(x, 0.02, 0.1)


def water(dur=12.0):
    t = t_axis(dur)
    x = lp(bp(noise(dur), 100, 1400), 900) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.18 * t)) * 0.4
    for _ in range(int(dur * 2)):
        n = int(0.05 * SR); j = int(RNG.uniform(0, dur - 0.1) * SR); tt = np.arange(n) / SR
        x[j:j + n] += np.sin(2 * np.pi * np.cumsum(RNG.uniform(500, 900) * (1 + 2 * tt / 0.05)) / SR) * env_ad(n, 0.002, 0.03, 4) * 0.08
    return fade_edges(x, 0.5, 1.0)


def wind(dur=12.0):
    t = t_axis(dur)
    x = bp(noise(dur), 200, 1200) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.11 * t + 1) * np.sin(2 * np.pi * 0.07 * t)) * 0.5
    return fade_edges(x, 0.8, 1.0)


def coins():
    d = 1.0
    t = t_axis(d)
    x = np.zeros(len(t))
    for _ in range(14):
        n = int(0.25 * SR); j = int(RNG.uniform(0, 0.6) * SR); tt = np.arange(n) / SR; f = RNG.uniform(2500, 5200)
        x[j:j + n] += (np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * f * 1.48 * tt)) * np.exp(-tt * 18) * RNG.uniform(0.1, 0.3)
    return fade_edges(x, 0.001, 0.1)


def trot(dur=6.0):
    """Horse-drawn cab: trotting hooves plus wheel rumble."""
    t = t_axis(dur)
    x = lp(noise(dur), 250) * 0.18
    c = clop(); k = 0.2
    while k < dur - 0.3:
        for off, a in ((0, 0.5), (0.13, 0.4)):
            j = int((k + off) * SR); x[j:j + len(c)] += c * a
        k += 0.42
    return fade_edges(x, 0.3, 0.6)


def train(dur=5.0):
    t = t_axis(dur)
    x = lp(noise(dur), 400) * 0.2
    for k in np.arange(0.1, dur - 0.3, 0.32):
        n = int(0.18 * SR); j = int(k * SR); tt = np.arange(n) / SR
        x[j:j + n] += bp(noisen(n), 200, 2500) * np.exp(-tt * 18) * 0.6
    wh = (np.sin(2 * np.pi * 620 * t) + np.sin(2 * np.pi * 740 * t)) * 0.2 * np.clip(t / 0.1, 0, 1) * np.clip((1.3 - t) / 0.2, 0, 1)
    return fade_edges(x + wh, 0.1, 0.5)


def rock_crack():
    d = 1.2
    t = t_axis(d)
    crack = hp(noise(d), 1500) * env_ad(len(t), 0.0005, 0.05, 7) * 1.3
    thud = np.sin(2 * np.pi * np.cumsum(70 + 90 * np.exp(-t * 25)) / SR) * env_ad(len(t), 0.002, 0.35, 4)
    deb = np.zeros(len(t))
    for _ in range(25):
        n = int(0.02 * SR); j = int(RNG.uniform(0.05, 0.9) * SR)
        deb[j:j + n] += bp(noisen(n), 1200, 6000) * env_ad(n, 0.0004, 0.015, 6) * RNG.uniform(0.1, 0.4)
    return fade_edges(crack + thud + deb, 0.0005, 0.2)


def drip():
    d = 0.4
    t = t_axis(d)
    f = 900 * (1 + 2.5 * np.exp(-t * 30))
    return fade_edges(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(len(t), 0.001, 0.08, 5) * 0.6, 0.001, 0.1)


def ship_horn():
    d = 2.2
    t = t_axis(d)
    x = sum(np.sin(2 * np.pi * f * t) * a for f, a in ((110, 1), (165, 0.6), (220, 0.4)))
    return fade_edges(lp(x, 900) * np.clip(t / 0.15, 0, 1) * np.clip((d - t) / 0.4, 0, 1) * 0.5, 0.01, 0.1)


def story_bed():
    """Curious, slightly dark storytelling bed for long-form (about 3 min before it repeats):
    plucked minor arpeggios over a soft low pad and a bowed bass, with a sparse bell melody.
    Four sections with different density so the loop is not obvious."""
    bpm = 84
    beat = 60.0 / bpm
    F = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    progs = [
        [(45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62])],   # Am F C G
        [(38, [57, 62, 65]), (45, [57, 60, 64]), (40, [56, 59, 64]), (45, [57, 60, 64])],   # Dm Am E Am
    ]
    mel = [76, 74, 72, 71, 72, 74, 76, 79, 77, 76, 74, 72, 71, 69, 71, 72]
    sections = [(16, 0, 0.0), (16, 1, 0.6), (16, 0, 1.0), (16, 1, 0.4)]   # bars, prog, melody density
    bars = sum(b for b, _, _ in sections)
    dur = bars * 4 * beat
    n = int(dur * SR) + SR
    out = np.zeros(n)
    cache = {}

    def Pk(m, d, a, br=0.5):
        key = (m, d, br)
        if key not in cache:
            cache[key] = pluck(F(m), d, 1.0, br)
        return cache[key] * a

    def pad(m, d, a):
        t = t_axis(d)
        x = sum(signal.sawtooth(2 * np.pi * F(m) * dt * t) for dt in (1.0, 1.004, 0.996))
        return lp(x, 900) * np.clip(t / 0.6, 0, 1) * np.clip((d - t) / 0.8, 0, 1) * a

    bar0 = 0
    for nb, pi, dens in sections:
        prog = progs[pi]
        for b in range(nb):
            bar = bar0 + b
            root, ch = prog[(b // 2) % 4]
            bs = bar * 4 * beat
            j = int(bs * SR)
            if b % 2 == 0:  # pad + bass every two bars
                x = sum(pad(m, 8 * beat, 0.035) for m in ch)
                out[j:j + len(x)] += x[: n - j]
                x = tuba(F(root), 2.4, 0.35)
                out[j:j + len(x)] += x[: n - j]
            for k in range(8):  # plucked arpeggio in eighths
                m = ch[[0, 1, 2, 1, 0, 2, 1, 2][k]] + (12 if k in (2, 5) else 0)
                x = Pk(m, 0.6, 0.12 if k % 2 else 0.16, 0.45)
                jj = int((bs + k * beat / 2) * SR)
                out[jj:jj + len(x)] += x[: n - jj]
            if dens > 0 and b % 4 < 3:  # sparse bell melody
                for k in range(4):
                    if RNG.random() > dens:
                        continue
                    m = mel[(bar * 4 + k) % 16]
                    tt = t_axis(1.2)
                    x = (np.sin(2 * np.pi * F(m) * tt) + 0.3 * np.sin(2 * np.pi * F(m) * 2.76 * tt)) * np.exp(-tt * 3.2) * 0.09
                    jj = int((bs + k * beat) * SR)
                    out[jj:jj + len(x)] += x[: n - jj]
        bar0 += nb
    out = out[: int(dur * SR)]
    return fade_edges(out, 0.02, 0.02)


# ---------------------------------------------------------------- doughnut Short

def sizzle(dur=6.0):
    """Hot oil frying: dense crackle of tiny pops over a bright hiss."""
    x = hp(noise(dur), 3000) * 0.25
    n = len(x)
    for p in RNG.integers(0, n - 300, int(260 * dur)):
        ln = int(RNG.uniform(40, 220))
        x[p:p + ln] += bp(noisen(ln), 1500, 9000) * env_ad(ln, 0.0002, 0.003, 6) * RNG.uniform(0.2, 1.3)
    t = t_axis(dur)
    x *= 0.85 + 0.15 * np.sin(2 * np.pi * 0.7 * t)
    return fade_edges(x, 0.15, 0.6)


def waves(dur=10.0):
    """Open sea: slow swells, hull slap and the odd timber creak."""
    t = t_axis(dur)
    swell = 0.55 + 0.45 * np.sin(2 * np.pi * t / 3.4) ** 2
    x = lp(noise(dur), 700) * swell * 0.8 + bp(noise(dur), 400, 2500) * swell ** 3 * 0.35
    for k in np.arange(0.6, dur - 0.6, 1.7):
        n = int(0.5 * SR); j = int((k + RNG.uniform(0, 0.4)) * SR)
        x[j:j + n] += lp(noisen(n), 300) * env_ad(n, 0.01, 0.2, 5) * 0.8
    for k in (2.1, 6.3):
        n = int(0.7 * SR); j = int(k * SR); tt = np.arange(n) / SR
        f = 220 + 60 * np.sin(2 * np.pi * 1.4 * tt)
        cr = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * tt) ** 8)
        x[j:j + n] += bp(cr, 300, 1800) * np.sin(np.pi * tt / tt[-1]) * 0.25
    return fade_edges(x, 0.6, 1.0)


def munch():
    """Three crunchy bites."""
    d = 1.3
    x = np.zeros(int(d * SR))
    for k in (0.0, 0.38, 0.74):
        n = int(0.22 * SR); j = int(k * SR)
        c = bp(noisen(n), 900, 6000) * env_ad(n, 0.002, 0.08, 4)
        for _ in range(14):
            q = int(RNG.uniform(0, 0.15) * SR); m = 120
            c[q:q + m] += hp(noisen(m), 2000) * env_ad(m, 0.0002, 0.003, 6) * RNG.uniform(0.5, 1.5)
        x[j:j + n] += c
    return fade_edges(x, 0.002, 0.1)


def squish():
    """Wet gooey squelch."""
    d = 0.7
    t = t_axis(d)
    f = 260 - 150 * t / d + 40 * np.sin(2 * np.pi * 9 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.4 + bp(noise(d), 300, 1600) * 0.7
    x = lp(x, 1800) * env_ad(len(t), 0.02, 0.35, 3)
    return fade_edges(x, 0.005, 0.1)


def groan():
    """A few sailors groaning, falling in pitch."""
    d = 1.6
    t = t_axis(d)
    x = np.zeros(len(t))
    for _ in range(6):
        f0 = RNG.uniform(95, 150) * (1.15 - 0.3 * t / d)
        e = np.clip(t / 0.12, 0, 1) * np.clip((d - t) / 0.5, 0, 1)
        x += voice_babble(d, f0, "ou"[RNG.integers(0, 2)], e) * RNG.uniform(0.5, 1.0)
    return fade_edges(lp(x, 2200), 0.01, 0.2)


def tin_punch():
    """Tin lid pressed through dough: soft thud, tinny ring, a wet pop."""
    d = 0.9
    t = t_axis(d)
    thud = np.sin(2 * np.pi * np.cumsum(90 + 120 * np.exp(-t * 30)) / SR) * env_ad(len(t), 0.002, 0.15, 5)
    ring = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, a, k in ((1850, 0.5, 9), (3120, 0.35, 12), (4630, 0.2, 15)))
    pp = np.zeros(len(t)); j = int(0.16 * SR); n = int(0.06 * SR); tt = np.arange(n) / SR
    pp[j:j + n] = np.sin(2 * np.pi * np.cumsum(500 + 900 * tt / tt[-1]) / SR) * env_ad(n, 0.001, 0.04, 5)
    return fade_edges(thud * 1.2 + ring * 0.5 + pp * 0.8, 0.0005, 0.2)


def seagull():
    d = 1.4
    x = np.zeros(int(d * SR))
    for k in (0.0, 0.42, 0.8):
        ln = 0.32; n = int(ln * SR); tt = np.arange(n) / SR
        f0 = 1400 + 900 * np.sin(np.pi * tt / ln) - 600 * tt / ln
        v = np.sin(2 * np.pi * np.cumsum(f0) / SR) + 0.4 * np.sin(2 * np.pi * np.cumsum(2 * f0) / SR)
        v = bp(v + 0.2 * noisen(n), 900, 5000) * np.sin(np.pi * tt / ln) ** 1.5
        j = int(k * SR); x[j:j + n] += v * (1 - 0.25 * k)
    return fade_edges(x, 0.005, 0.1)


def shanty_bed():
    """Bouncy sea-shanty bed in D minor-ish: plucked bass on 1/3, accordion-like chord stabs, 112 bpm."""
    bpm = 112; beat = 60 / bpm; bars = 32
    dur = bars * 4 * beat
    out = np.zeros(int(dur * SR) + SR)
    prog = [(146.83, (293.66, 349.23, 440.0)), (130.81, (261.63, 329.63, 392.0)),
            (116.54, (233.08, 293.66, 349.23)), (110.0, (220.0, 277.18, 329.63))]
    mel = [587.33, 659.25, 698.46, 659.25, 587.33, 523.25, 587.33, 440.0]
    for b in range(bars):
        root, ch = prog[b % 4]
        for q in range(4):
            j = int((b * 4 + q) * beat * SR)
            if q in (0, 2):
                p = pluck(root if q == 0 else root * 1.5, beat * 1.6, 1.0, 0.3)
                out[j:j + len(p)] += p * 0.9
            else:
                n = int(beat * 0.45 * SR); tt = np.arange(n) / SR
                s = sum(signal.sawtooth(2 * np.pi * f * tt * (1 + 0.003 * i)) for i, f in enumerate(ch))
                s = lp(s, 1600) * env_ad(n, 0.01, 0.3, 3) * (0.5 + 0.5 * np.sin(2 * np.pi * 6 * tt) ** 2)
                out[j:j + n] += s * 0.12
        if b % 8 >= 4:
            for e in range(2):
                f = mel[(b * 2 + e) % len(mel)]
                p = marimba_note(f, beat * 1.8, 0.5)
                j = int((b * 4 + e * 2) * beat * SR)
                out[j:j + len(p)] += p * 0.35
    out = out[: int(dur * SR)]
    return fade_edges(out, 0.02, 0.02)


# ---------------------------------------------------------------- matches Short

def scrape():
    """Wood dragged across stone: gritty rasp."""
    d = 0.55
    t = t_axis(d)
    x = bp(noise(d), 1200, 7000) * (0.6 + 0.4 * np.sin(2 * np.pi * 38 * t) ** 2)
    for p in RNG.integers(0, len(x) - 200, 90):
        x[p:p + 120] += hp(noisen(120), 3000) * env_ad(120, 0.0002, 0.003, 6) * RNG.uniform(0.3, 1.0)
    return fade_edges(x * np.sin(np.pi * t / d) ** 0.6, 0.01, 0.08)


def match_strike():
    """Match struck: short rasp, crackling flare, then a soft burning hiss."""
    d = 1.6
    t = t_axis(d)
    x = np.zeros(len(t))
    n = int(0.16 * SR)
    x[:n] += bp(noisen(n), 1500, 8000) * np.sin(np.pi * np.arange(n) / n) * 0.8
    j = int(0.14 * SR)
    m = len(t) - j
    tt = np.arange(m) / SR
    flare = (bp(noisen(m), 600, 6000) * env_ad(m, 0.01, 0.25, 4) * 1.3 + lp(noisen(m), 900) * env_ad(m, 0.02, 0.6, 3) * 0.8)
    for p in RNG.integers(0, int(0.3 * SR), 40):
        flare[p:p + 100] += hp(noisen(100), 2500) * env_ad(100, 0.0002, 0.003, 6) * RNG.uniform(0.3, 1.2)
    x[j:] += flare + bp(noisen(m), 2000, 9000) * 0.12 * np.exp(-tt * 1.2)
    return fade_edges(x, 0.003, 0.3)


def flint_strike():
    """Steel on flint: bright metallic clink with a few sparks."""
    d = 0.5
    t = t_axis(d)
    x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, a, k in ((3150, 1, 30), (5200, 0.6, 40), (7400, 0.4, 55)))
    x += bp(noise(d), 3000, 9000) * env_ad(len(t), 0.0003, 0.02, 7) * 1.2
    for p in RNG.integers(int(0.02 * SR), int(0.3 * SR), 12):
        x[p:p + 80] += hp(noisen(80), 4000) * env_ad(80, 0.0001, 0.002, 6) * 0.6
    return fade_edges(x, 0.0005, 0.05)


def clink():
    """Glass jar and spoon clink."""
    d = 0.8
    t = t_axis(d)
    x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, a, k in ((2380, 1, 9), (3920, 0.5, 12), (6110, 0.3, 16)))
    x2 = np.zeros(len(t)); j = int(0.16 * SR); x2[j:] = x[: len(t) - j] * 0.6
    return fade_edges(x + x2 + bp(noise(d), 3000, 8000) * env_ad(len(t), 0.0003, 0.01, 7) * 0.5, 0.0005, 0.1)


def wah():
    """Sad descending 'wah wah wah wahhh' on a muted brass tone."""
    notes = [(311.1, 0.3), (293.7, 0.3), (277.2, 0.3), (261.6, 1.0)]
    out = []
    for f, d in notes:
        t = t_axis(d)
        vib = 1 + (0.02 * np.sin(2 * np.pi * 6 * t) if d > 0.5 else 0)
        ph = 2 * np.pi * np.cumsum(f * vib) / SR
        s = sum(np.sin(k * ph) / k ** 0.8 for k in range(1, 9))
        wahf = 0.5 + 0.5 * np.sin(np.pi * np.clip(t / min(d, 0.3), 0, 1))
        s = lp(s, 900) * (0.4 + 0.6 * wahf) + bp(s, 900, 2400) * wahf * 0.6
        out.append(s * env_ad(len(t), 0.03, d, 1.5) * np.clip((d - t) / 0.06, 0, 1))
    return fade_edges(np.concatenate(out), 0.01, 0.2)


# ---------------------------------------------------------------- matcha Short

def koto_bed():
    """Playful koto/shamisen-style bed in the miyako-bushi scale (D Eb G A Bb), 104 bpm."""
    bpm = 104; beat = 60 / bpm; bars = 40
    dur = bars * 4 * beat
    out = np.zeros(int(dur * SR) + SR)
    F = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    scale = [62, 63, 67, 69, 70, 74, 75, 79]
    phrase = [5, 4, 3, 4, 2, 3, 0, None, 2, 3, 4, 6, 5, 4, 3, None,
              5, 6, 7, 6, 5, 3, 4, None, 3, 2, 0, 1, 0, None, None, None]
    cache = {}
    def P(m, d, br):
        k = (m, d, br)
        if k not in cache:
            cache[k] = pluck(F(m), d, 1.0, br)
        return cache[k]
    for b in range(bars):
        bs = b * 4 * beat
        # low drone pluck + fifth, shamisen-like on the off-beats
        for q in range(4):
            j = int((bs + q * beat) * SR)
            if q in (0, 2):
                x = P(38 if q == 0 else 45, beat * 1.6, 0.25) * 0.7
            else:
                x = P(50 + (7 if (b + q) % 2 else 0), 0.25, 0.9) * 0.22
            out[j:j + len(x)] += x[: len(out) - j]
        if b % 8 < 7:
            for e in range(8):
                idx = phrase[(b * 8 + e) % len(phrase)]
                if idx is None:
                    continue
                m = scale[idx]
                x = P(m, 0.9, 0.8) * (0.32 if e % 2 == 0 else 0.24)
                j = int((bs + e * beat / 2) * SR)
                out[j:j + len(x)] += x[: len(out) - j]
        # soft taiko on bar starts
        n = int(0.3 * SR); tt = np.arange(n) / SR
        dr = np.sin(2 * np.pi * (70 - 30 * tt) * tt) * np.exp(-tt * 14) * 0.5
        j = int(bs * SR); out[j:j + n] += dr
        for q in (1.5, 3.5):
            sl = int(0.05 * SR); j = int((bs + q * beat) * SR)
            out[j:j + sl] += hp(noisen(sl), 5000) * env_ad(sl, 0.001, 0.04, 5) * 0.06
    out = out[: int(dur * SR)]
    return fade_edges(out, 0.02, 0.02)


def rustle(dur=0.9):
    """Dry straw / reed mat being dragged."""
    t = t_axis(dur)
    x = bp(noise(dur), 1500, 9000)
    m = np.zeros(len(x))
    for p in RNG.integers(0, len(x) - 400, 160):
        m[p:p + 300] += env_ad(300, 0.0005, 0.006, 5) * RNG.uniform(0.3, 1.0)
    x = x * (0.25 + m) * np.sin(np.pi * t / dur) ** 0.7
    return fade_edges(x, 0.01, 0.1)


def sparkle():
    """Bright magical shimmer: rising chime cluster."""
    dur = 1.4; out = np.zeros(int(dur * SR))
    fs = [1567.98, 2093.0, 2349.3, 2637.0, 3135.96, 3520.0, 4186.0]
    for i, f in enumerate(fs):
        t0 = i * 0.07; j = int(t0 * SR); n = len(out) - j; tt = np.arange(n) / SR
        s = (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * f * 2.01 * tt)) * np.exp(-tt * 4) * np.clip(tt / 0.004, 0, 1)
        out[j:j + n] += s * 0.4
    return fade_edges(out, 0.002, 0.2)


def grind(dur=1.6):
    """Stone tea mill turning: low gritty rumble with a slow rotation pulse."""
    t = t_axis(dur)
    x = lp(noise(dur), 900) * 1.4 + bp(noise(dur), 1500, 4000) * 0.25
    x *= 0.6 + 0.4 * np.sin(2 * np.pi * 1.6 * t) ** 2
    return fade_edges(x, 0.05, 0.2)


def slurp():
    """A happy sip."""
    dur = 0.55; t = t_axis(dur)
    f = 600 + 900 * t / dur
    x = bp(noise(dur), 500, 3000) * (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR * 0.05) ** 2)
    return fade_edges(x * np.sin(np.pi * t / dur), 0.01, 0.05)


def koto_sting():
    """Quick koto glissando up the scale."""
    F = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    ms = [62, 63, 67, 69, 70, 74, 75, 79]
    out = np.zeros(int(1.6 * SR))
    for i, m in enumerate(ms):
        x = pluck(F(m), 1.2, 1.0, 0.8) * (0.5 + 0.06 * i)
        j = int(i * 0.045 * SR); out[j:j + len(x)] += x[: len(out) - j]
    return fade_edges(out, 0.002, 0.2)


# ---------------------------------------------------------------- trampoline Short

def calliope_note(freq, dur, amp=1.0):
    t = t_axis(dur)
    x = sum((0.6 / k) * np.sin(2 * np.pi * freq * k * t * (1 + 0.004 * np.sin(2 * np.pi * 5.5 * t))) for k in (1, 2, 3, 4))
    return x * np.clip(t / 0.015, 0, 1) * np.clip((dur - t) / 0.04, 0, 1) * amp


def circus_bed():
    """Bouncy circus waltz (3/4) with calliope melody, tuba oom-pah-pah, 168 bpm."""
    bpm = 168; beat = 60 / bpm; bars = 64
    dur = bars * 3 * beat
    out = np.zeros(int(dur * SR) + SR)
    F = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    prog = [(48, [64, 67, 72]), (43, [62, 65, 71]), (43, [62, 65, 71]), (48, [64, 67, 72]),
            (53, [65, 69, 72]), (48, [64, 67, 72]), (43, [62, 65, 71]), (48, [64, 67, 72])]
    mel = [76, 77, 79, 84, 83, 79, 77, 74, 76, 74, 72, 74, 76, 79, 81, 79, 77, 76, 74, 71, 72, 74, 76, 72]
    for b in range(bars):
        root, ch = prog[b % 8]
        bs = b * 3 * beat
        x = tuba(F(root), beat * 0.9, 0.6); j = int(bs * SR); out[j:j + len(x)] += x[: len(out) - j]
        for q in (1, 2):
            for m in ch:
                x = calliope_note(F(m), beat * 0.45, 0.05); j = int((bs + q * beat) * SR); out[j:j + len(x)] += x[: len(out) - j]
        if b % 16 < 14:
            for q in range(3):
                m = mel[(b * 3 + q) % len(mel)]
                x = calliope_note(F(m), beat * 0.9, 0.14); j = int((bs + q * beat) * SR); out[j:j + len(x)] += x[: len(out) - j]
    out = out[: int(dur * SR)]
    return fade_edges(out, 0.02, 0.02)


def shutter():
    """Old flash camera: pop + click + whine."""
    d = 0.6; t = t_axis(d)
    pop = hp(noise(d), 1500) * np.exp(-t * 60) * 0.9
    click = np.zeros(len(t)); n = int(0.004 * SR); j = int(0.05 * SR); click[j:j + n] = hp(noisen(n), 3000)
    whine = np.sin(2 * np.pi * (2500 + 3000 * t / d) * t) * 0.08 * np.clip((t - 0.1) / 0.05, 0, 1)
    return fade_edges(pop + click * 0.8 + whine, 0.001, 0.1)


def spring():
    """Metal spring twang."""
    d = 0.8; t = t_axis(d)
    f = 420 * (1 + 0.25 * np.exp(-t * 8))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (1 + 0.5 * np.sin(2 * np.pi * 31 * t)) * np.exp(-t * 6)
    x += 0.4 * np.sin(2 * np.pi * np.cumsum(f * 2.7) / SR) * np.exp(-t * 10)
    return fade_edges(x, 0.002, 0.1)


def bounce():
    """Canvas trampoline bounce: soft low thump with a springy wobble."""
    d = 0.5; t = t_axis(d)
    f = 70 + 90 * np.exp(-t * 12)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) + lp(noise(d), 600) * np.exp(-t * 25) * 0.5
    return fade_edges(x, 0.002, 0.08)


def drumroll(dur=1.6):
    t = t_axis(dur)
    x = np.zeros(len(t)); step = int(SR / 22)
    for j in range(0, len(t) - 800, step):
        n = 800; x[j:j + n] += bp(noisen(n), 300, 5000) * env_ad(n, 0.0005, 0.02, 5) * (0.5 + 0.5 * j / len(t))
    return fade_edges(x, 0.01, 0.05)


# ------------------------------------------------------------------ chainsaw Short
def harpsi(freq, dur, amp=1.0):
    """Bright plucked harpsichord-ish note."""
    t = t_axis(dur)
    x = sum((1.0 / k ** 0.8) * np.sin(2 * np.pi * freq * k * t) * np.exp(-t * (3 + 2.2 * k)) for k in range(1, 9))
    return x * np.clip(t / 0.002, 0, 1) * np.clip((dur - t) / 0.03, 0, 1) * amp


def baroque_bed():
    """Playful mock-baroque bed: harpsichord arpeggios + walking bass in D minor/F major, 116 bpm."""
    bpm = 116; beat = 60 / bpm; bars = 40
    dur = bars * 4 * beat
    out = np.zeros(int(dur * SR) + SR)
    F = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    prog = [(38, [62, 65, 69]), (45, [61, 64, 69]), (38, [62, 65, 69]), (43, [62, 67, 70]),
            (41, [60, 65, 69]), (36, [60, 64, 67]), (41, [60, 65, 69]), (45, [61, 64, 67])]
    for b in range(bars):
        root, ch = prog[b % 8]
        bs = b * 4 * beat
        for q in range(4):
            m = root + [0, 7, 12, 7][q]
            x = harpsi(F(m), beat * 0.9, 0.42); j = int((bs + q * beat) * SR); out[j:j + len(x)] += x[: len(out) - j]
        if b % 8 < 7:
            pat = [0, 1, 2, 1, 2, 1, 0, 1, 2, 1, 2, 1, 0, 1, 2, 1]
            for e in range(16):
                m = ch[pat[e]] + (12 if (e // 4) % 2 and b % 2 else 0)
                x = harpsi(F(m), beat * 0.45, 0.16 if e % 4 else 0.22); j = int((bs + e * beat / 4) * SR); out[j:j + len(x)] += x[: len(out) - j]
    out = out[: int(dur * SR)]
    return fade_edges(out, 0.02, 0.02)


def chainsaw(dur=2.2):
    """Two-stroke chainsaw: rev up, buzz, rev down."""
    t = t_axis(dur)
    rev = 0.35 + 0.65 * np.clip(t / 0.35, 0, 1) * np.clip((dur - t) / 0.5, 0.25, 1)
    f0 = 35 + 95 * rev + 6 * np.sin(2 * np.pi * 9 * t)
    ph = 2 * np.pi * np.cumsum(f0) / SR
    saw = signal.sawtooth(ph) * 0.6 + signal.square(ph * 2, 0.3) * 0.25
    chain = bp(noise(dur), 1800, 6000) * 0.35 * rev
    x = lp(saw, 2200) + chain
    x *= (0.7 + 0.3 * np.sin(ph * 0.5) ** 2)
    return fade_edges(x, 0.01, 0.15)


def crank():
    """Hand crank: three wooden-ratchet click bursts."""
    d = 0.9; out = np.zeros(int(d * SR))
    for k in range(9):
        n = int(0.012 * SR); j = int(k * 0.095 * SR)
        out[j:j + n] += bp(noisen(n), 1500, 6000) * env_ad(n, 0.0005, 0.01, 4) * (0.6 + 0.4 * (k % 3 == 0))
    return fade_edges(out, 0.001, 0.05)


def chisel():
    """Tiny knife tink on brick."""
    d = 0.35; t = t_axis(d)
    x = np.sin(2 * np.pi * 3100 * t) * np.exp(-t * 40) * 0.5 + hp(noise(d), 3000) * np.exp(-t * 80) * 0.6
    return fade_edges(x, 0.001, 0.05)


def crumble():
    """Bricks / mortar crumbling."""
    d = 1.0; t = t_axis(d); out = lp(noise(d), 1400) * np.exp(-t * 4) * 0.3
    for k in range(14):
        n = int(0.03 * SR); j = int(RNG.uniform(0, 0.7) * SR)
        out[j:j + n] += bp(noisen(n), 300, 2500) * env_ad(n, 0.001, 0.02, 4) * RNG.uniform(0.3, 0.9)
    return fade_edges(out, 0.002, 0.1)


def drawer():
    """Wooden drawer slides shut with a thunk."""
    d = 0.9; t = t_axis(d)
    slide = bp(noise(d), 200, 1500) * np.clip(t / 0.05, 0, 1) * np.clip((0.55 - t) / 0.05, 0, 1) * 0.4
    th = np.sin(2 * np.pi * (90 - 40 * np.clip(t - 0.55, 0, 1)) * t) * np.exp(-np.clip(t - 0.55, 0, None) * 18) * (t > 0.55)
    return fade_edges(slide + th * 0.9, 0.002, 0.08)


def scratch():
    """Record scratch for a fake-out."""
    d = 0.45; t = t_axis(d)
    f = 900 + 1400 * np.sin(2 * np.pi * 2.2 * t) ** 2
    x = bp(noise(d), 600, 5000) * 0.6 + np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25
    return fade_edges(x * np.exp(-t * 3), 0.002, 0.06)


def flap():
    """Big bird wing flaps."""
    d = 0.8; out = np.zeros(int(d * SR))
    for k in range(4):
        n = int(0.12 * SR); j = int(k * 0.18 * SR)
        out[j:j + n] += lp(noisen(n), 900) * env_ad(n, 0.02, 0.09, 3)
    return fade_edges(out, 0.002, 0.05)


# ------------------------------------------------------------------ smiley Short
def organ(freq, dur, amp=1.0):
    """Warm 60s combo-organ note with a little vibrato."""
    t = t_axis(dur)
    v = 1 + 0.003 * np.sin(2 * np.pi * 6 * t)
    x = sum(a * np.sin(2 * np.pi * freq * k * t * v) for k, a in ((1, 1.0), (2, 0.5), (3, 0.3), (4, 0.18), (6, 0.08)))
    return x * np.clip(t / 0.01, 0, 1) * np.clip((dur - t) / 0.03, 0, 1) * amp


def pluck_bass(freq, dur, amp=1.0):
    t = t_axis(dur)
    x = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 2 * t)
    return x * np.exp(-t * 4) * np.clip(t / 0.004, 0, 1) * np.clip((dur - t) / 0.03, 0, 1) * amp


def sunny_bed():
    """Sunny 60s pop bed: organ off-beat chords, bouncy bass, light snare + shaker, I-vi-IV-V in C, 118 bpm."""
    bpm = 118; beat = 60 / bpm; bars = 44
    dur = bars * 4 * beat
    out = np.zeros(int(dur * SR) + SR)
    F = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    prog = [(36, [60, 64, 67]), (45, [60, 64, 69]), (41, [60, 65, 69]), (43, [59, 62, 67])]
    mel = [76, 79, 81, 79, 76, 74, 72, 74, 76, 76, 74, 72, 74, 76, 79, 76]
    for b in range(bars):
        root, ch = prog[(b // 2) % 4]
        bs = b * 4 * beat
        for q, off in enumerate([0, 7, 12, 7]):
            x = pluck_bass(F(root + off), beat * 0.8, 0.5); j = int((bs + q * beat) * SR); out[j:j + len(x)] += x[: len(out) - j]
        for q in range(4):
            for m in ch:
                x = organ(F(m), beat * 0.35, 0.05); j = int((bs + (q + 0.5) * beat) * SR); out[j:j + len(x)] += x[: len(out) - j]
        for q in (1, 3):
            n = int(0.12 * SR); x = bp(noisen(n), 1500, 7000) * env_ad(n, 0.001, 0.08, 6) * 0.22; j = int((bs + q * beat) * SR); out[j:j + n] += x[: len(out) - j]
        for e in range(8):
            n = int(0.05 * SR); x = hp(noisen(n), 6000) * env_ad(n, 0.002, 0.04, 5) * (0.06 if e % 2 else 0.035); j = int((bs + e * beat / 2) * SR); out[j:j + n] += x[: len(out) - j]
        if b % 8 >= 2 and b % 8 < 7:
            for q in range(4):
                m = mel[(b * 4 + q) % len(mel)]
                x = organ(F(m), beat * 0.85, 0.07); j = int((bs + q * beat) * SR); out[j:j + len(x)] += x[: len(out) - j]
    out = out[: int(dur * SR)]
    return fade_edges(out, 0.02, 0.02)


def kaching():
    """Cash register: drawer clunk + bright bell."""
    d = 1.0; t = t_axis(d)
    clunk = lp(noise(d), 500) * np.exp(-t * 30) * 0.8
    bell = sum(a * np.sin(2 * np.pi * f * t) for f, a in ((2093, 0.6), (2637, 0.4), (4186, 0.2))) * np.exp(-(t - 0.08).clip(0) * 5) * (t > 0.08)
    return fade_edges(clunk + bell * 0.7, 0.002, 0.1)


def marker():
    """Felt-pen squeak on paper: short rising squeaks."""
    d = 0.8; t = t_axis(d)
    f = 1800 + 900 * np.sin(2 * np.pi * 2.5 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25 + bp(noise(d), 2000, 6000) * 0.3
    gate = (np.sin(2 * np.pi * 3.7 * t) > -0.2).astype(float)
    return fade_edges(lp(gate, 60) * x, 0.01, 0.08)


def radio_crackle(dur=1.0):
    """Radio squelch: static burst with crackle, band-limited like a comms channel."""
    t = t_axis(dur); n = len(t)
    st = bp(noise(dur), 500, 4000) * (0.35 + 0.25 * np.abs(np.sin(2 * np.pi * 7 * t)))
    cr = np.zeros(n)
    for _ in range(40):
        j = RNG.integers(0, n - 200); cr[j:j + 60] += RNG.standard_normal(60) * RNG.uniform(0.4, 1.0)
    x = (st + bp(cr, 800, 6000)) * np.minimum(1, t / 0.01) * np.exp(-((t / dur) ** 4) * 3)
    return fade_edges(x, 0.003, 0.15)


def quindar():
    """NASA Quindar tone: 2525 Hz beep, 250 ms."""
    t = t_axis(0.26)
    return fade_edges(np.sin(2 * np.pi * 2525 * t) * 0.6, 0.004, 0.01)


def alarm(dur=1.6):
    """Master-alarm style beeping: square-ish 900 Hz pulses."""
    t = t_axis(dur)
    tone = np.tanh(4 * np.sin(2 * np.pi * 880 * t)) * 0.35
    gate = (np.sin(2 * np.pi * 4 * t) > 0).astype(float)
    return fade_edges(lp(gate, 200) * tone, 0.005, 0.1)


def jingle_hit(amp=1.0):
    """One shake of a cluster of tiny sleigh bells."""
    d = 0.5; t = t_axis(d); x = np.zeros(len(t))
    for _ in range(9):
        f = RNG.uniform(3800, 7600); off = RNG.uniform(0, 0.03)
        x += np.sin(2 * np.pi * f * (t - off)) * np.exp(-(t - off).clip(0) * RNG.uniform(14, 24)) * (t > off) * RNG.uniform(0.3, 1)
    x += hp(noise(d), 5000) * np.exp(-t * 30) * 0.4
    return x * amp


def sleigh_bells(dur=2.6, rate=6.0):
    out = np.zeros(int((dur + 0.6) * SR)); k = 0
    while k / rate < dur:
        x = jingle_hit(0.6 + 0.4 * (k % 2 == 0)); j = int(k / rate * SR); out[j:j + len(x)] += x[: len(out) - j]; k += 1
    return fade_edges(out, 0.005, 0.3)


def harmonica_note(freq, dur, amp=1.0):
    t = t_axis(dur)
    vib = 1 + 0.004 * np.sin(2 * np.pi * 5.5 * t)
    ph = 2 * np.pi * np.cumsum(freq * vib) / SR
    x = sum(a * np.sin(k * ph) for k, a in ((1, 1.0), (2, 0.55), (3, 0.45), (4, 0.2), (5, 0.12)))
    x = np.tanh(1.6 * x) + bp(noise(dur), freq, freq * 3) * 0.05
    env = np.minimum(1, t / 0.03) * np.minimum(1, (dur - t) / 0.05).clip(0)
    return x * env * amp


def harmonica_jingle():
    """'Jingle Bells' chorus phrase on a reedy harmonica with sleigh bells on the beat (public-domain tune)."""
    F = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    E, G, C, D, Fh = 76, 79, 72, 74, 77
    q = 0.24
    mel = [(E, 1), (E, 1), (E, 2), (E, 1), (E, 1), (E, 2), (E, 1), (G, 1), (C, 1.5), (D, 0.5), (E, 4)]
    total = sum(b for _, b in mel) * q
    out = np.zeros(int((total + 1.2) * SR)); tt = 0.0
    for m, b in mel:
        x = harmonica_note(F(m), b * q * 0.92, 0.5); j = int(tt * SR); out[j:j + len(x)] += x[: len(out) - j]; tt += b * q
    k = 0
    while k * q < total:
        x = jingle_hit(0.45 if k % 2 else 0.7); j = int(k * q * SR); out[j:j + len(x)] += x[: len(out) - j]; k += 1
    return fade_edges(out, 0.005, 0.4)


def rocket_rumble(dur=3.0):
    t = t_axis(dur)
    x = lp(noise(dur), 180) * 1.0 + bp(noise(dur), 300, 1200) * 0.25
    return fade_edges(x * np.minimum(1, t / 0.4) * np.exp(-((t / dur) ** 3) * 2), 0.01, 0.5)


def space_bed():
    """60s space-age bed: soft detuned pad, slow pulse bass, twinkling vibraphone arpeggio, D minor, 92 bpm."""
    bpm = 92; beat = 60 / bpm; bars = 34
    dur = bars * 4 * beat
    out = np.zeros(int(dur * SR) + SR)
    F = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    prog = [(38, [62, 65, 69]), (34, [62, 65, 70]), (36, [60, 64, 67]), (33, [61, 64, 69])]
    for b in range(bars):
        root, ch = prog[b % 4]
        bs = b * 4 * beat; L = 4 * beat
        t = t_axis(L)
        pad = sum(np.sin(2 * np.pi * F(m) * dt * t) for m in ch for dt in (0.997, 1.003)) * 0.03
        pad *= np.minimum(1, t / 0.6) * np.minimum(1, (L - t) / 0.6)
        j = int(bs * SR); out[j:j + len(pad)] += pad[: len(out) - j]
        for qn in range(4):
            tb = t_axis(beat * 0.9)
            x = np.sin(2 * np.pi * F(root) * tb) * np.exp(-tb * 4) * 0.22
            j = int((bs + qn * beat) * SR); out[j:j + len(x)] += x[: len(out) - j]
        arp = ch + [ch[1] + 12, ch[2] + 12, ch[1] + 12]
        for e in range(8):
            if (b + e) % 3 == 2: continue
            tb = t_axis(1.0); fq = F(arp[e % len(arp)] + 12)
            x = (np.sin(2 * np.pi * fq * tb) + 0.25 * np.sin(2 * np.pi * fq * 4 * tb)) * np.exp(-tb * 3.5) * (1 + 0.3 * np.sin(2 * np.pi * 6 * tb)) * 0.05
            j = int((bs + e * beat / 2) * SR); out[j:j + len(x)] += x[: len(out) - j]
    out = out[: int(dur * SR)]
    return fade_edges(out, 0.02, 0.02)


def phone_ring(rings=2):
    """1950s bell telephone: two clappered bells struck at ~20 Hz, 2 s on / gap."""
    on = 1.0; gap = 0.35; dur = rings * (on + gap)
    t = t_axis(dur); out = np.zeros(len(t))
    for r in range(rings):
        t0 = r * (on + gap)
        for k in range(int(on * 20)):
            ts = t0 + k / 20; j = int(ts * SR); tb = t_axis(0.12)
            f1, f2 = (1040, 1420) if k % 2 else (1060, 1390)
            x = (np.sin(2 * np.pi * f1 * tb) + 0.7 * np.sin(2 * np.pi * f2 * tb) + 0.3 * np.sin(2 * np.pi * f1 * 2.76 * tb)) * np.exp(-tb * 28)
            out[j:j + len(x)] += x[: len(out) - j]
    return fade_edges(np.tanh(out * 0.8), 0.003, 0.08)


def radar_ping():
    """Radar/sonar style ping with a soft echo tail."""
    d = 1.4; t = t_axis(d)
    x = np.sin(2 * np.pi * 1180 * t) * np.exp(-t * 5) * 0.7
    e = np.zeros(len(t)); j = int(0.32 * SR); e[j:] = x[: len(t) - j] * 0.35
    return fade_edges(x + e + bp(noise(d), 1000, 1400) * np.exp(-t * 9) * 0.05, 0.002, 0.2)


def xmas_bed():
    """Cosy 50s Christmas bed: swung celesta melody, walking pizzicato bass, brushed sleigh-bell shuffle. G major, 112 bpm."""
    bpm = 112; beat = 60 / bpm; bars = 30
    dur = bars * 4 * beat
    out = np.zeros(int(dur * SR) + SR)
    F = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    prog = [(43, [67, 71, 74]), (40, [64, 67, 71]), (45, [69, 72, 76]), (38, [66, 69, 72])]
    walk = [0, 4, 7, 9]
    for b in range(bars):
        root, ch = prog[b % 4]
        bs = b * 4 * beat
        for qn in range(4):
            tb = t_axis(beat * 0.8); fq = F(root + walk[qn])
            x = (np.sin(2 * np.pi * fq * tb) + 0.3 * np.sin(4 * np.pi * fq * tb)) * np.exp(-tb * 7) * 0.26
            j = int((bs + qn * beat) * SR); out[j:j + len(x)] += x[: len(out) - j]
            h = jingle_hit(0.10 if qn % 2 == 0 else 0.16); j2 = int((bs + qn * beat + beat * 0.66) * SR); out[j2:j2 + len(h)] += h[: len(out) - j2]
        mel = [ch[2] + 12, ch[1] + 12, ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[2] + 14, ch[2] + 12, None] if b % 2 == 0 else [ch[0] + 12, None, ch[1] + 12, ch[2] + 12, ch[1] + 12, None, ch[0] + 12, None]
        for e, m in enumerate(mel):
            if m is None: continue
            tb = t_axis(0.9); fq = F(m)
            x = (np.sin(2 * np.pi * fq * tb) + 0.4 * np.sin(2 * np.pi * fq * 3.01 * tb) + 0.15 * np.sin(2 * np.pi * fq * 5.4 * tb)) * np.exp(-tb * 4.5) * 0.07
            sw = beat * (0.0 if e % 2 == 0 else 0.62) + (e // 2) * beat
            j = int((bs + sw) * SR); out[j:j + len(x)] += x[: len(out) - j]
    out = out[: int(dur * SR)]
    return fade_edges(out, 0.02, 0.02)


def frost():
    """Ice crystallising: a bright glassy shimmer of tiny cracks rising in density."""
    d = 1.2; t = t_axis(d); out = np.zeros(len(t))
    for k in range(70):
        ts = (k / 70) ** 0.7 * d * 0.85; j = int(ts * SR); tb = t_axis(0.06)
        f = RNG.uniform(3000, 9000)
        x = np.sin(2 * np.pi * f * tb) * np.exp(-tb * 90) * RNG.uniform(0.3, 1.0)
        out[j:j + len(x)] += x[: len(out) - j]
    out += hp(noise(d), 6000) * np.minimum(1, t / 0.3) * np.exp(-((t / d) ** 2) * 3) * 0.15
    return fade_edges(out, 0.005, 0.15)


def fan_whir(dur=2.0):
    """Small 1920s electric desk fan: motor hum plus blade chop."""
    t = t_axis(dur)
    hum = np.sin(2 * np.pi * 120 * t) * 0.3 + np.sin(2 * np.pi * 240 * t) * 0.15
    chop = bp(noise(dur), 300, 2000) * (0.6 + 0.4 * np.sin(2 * np.pi * 28 * t))
    return fade_edges((hum + chop * 0.6) * np.minimum(1, t / 0.25), 0.01, 0.3)


def footsteps_run(dur=1.6, rate=7.0):
    """Fast sneaker footsteps slapping a corridor floor."""
    out = np.zeros(int(SR * dur)); n = int(dur * rate)
    for k in range(n):
        j = int((k / rate + RNG.uniform(-0.01, 0.01)) * SR); m = int(0.09 * SR); tb = t_axis(0.09)
        x = (lp(noisen(m), 1200) * 0.8 + np.sin(2 * np.pi * 90 * tb) * 0.6) * np.exp(-tb * 55) * RNG.uniform(0.7, 1.0)
        j = max(0, j); L = min(m, len(out) - j)
        if L > 0: out[j:j + L] += x[:L]
    return fade_edges(out, 0.005, 0.1)


def coffee_pour(dur=1.4):
    """Hot coffee glugging into a glass pot / mug."""
    t = t_axis(dur)
    stream = bp(noise(dur), 400, 2600) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t + 2 * np.sin(2 * np.pi * 1.3 * t)))
    glug = np.zeros(len(t))
    for k in range(int(dur * 6)):
        j = int(RNG.uniform(0, dur - 0.1) * SR); tb = t_axis(0.08); f = RNG.uniform(300, 700)
        x = np.sin(2 * np.pi * (f + 900 * tb) * tb) * np.exp(-tb * 40); glug[j:j + len(x)] += x[: len(glug) - j] * 0.5
    return fade_edges((stream * 0.6 + glug) * np.minimum(1, t / 0.08), 0.01, 0.3)


def keyboard(dur=1.2, rate=11.0):
    """Clacky early-90s keyboard typing."""
    out = np.zeros(int(SR * dur)); n = int(dur * rate)
    for k in range(n):
        j = int((k / rate + RNG.uniform(-0.03, 0.03)) * SR); m = int(0.04 * SR); tb = t_axis(0.04)
        x = hp(noisen(m), 1800) * np.exp(-tb * 160) + np.sin(2 * np.pi * RNG.uniform(1800, 2600) * tb) * np.exp(-tb * 200) * 0.4
        j = max(0, j); L = min(m, len(out) - j)
        if L > 0: out[j:j + L] += x[:L] * RNG.uniform(0.5, 1.0)
    return fade_edges(out, 0.005, 0.05)


def crt_on():
    """Old CRT monitor powering on: a thunk, a high whine and a static fizz settling."""
    d = 1.1; t = t_axis(d)
    thunk = np.sin(2 * np.pi * 70 * t) * np.exp(-t * 18)
    whine = np.sin(2 * np.pi * 15700 * t) * 0.08 * np.minimum(1, t / 0.05) + np.sin(2 * np.pi * (2000 - 1200 * np.minimum(1, t / 0.4)) * t) * 0.15 * np.exp(-t * 4)
    fizz = bp(noise(d), 2000, 8000) * np.exp(-t * 5) * 0.5
    return fade_edges(thunk + whine + fizz, 0.002, 0.2)


def computer_beep():
    """Two-tone 90s computer beep."""
    tb = t_axis(0.22); a = np.sin(2 * np.pi * 1320 * tb) * (tb < 0.1) + np.sin(2 * np.pi * 1760 * tb) * (tb >= 0.11)
    return fade_edges(np.sign(a) * 0.3 + a * 0.3, 0.003, 0.02)


def hacksaw(dur=1.6, rate=4.0):
    """Hacksaw strokes rasping through a steel cylinder."""
    t = t_axis(dur); ph = (t * rate) % 1.0
    stroke = np.sin(np.pi * ph) ** 0.6
    teeth = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * (180 + 60 * np.sin(np.pi * ph)) * t))
    x = bp(noise(dur), 1800, 7000) * stroke * (0.55 + 0.45 * teeth)
    ring = np.sin(2 * np.pi * 3100 * t) * 0.08 * stroke
    return fade_edges(x + ring, 0.01, 0.15)


def metal_split(dur=0.9):
    """Steel tank tearing open: a sharp crack, a hollow clang and a dull ring."""
    t = t_axis(dur)
    crack = hp(noise(dur), 1500) * np.exp(-t * 60)
    clang = sum(np.sin(2 * np.pi * f * t) * a for f, a in ((420, 0.5), (1130, 0.3), (2270, 0.15))) * np.exp(-t * 5)
    return fade_edges(crack * 0.8 + clang * 0.7, 0.002, 0.2)


def bark(dur=0.5):
    """Two quick small-dog barks."""
    out = np.zeros(int(SR * dur))
    for k, t0 in enumerate((0.0, 0.22)):
        tb = t_axis(0.16); f0 = 520 + 80 * k
        v = np.sin(2 * np.pi * (f0 * tb - 900 * tb * tb)) + 0.5 * np.sin(4 * np.pi * (f0 * tb - 900 * tb * tb))
        x = (v * 0.7 + bp(noise(0.16), 700, 3000) * 0.5) * np.exp(-tb * 18) * np.minimum(1, tb / 0.008)
        j = int(t0 * SR); out[j:j + len(x)] += x[: len(out) - j]
    return fade_edges(out, 0.002, 0.05)


def crickets(dur=2.0):
    """Night-quiet crickets: the sound of nobody buying."""
    t = t_axis(dur); out = np.zeros(len(t))
    for k in range(int(dur * 2.2)):
        j = int((k / 2.2 + RNG.uniform(0, 0.05)) * SR); tb = t_axis(0.18)
        x = np.sin(2 * np.pi * 4300 * tb) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 30 * tb))) * np.exp(-((tb - 0.09) / 0.06) ** 2)
        out[j:j + len(x)] += x[: len(out) - j]
    return fade_edges(out * 0.6, 0.05, 0.3)


def main():
    sfx = {
        "thwump": thwump(), "flame_whoosh": flame_whoosh(), "fire_crackle": fire_crackle(),
        "ember_pop": ember_pop(), "blow": blow(), "rub_sticks": rub_sticks(), "carve": carve(),
        "hiss_rise": hiss_rise(), "soft_whoosh": soft_whoosh(), "pop": pop(),
        "engine_roar": engine_roar(), "rain": rain(), "jungle": jungle(),
        # elevator Short
        "elevator_ding": elevator_ding(), "bell_ding": bell_ding(), "door_slide": door_slide(),
        "time_whoosh": time_whoosh(), "street": street(), "rope_snap": rope_snap(), "crash": crash(),
        "hammer": hammer(), "crowd_murmur": crowd_murmur(), "ratchet": ratchet(), "shing": shing(),
        "axe_chop": axe_chop(), "gasp": gasp(), "clank": clank(), "drop_whoosh": drop_whoosh(),
        "cheer": cheer(), "boing": boing(), "build_rise": build_rise(), "cable_hum": cable_hum(),
        "cable_snap": cable_snap(), "heartbeat": heartbeat(), "rope_creak": rope_creak(), "cut_whoosh": cut_whoosh(),
        "end_sting": end_sting(),
        # Nobel long-form
        "boom": boom(), "paper": paper(), "stamp": stamp(), "typewriter": typewriter(), "press": press(),
        "scribble": scribble(), "tick": tick(), "applause": applause(), "gavel": gavel(), "fuse": fuse(),
        "water": water(), "wind": wind(), "coins": coins(), "trot": trot(), "train": train(),
        "rock_crack": rock_crack(), "drip": drip(), "ship_horn": ship_horn(),
        # doughnut Short
        "sizzle": sizzle(), "waves": waves(), "munch": munch(), "squish": squish(), "groan": groan(),
        "tin_punch": tin_punch(), "seagull": seagull(),
        # matches Short
        "scrape": scrape(), "match_strike": match_strike(), "flint_strike": flint_strike(), "clink": clink(), "wah": wah(),
    }
    for name, x in sfx.items():
        save(os.path.join(ROOT, "sfx", name + ".wav"), x)
    save(os.path.join(ROOT, "music", "curious_marimba.wav"), music_bed(), peak=0.8)
    save(os.path.join(ROOT, "music", "oldtime_pizz.wav"), oldtime_bed(), peak=0.8)
    save(os.path.join(ROOT, "music", "story_minor.wav"), story_bed(), peak=0.8)
    save(os.path.join(ROOT, "music", "shanty.wav"), shanty_bed(), peak=0.8)
    # matcha Short (generated after the older beds so their random streams stay unchanged)
    for name, x in {"rustle": rustle(), "sparkle": sparkle(), "grind": grind(), "slurp": slurp(), "koto_sting": koto_sting()}.items():
        save(os.path.join(ROOT, "sfx", name + ".wav"), x)
    save(os.path.join(ROOT, "music", "koto.wav"), koto_bed(), peak=0.8)
    # trampoline Short
    for name, x in {"shutter": shutter(), "spring": spring(), "bounce": bounce(), "drumroll": drumroll()}.items():
        save(os.path.join(ROOT, "sfx", name + ".wav"), x)
    save(os.path.join(ROOT, "music", "circus.wav"), circus_bed(), peak=0.8)
    # chainsaw Short
    for name, x in {"chainsaw": chainsaw(), "crank": crank(), "chisel": chisel(), "crumble": crumble(),
                    "drawer": drawer(), "scratch": scratch(), "flap": flap()}.items():
        save(os.path.join(ROOT, "sfx", name + ".wav"), x)
    save(os.path.join(ROOT, "music", "baroque.wav"), baroque_bed(), peak=0.8)
    # smiley Short
    for name, x in {"kaching": kaching(), "marker": marker()}.items():
        save(os.path.join(ROOT, "sfx", name + ".wav"), x)
    save(os.path.join(ROOT, "music", "sunny.wav"), sunny_bed(), peak=0.8)
    # Gemini 6 "Jingle Bells" Short
    for name, x in {"radio_crackle": radio_crackle(), "quindar": quindar(), "alarm": alarm(), "sleigh_bells": sleigh_bells(),
                    "harmonica_jingle": harmonica_jingle(), "rocket_rumble": rocket_rumble()}.items():
        save(os.path.join(ROOT, "sfx", name + ".wav"), x)
    save(os.path.join(ROOT, "music", "space.wav"), space_bed(), peak=0.8)
    # NORAD Santa-misprint Short
    for name, x in {"phone_ring": phone_ring(), "radar_ping": radar_ping()}.items():
        save(os.path.join(ROOT, "sfx", name + ".wav"), x)
    save(os.path.join(ROOT, "music", "xmas.wav"), xmas_bed(), peak=0.8)
    # frozen-food Short
    for name, x in {"frost": frost(), "fan_whir": fan_whir()}.items():
        save(os.path.join(ROOT, "sfx", name + ".wav"), x)
    # webcam / coffee-pot Short
    for name, x in {"footsteps_run": footsteps_run(), "coffee_pour": coffee_pour(), "keyboard": keyboard(), "crt_on": crt_on(), "computer_beep": computer_beep()}.items():
        save(os.path.join(ROOT, "sfx", name + ".wav"), x)
    # teflon / nonstick-pan Short
    for name, x in {"hacksaw": hacksaw(), "metal_split": metal_split()}.items():
        save(os.path.join(ROOT, "sfx", name + ".wav"), x)
    # pet-rock Short
    for name, x in {"bark": bark(), "crickets": crickets()}.items():
        save(os.path.join(ROOT, "sfx", name + ".wav"), x)
    # karaoke Short: the "backing tape" that kicks in (a bright bed, played as a cue)
    save(os.path.join(ROOT, "sfx", "karaoke_backing.wav"), sunny_bed(), peak=0.8)
    print("assets written to", os.path.abspath(ROOT))


if __name__ == "__main__":
    main()
