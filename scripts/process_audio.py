import argparse
import json
import os
import shutil
import subprocess
import tempfile
import wave


def run_cmd(cmd):
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"Command failed:\n{' '.join(cmd)}\nSTDERR:\n{res.stderr}")
    return res


def get_wav_duration(path):
    with wave.open(path, "rb") as wf:
        frames = wf.getnframes()
        rate = wf.getframerate()
        return frames / float(rate)


def decode_to_wav(input_path, output_wav, sample_rate=44100):
    run_cmd([
        "ffmpeg", "-y", "-i", input_path,
        "-ac", "1", "-ar", str(sample_rate), "-c:a", "pcm_s16le", output_wav
    ])


def trim_silence_wav(input_wav, output_wav, min_silence_dur=0.25, silence_thresh_db=-42):
    run_cmd([
        "ffmpeg", "-y", "-i", input_wav,
        "-af", (
            f"silenceremove=start_periods=1:start_silence={min_silence_dur}:start_threshold={silence_thresh_db}dB:"
            f"stop_periods=-1:stop_silence={min_silence_dur}:stop_threshold={silence_thresh_db}dB"
        ),
        "-c:a", "pcm_s16le", output_wav
    ])


def adjust_pitch_tempo_segment(src_wav, out_wav, start_sec, end_sec, pitch_pct=0.0, speed_mult=1.0, sample_rate=44100, engine=None):
    duration = max(0.05, float(end_sec) - float(start_sec))
    pitch_factor = 2.0 ** (float(pitch_pct) / 100.0)
    tempo_factor = float(speed_mult)
    if engine == "rubberband":
        # phase-vocoder stretch with formants kept: cleaner than atempo for big slow-downs (speed < 0.9)
        af = (f"rubberband=tempo={tempo_factor:.5f}:pitch={pitch_factor:.5f}:transients=crisp:"
              f"detector=compound:phase=laminar:window=standard:formant=preserved:pitchq=quality")
        run_cmd(["ffmpeg", "-y", "-ss", f"{float(start_sec):.4f}", "-t", f"{duration:.4f}", "-i", src_wav,
                 "-af", af, "-c:a", "pcm_s16le", out_wav])
        return

    # asetrate shifts both pitch and speed; atempo compensates speed back to desired tempo_factor
    atempo_needed = tempo_factor / pitch_factor
    atempo_filters = []
    while atempo_needed > 2.0:
        atempo_filters.append("atempo=2.0")
        atempo_needed /= 2.0
    while atempo_needed < 0.5:
        atempo_filters.append("atempo=0.5")
        atempo_needed /= 0.5
    atempo_filters.append(f"atempo={atempo_needed:.6f}")

    af_chain = f"asetrate={int(sample_rate * pitch_factor)},aresample={sample_rate}," + ",".join(atempo_filters)
    run_cmd([
        "ffmpeg", "-y",
        "-ss", f"{float(start_sec):.4f}", "-t", f"{duration:.4f}",
        "-i", src_wav,
        "-af", af_chain,
        "-c:a", "pcm_s16le", out_wav
    ])


def concat_segments_crossfade(seg_wavs, out_wav, crossfade_sec=0.02):
    if not seg_wavs:
        raise ValueError("No audio segments to concatenate.")
    if len(seg_wavs) == 1:
        shutil.copyfile(seg_wavs[0], out_wav)
        return

    inputs = []
    for p in seg_wavs:
        inputs.extend(["-i", p])

    filter_parts = []
    prev_label = "[0:a]"
    for idx in range(1, len(seg_wavs)):
        curr_label = f"[{idx}:a]"
        out_label = f"[cf{idx}]" if idx < len(seg_wavs) - 1 else "[outa]"
        filter_parts.append(
            f"{prev_label}{curr_label}acrossfade=d={crossfade_sec}:c1=tri:c2=tri{out_label}"
        )
        prev_label = out_label

    cmd = ["ffmpeg", "-y"] + inputs + [
        "-filter_complex", ";".join(filter_parts),
        "-map", "[outa]",
        "-c:a", "pcm_s16le", out_wav
    ]
    run_cmd(cmd)


def music_volume_expr(vol, ducks):
    """volume filter for the music; each duck [t0, t1, gain] dips it with short ramps."""
    if not ducks:
        return f"volume={vol}"
    terms = "*".join(
        f"(1-{1 - float(g):.3f}*clip(min((t-{float(a):.3f})/0.15,({float(b):.3f}-t)/0.25),0,1))" for a, b, g in ducks
    )
    return f"volume='{vol}*{terms}':eval=frame"


