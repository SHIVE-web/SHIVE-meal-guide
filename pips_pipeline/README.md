# Pips short-form pipeline

Turns your own [pips.orbs.world](https://pips.orbs.world) screen recordings and a voiceover into a
1080x1920 short with captions, the web address on screen, and game sound that drops under the voice.

## 1. Install (once)

You need Python 3.10 or newer.

**Windows** (PowerShell, then open a new window when it finishes)

```powershell
winget install Python.Python.3.12
winget install Gyan.FFmpeg
```

```powershell
cd pips_pipeline
py -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

**macOS**

```bash
brew install python ffmpeg
cd pips_pipeline
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

In a new terminal, run the `activate` line again before using the tools.

## 2. Add your files

1. Create a free account on pips.orbs.world, make a PIP, and play at least 3 games while screen recording.
2. Put the recordings in `raw_footage/`. They play in name order, so name them `1_fail.mp4`, `2_game.mp4`, ...
3. Put your voiceover in `audio/` (`.wav`, `.mp3` and `.m4a` all work).
4. If you changed the wording, edit `script.txt` to match what you said.

You need at least as many seconds of gameplay as the finished video (about 30). Footage is never repeated or frozen.

## 3. Make the video

```bash
python pipeline.py --input raw_footage --voiceover audio/voiceover.wav --score 1240 --start-offset 3 --output output/pips.mp4
```

For the best result, choose the moments. Put the instant fail first, so the hook starts on action:

```bash
python pipeline.py --input raw_footage/1_fail.mp4@12-17 raw_footage/2_game.mp4@4 raw_footage/3_game.mp4@8 --voiceover audio/voiceover.wav --score 1240
```

`@12-17` means "use seconds 12 to 17". `@4` means "start at second 4".

| Option | What it does |
|---|---|
| `--score` | Your real score, shown where the script says `[SCORE]` |
| `--start-offset` | Skips the first seconds of every clip that has no `@` |
| `--crop 0,0.06,1,0.84` | Removes browser bars: keeps x, y, width, height as fractions |
| `--srt` | Uses your own captions, timed to the finished video |
| `--target-duration` | Length to aim for (default 30) |
| `--max-speed` | Fastest the voice may be sped up (default 1.25) |
| `--game-volume` | Game sound level (default 0.5) |
| `--fps 60` | Smoother video, slower to make |

**To fix a caption:** edit `output/pips.srt`, then run the same command with `--srt output/pips.srt`.
Keep the voice options the same, or the times will no longer match.

Without `faster-whisper` it still works, but caption times are a rough guess for you to correct in the `.srt`.

## 4. Get the post text and check the video

```bash
python captions.py --score 1240 --save output/post_text.txt
python check_compliance.py output/pips.mp4 --post-text output/post_text.txt
```

The checker can't tell where footage came from or whether a menu is on screen, so finish its manual list too.

## 5. Optional: CapCut

Import the finished MP4 if you want zooms or sound effects, and export at 1080p. Run the checker again on that
export. It won't have the pipeline's report, so check the web address and captions by eye.
