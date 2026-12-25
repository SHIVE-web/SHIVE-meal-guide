# Universal Video Production & Retention Rules (CLAUDE.md)

Apply these rules automatically to every Short and Long-form video unless the user explicitly overrides them for a single project.

## 1. Script & Story Structure
- Zero filler openers: never start with "So he," "You see," "Well," or throat-clearing intros.
- Hook cold on the sharpest absurdity, contradiction, or stake.
- Turn early obstacles, taunts, or failures into foreshadowing for later beats.
- Build a brief "false comfort / laugh" beat right before major reversals when applicable.
- Use a two-stage ending: (a) visual/story payoff, (b) quick mechanism/cause breakdown, (c) final ironic or incentive twist.
- Keep spoken lines short and clean so cuts and captions stay tight.

## 2. Voice Pitch & Delivery Curve (`process_audio.py` / TTS)
- Baseline narration (`[BASE]`): `0 st` (if overall VO feels flat or dips mid-video, lift globally by `+1.0` to `+1.5 st` / `+6%` to `+9%` with a subtle `+2 dB` high-shelf above `4 kHz`).
- Hooks & time jumps (`[UP]`): `+2.0` to `+3.0 st` (`+12%` to `+18%`), `1.05x–1.10x` tempo.
- Impact words:
  - Bright/springy/reveal hits (e.g., "Boing!", discoveries): `+3.5` to `+5.0 st` quick upward flick.
  - Heavy/ironic/failure hits (e.g., "Thud.", deadpan cover-ups): `-2.5` to `-4.0 st` drop with a `0.15s–0.25s` pre-pause.
- Quoted dialogue / character shifts (`[QUOTE]`):
  - Taunts, shock, mocking lines: `+3.0` to `+4.5 st` with sharper consonants.
  - Calm, sly, or deadpan lines: `-1.5` to `-2.5 st`, slightly slower/drier.
- Clamp pitch shifts so formants stay natural (no chipmunk/robot artifacts).
- Normalize loudness to `-14 LUFS`, trim dead air between sentences, and keep a `0.7s–1.0s` clean hold/buffer after the final word.

## 3. Camera Motion, Framing & Cuts
- Every shot must have motion (slow push-in, pan, whip/zoom cut, or parallax)—no frozen stills during explanations.
- Break up multi-beat sequences (experiments, workshops, montages) with tighter push-ins and micro-cuts synced to verbs and SFX.
- Protect edge signage and focal rigs from cropping; never let banners/overlays collide with background dates or titles.
- Re-sync all cuts and captions whenever the VO track changes.

## 4. Captions, SFX & Export Checks
- Keep bottom captions above Shorts/TikTok UI safe margins.
- Layer light, non-intrusive SFX on transitions, impacts, and reveals without burying the VO.
- Before finishing any render, spot-check: `0:00` hook, time jumps, quote shifts, mid-video energy, text collisions, and the final `2s` tail buffer.

---

## How these rules map onto this pipeline
- Pitch in `inputs/project.json` is `pitch_pct`, where 100 = one octave, so **1 semitone = 8.33**:
  - +1.25 st ≈ 10;
  - +2.5 st ≈ 21;
  - +3 st = 25;
  - +4.2 st = 35;
  - −3 st = −25.
- `beats`: one `[label, pitch_pct, speed]` per script line. `word_fx`: `[line, word, pitch_add, speed, pre_s, post_s]` for impact words; the pitch adds to the line's pitch.
- `pitch_clamp_st` (default 5) caps every segment's final shift, which keeps formants natural.
- Voice tone goes in `voice_eq` (e.g. `highshelf=f=4000:g=2`). The silence trim is set by `trim_keep` (seconds of pause kept), and the hold after the last word by `end_hold` (0.7–1.0).
- To keep the hook and the ending from sounding quieter than the middle, use `master_boost`: `[[first_line, last_line, gain]]`, applied after mastering with a limiter (e.g. `[[1,1,1.45],[19,21,1.45]]`). `line_gain` uses the same shape but lifts the voice before the mix. `music.fade_out` sets the music's fade length in seconds.
- `radio_lines`: `[[first_line, last_line]]` gives those lines a band-limited radio-comms colour (e.g. an opening radio call).
- `node render/render.mjs remux` re-masters the audio onto the rendered video when only the audio changed.
- Caption height goes in `caption_y` (fraction of frame height; 0.60 keeps it above the Shorts/TikTok buttons).
- Run `python3 scripts/build_audio.py` after any change to the voice or project. It re-aligns the words and rewrites `build/timeline.json`, and every cut, caption and SFX cue follows from that.
- Export checks:
  - `ffmpeg -i outputs/<name>_short.mp4 -af ebur128=peak=true -f null -` gives loudness and peak;
  - `ffmpeg -v error -i <file> -f null -` checks the file decodes;
  - grab frames at the hook, the time jumps, the quotes and the last 2 s.