def mix_voice_music_sfx(voice_wav, plan, out_mp3, sample_rate=44100):
    voice_dur = get_wav_duration(voice_wav)
    music_cfg = plan.get("music") or {}
    sfx_list = plan.get("sfx") or []

    # optional extras: a silent tail after the last word, a light echo on the last word, music ducks
    tail = float(plan.get("tail", 0.0) or 0.0)
    echo_at = plan.get("tail_echo_at")
    total_dur = voice_dur + tail
    vchain = f"volume={float(plan.get('voice_gain', 1.0)):.3f}"
    if plan.get("voice_eq"):  # optional brightness / tone filters on the voice only
        vchain += "," + plan["voice_eq"]
    for a, b in plan.get("voice_fixes") or []:
        # ease the read down across the window (soft low-pass over any pop), then ease back in at the word
        dip = f"1-0.55*clip((t-{a:.3f})/0.06,0,1)*clip(({b:.3f}-t)/0.04,0,1)"
        vchain += (f",adeclick=w=20:enable='between(t,{a:.3f},{b:.3f})'"
                   f",lowpass=f=3200:enable='between(t,{a + 0.03:.3f},{b - 0.03:.3f})'"
                   f",volume='{dip}':eval=frame")
    for a, b, g in plan.get("voice_boost") or []:
        # lift whole lines, ramping in over 0.1 s and out over 0.2 s
        vchain += f",volume='1+{float(g) - 1:.3f}*clip(min((t-{a:.3f})/0.1,({b:.3f}-t)/0.2),0,1)':eval=frame"
    for a, b in plan.get("voice_radio") or []:
        # radio-comms colour: band-limit to ~350 Hz-3.4 kHz with a mid bump, only inside the window
        en = f"enable='between(t,{a:.3f},{b:.3f})'"
        vchain += (f",highpass=f=350:{en},highpass=f=350:{en},lowpass=f=3400:{en},lowpass=f=3400:{en}"
                   f",equalizer=f=1800:t=q:w=1.0:g=5:{en},volume=1.35:{en}")
    if tail > 0:
        vchain += f",apad=pad_dur={tail:.3f}"  # finite pad keeps amix duration=first working
    inputs = ["-i", voice_wav]
    if echo_at is not None:
        # echo only the last word: two quieter, delayed copies of the voice from echo_at on
        ea = float(echo_at)
        filter_lines = [
            f"[0:a]{vchain},asplit=3[vd][e1][e2]",
            f"[e1]atrim=start={ea:.3f},asetpts=PTS-STARTPTS,volume=0.22,adelay={int((ea + 0.11) * 1000)}:all=1[ev1]",
            f"[e2]atrim=start={ea:.3f},asetpts=PTS-STARTPTS,volume=0.10,adelay={int((ea + 0.23) * 1000)}:all=1[ev2]",
            "[vd][ev1][ev2]amix=inputs=3:duration=first:normalize=0[v]",
        ]
    else:
        filter_lines = [f"[0:a]{vchain}[v]"]
    mix_labels = ["[v]"]
    next_idx = 1

    music_file = music_cfg.get("file")
    if music_file and os.path.exists(music_file):
        music_vol = float(music_cfg.get("volume", 0.10))
        inputs.extend(["-stream_loop", "-1", "-i", music_file])
        filter_lines.append(
            f"[{next_idx}:a]{music_volume_expr(music_vol, plan.get('music_duck') or [])},atrim=0:{total_dur:.4f},"
            f"afade=t=out:st={max(0.0, total_dur - float(music_cfg.get('fade_out', 1.2 if tail > 0 else 0.8))):.4f}:d={float(music_cfg.get('fade_out', 1.2 if tail > 0 else 0.8))}[m]"
        )
        mix_labels.append("[m]")
        next_idx += 1

    for i, sfx in enumerate(sfx_list):
        sfx_file = sfx.get("file")
        if not sfx_file or not os.path.exists(sfx_file):
            continue
        delay_ms = max(0, int(round(float(sfx.get("time", 0.0)) * 1000)))
        sfx_vol = float(sfx.get("volume", 0.35))
        lbl = f"[s{i}]"
        # optional max length: cut the effect with a short fade so it never spills into the next line
        dur = sfx.get("dur")
        trim = f"atrim=end={float(dur):.3f},afade=t=out:st={max(0.0, float(dur) - 0.25):.3f}:d=0.25," if dur else ""
        inputs.extend(["-i", sfx_file])
        # land the hit on the frame: skip any silence before the sound starts (not for rises/whooshes/beds,
        # whose build-up is the point)
        name = sfx.get("name") or os.path.basename(sfx_file)
        lead = "" if any(k in name for k in ("whoosh", "rise", "riser", "murmur", "jungle", "street", "wind", "rain", "crickets")) \
            else "silenceremove=start_periods=1:start_threshold=-40dB:start_silence=0.005,"
        filter_lines.append(
            f"[{next_idx}:a]{lead}{trim}volume={sfx_vol},adelay={delay_ms}|{delay_ms},apad[s{i}]"
        )
        mix_labels.append(lbl)
        next_idx += 1

    if len(mix_labels) == 1:
        run_cmd([
            "ffmpeg", "-y", "-i", voice_wav,
            "-ar", str(sample_rate), "-ac", "2", "-c:a", "libmp3lame", "-b:a", "192k",
            out_mp3
        ])
        return

    filter_lines.append(
        f"{''.join(mix_labels)}amix=inputs={len(mix_labels)}:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.89:level=false[final]"
    )
    cmd = ["ffmpeg", "-y"] + inputs + [
        "-filter_complex", ";".join(filter_lines),
        "-map", "[final]",
        "-ar", str(sample_rate), "-ac", "2", "-c:a", "libmp3lame", "-b:a", "192k",
        out_mp3
    ]
    run_cmd(cmd)


