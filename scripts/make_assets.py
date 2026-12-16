"""Synthesize the music bed, ambience beds and action SFX used by the fire piston Short.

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
    return np.arange(int(dur * SR)) / SR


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


def main():
    sfx = {
        "thwump": thwump(), "flame_whoosh": flame_whoosh(), "fire_crackle": fire_crackle(),
        "ember_pop": ember_pop(), "blow": blow(), "rub_sticks": rub_sticks(), "carve": carve(),
        "hiss_rise": hiss_rise(), "soft_whoosh": soft_whoosh(), "pop": pop(),
        "engine_roar": engine_roar(), "rain": rain(), "jungle": jungle(),
    }
    for name, x in sfx.items():
        save(os.path.join(ROOT, "sfx", name + ".wav"), x)
    save(os.path.join(ROOT, "music", "curious_marimba.wav"), music_bed(), peak=0.8)
    print("assets written to", os.path.abspath(ROOT))


if __name__ == "__main__":
    main()
