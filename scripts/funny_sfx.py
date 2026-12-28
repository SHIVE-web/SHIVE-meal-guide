"""Cartoon SFX for the cute-style Shorts: squeaks, slide whistles, a meow, a clown honk, a bonk, a zip, a ta-da."""
import os
import numpy as np
from make_assets import SR, ROOT, save, t_axis, noise, bp, lp, hp, env_ad, fade_edges


def tone(f, amps=(1, 0.3, 0.12)):
    ph = 2 * np.pi * np.cumsum(f) / SR
    return sum(a * np.sin((k + 1) * ph) for k, a in enumerate(amps))


def squeak():
    t = t_axis(0.22); f = 1800 + 1600 * (t / 0.22) ** 0.6 + 120 * np.sin(2 * np.pi * 30 * t)
    return fade_edges(tone(f, (1, 0.2)) * env_ad(len(t), 0.01, 0.2, 3), 0.002, 0.04)


def slide(up=True, d=0.55):
    t = t_axis(d); u = t / d; f = (500 + 1500 * u ** 1.4) if up else (2000 - 1600 * u ** 0.8)
    f = f * (1 + 0.02 * np.sin(2 * np.pi * 7 * t))
    x = tone(f, (1, 0.15)) + 0.05 * bp(noise(d), 1500, 4000)
    return fade_edges(x * np.minimum(1, t / 0.03), 0.005, 0.08)


def meow():
    d = 0.7; t = t_axis(d); u = t / d
    f0 = 520 + 260 * np.sin(np.pi * u) - 120 * u
    src = np.sign(np.sin(2 * np.pi * np.cumsum(f0) / SR)) * 0.6 + tone(f0, (1, 0.5, 0.3, 0.2))
    f1 = 700 + 900 * np.sin(np.pi * np.clip(u * 1.3, 0, 1))
    x = sum(bp(src, max(100, fc * 0.8), fc * 1.25) for fc in (float(np.mean(f1)), 2600.0))
    return fade_edges(x * np.sin(np.pi * u) ** 0.7, 0.01, 0.1)


def honk():
    d = 0.35; t = t_axis(d); f = 330 * (1 + 0.03 * np.sin(2 * np.pi * 9 * t))
    x = np.tanh(3 * tone(f, (1, 0.8, 0.6, 0.4, 0.3)))
    return fade_edges(bp(x, 200, 3500) * env_ad(len(t), 0.01, 0.33, 1.5), 0.005, 0.05)


def bonk():
    d = 0.4; t = t_axis(d); f = 420 * np.exp(-t * 4) + 160
    x = tone(f, (1, 0.4)) * env_ad(len(t), 0.001, 0.3, 6) + hp(noise(d), 2000) * env_ad(len(t), 0.0005, 0.02, 8) * 0.6
    return fade_edges(x, 0.0005, 0.05)


def zip_():
    d = 0.25; t = t_axis(d); f = 300 + 3000 * (t / d) ** 2
    x = bp(noise(d), 800, 6000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * np.cumsum(f / 20) / SR)))
    return fade_edges(x * np.sin(np.pi * t / d), 0.002, 0.03)


def tada():
    parts = []
    for f, d in ((523, 0.12), (659, 0.12), (784, 0.12), (1047, 0.6)):
        t = t_axis(d); x = tone(np.full(len(t), f), (1, 0.5, 0.3, 0.2)) * env_ad(len(t), 0.005, d, 2)
        parts.append(x)
    return fade_edges(np.concatenate(parts), 0.002, 0.1)


def main():
    for name, x in {"squeak": squeak(), "slide_up": slide(True), "slide_down": slide(False), "meow": meow(), "honk": honk(), "bonk": bonk(), "zip": zip_(), "tada": tada()}.items():
        save(os.path.join(ROOT, "sfx", name + ".wav"), x, peak=0.85)
    print("ok")


if __name__ == "__main__":
    main()