def level_line_gains(wav, windows, lo=0.5, hi=2.2):
    """Gains that bring every line's speech loudness to the same level (the median line).
    Loudness is the RMS of the 50 ms frames that hold speech (louder than 30 dB under the line's peak)."""
    import numpy as np, wave as _w
    w = _w.open(wav); sr = w.getframerate(); ch = w.getnchannels()
    a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768.0
    if ch > 1: a = a.reshape(-1, ch).mean(axis=1)
    hop = int(sr * 0.05); levels = []
    for st, en in windows:
        x = a[int(st * sr):int(en * sr)]
        n = len(x) // hop
        if n == 0: levels.append(None); continue
        fr = np.sqrt((x[: n * hop].reshape(n, hop) ** 2).mean(axis=1) + 1e-12)
        db = 20 * np.log10(fr); keep = fr[db > db.max() - 30]
        levels.append(20 * np.log10(np.sqrt((keep ** 2).mean())))
    ref = float(np.median([l for l in levels if l is not None]))
    out = []
    for (st, en), l in zip(windows, levels):
        if l is None: continue
        g = float(np.clip(10 ** ((ref - l) / 20), lo, hi))
        out.append([round(st, 3), round(en, 3), round(g, 3)])
        print(f"level {st:6.2f}-{en:6.2f}  {l:6.1f} dB -> x{g:.2f}")
    return out


def main():
    parser = argparse.ArgumentParser(description="Process voiceover pitch/tempo and mix music + SFX.")
    parser.add_argument("--voice", default="inputs/voice.mp3", help="Input voiceover audio path")
    parser.add_argument("--plan", default="inputs/audio_plan.json", help="Input audio plan JSON path")
    parser.add_argument("--out", default="outputs/final_mix.mp3", help="Output mixed MP3 path")
    parser.add_argument("--trim-silence", action="store_true", help="Trim long dead-air gaps before slicing")
    args = parser.parse_args()

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)

    plan = {}
    if args.plan and os.path.exists(args.plan):
        with open(args.plan, "r", encoding="utf-8") as f:
            plan = json.load(f)

    with tempfile.TemporaryDirectory() as tmpdir:
        base_wav = os.path.join(tmpdir, "base.wav")
        decode_to_wav(args.voice, base_wav)

        if args.trim_silence or plan.get("trim_silence", False):
            trimmed_wav = os.path.join(tmpdir, "trimmed.wav")
            trim_silence_wav(base_wav, trimmed_wav, min_silence_dur=float(plan.get("trim_keep", 0.25)),
                             silence_thresh_db=float(plan.get("trim_db", -42)))
            work_wav = trimmed_wav
        else:
            work_wav = base_wav

        total_dur = get_wav_duration(work_wav)
        segments = plan.get("segments") or [
            {"start": 0.0, "end": total_dur, "pitch_pct": 0.0, "speed": 1.0}
        ]

        seg_files = []
        for idx, seg in enumerate(segments):
            s_start = float(seg.get("start", 0.0))
            s_end = min(total_dur, float(seg.get("end", total_dur)))
            if s_end <= s_start:
                continue
            seg_out = os.path.join(tmpdir, f"seg_{idx:03d}.wav")
            adjust_pitch_tempo_segment(
                work_wav,
                seg_out,
                s_start,
                s_end,
                pitch_pct=float(seg.get("pitch_pct", 0.0)),
                speed_mult=float(seg.get("speed", 1.0)),
                engine=plan.get("stretch_engine"),
            )
            seg_files.append(seg_out)

        crossfade_ms = float(plan.get("crossfade_ms", 20.0))
        processed_voice_wav = os.path.join(tmpdir, "voice_processed.wav")
        concat_segments_crossfade(seg_files, processed_voice_wav, crossfade_sec=crossfade_ms / 1000.0)
        if plan.get("level_windows"):
            plan.setdefault("voice_boost", [])
            plan["voice_boost"] = level_line_gains(processed_voice_wav, plan["level_windows"]) + plan["voice_boost"]
        mix_voice_music_sfx(processed_voice_wav, plan, args.out)

    print(f"Saved processed mix to: {args.out}")


if __name__ == "__main__":
    main()