---

## 5. Hook & Narration Style (reference: "Why Sailors Carried Storm Oil" Short)
Write every script and build every voice track in this style unless the user overrides it.

**Hook (first 3–5 s)**
- Open mid-scene on a cut-off, urgent quote from a tense later moment (e.g. "Captain, we're about to—"). Then cut straight to the absurd action, stated flatly: "He poured cooking oil into the sea."
- The third line states the stakes right away: "...a pirate ship so close behind, he could hear them laughing."
- No dates, names of inventions, or "why X exists" exposition up front. Weave facts into the action later.

**Storytelling**
- Close third person, told around ONE character who does something strange. Keep the reason a mystery until the payoff.
- Give the protagonist short, cryptic lines as reported speech: "steer into the storm", "trust the oil". Everyone around them panics; they stay calm.
- Others react with disbelief as a quote ending in `?`/`!`: "We're about to get boarded, and you're making soup?"
- The narrator voices the antagonist's or doubter's smug thought: "Why waste a cannonball when the storm will do it for free?" This is the false-comfort beat.
- Escalate with connectors: "But then," "So," "Deeper in," "And all he gets back is," "But he's still…". Each line raises the danger one notch.
- Mostly present tense. 6–12 words per line, one picture per line.
- Payoff: the strange act turns out to be the reason they survive. Then give a one-line mechanism, an ironic twist, and a loop back to the opening quote.

**Delivery & pacing**
- Fast and punchy: ~200–230 wpm (about 145–165 words in 40–45 s). Gaps between sentences 0.2–0.4 s (`trim_keep` ≈ 0.25).
- Opening cut-off quote: `[QUOTE]` shock, +3.5–4 st (`pitch_pct` ≈ 30), slightly fast. The absurd action line drops to BASE, deadpan. The protagonist's cryptic lines are calm `[QUOTE]`, −1.5–2 st.
- The narrator's antagonist taunt is smug, +2–3 st with a slight drawl.

**Visual pacing for the hook**
- Micro-cuts every 0.3–0.6 s for the first 4–6 s: the quote close-up, the action close-up (pouring), the threat wide (enemy ship), then the reaction two-shot. After that, one shot per line with push-ins.
- Close-ups of the protagonist's deadpan face during their cryptic lines. Wide shots for escalating danger.

## 6. Attention Structure (reference: "holes in the bridge" Short + roller-coaster ending)
**Opening (first ~6 s)**
- Line 1 is ONE breathless sentence stacking three pictures: the hero's absurd act, then the dangerous place, then the threat already coming. Example: "He cut holes in a brand new road, 200 feet above the sea, with the first cars already rolling toward him."
- No question, no date, no name.
- Each phrase gets its own picture, with a cut or camera move every 0.5–1 s: action close-up with sparks, a dive down to show the height, a whip to the approaching threat, then back to the hero.
- Line 2 is a physical confrontation plus a funny insult quote. The doubter grabs his collar: "I paid for a bridge, not a cheese grater!"
- The hero doesn't look up. He points at the coming danger and answers with 2–4 cryptic words ("Bring on the storm." "Trust the holes.").

**Middle**
- A visible RIVAL gloats with props (lounge chair, popcorn, a sign mocking the hero). The narrator voices the rival's smug thought.
- Every line escalates the danger, and the world changes with it: weather, light, wind, props breaking.
- Connectors: "But then," "So," "Deeper in," "But he's still… one at a time."
- Show everyone else panicking (close-ups of gripping hands, wide eyes) while the hero keeps working.

**Ending**
- Simultaneous payoff: the hero's weird idea saves him "just as" the rival's normal way fails spectacularly (explosion or collapse).
- Then a close-up of the rival's face.
- Give the mechanism in one sentence over the visual, then a final twist or a loop back to line 1.

**Acting & sound**
- Exaggerated faces: tongue out while working, gritted teeth, squints.
- Hands grabbing collars or hair. Wind whipping hats and hair. Tools throwing sparks.
- A sound on every action (tool, sparks, wind, thunder, horn, crash).
