# Style reference: what to copy from the user's example Shorts

Taken from 3 reference screen recordings the user sent on 2026-12-16
(traffic spike chief, spaceship toilet, samurai "flying thunder").
Apply this to every new video unless the user says otherwise.

## Characters (keep the same every time)
- Simple stickman: thin black stick arms and legs, small torso.
- Big round white head, about 1/3 of the body's height, with a thin dark outline.
- Flat 2D cartoon face drawn on the head: dot eyes, eyebrows, small mouth.
  Faces are very expressive and change on the words:
  - sly grin, smirk, squint, wide shocked eyes
  - sweat drop when nervous, gritted teeth when angry
  - sunglasses for "cool"
- Role shown by costume only: a hat (police cap, conical hat, samurai helmet)
  plus a vest or uniform on the torso. Body and face style never change.
- Characters gesture all the time: point, shrug, hold props, lean in.

## Backgrounds and objects
- Rich, detailed, near-realistic 3D worlds behind the simple characters:
  - city streets with traffic lights and parked cars
  - a space station with consoles and screens
  - a night army camp with tents, banners and a fire
- Strong mood lighting: golden day, blue night with a moon, street lamps, fire glow.
- Text lives inside the world, not in comic bubbles. Examples:
  - signs ("SEAT BELT CHECKPOINT", "DAYS SINCE LAST CRASH")
  - screens ("OFF COURSE", "NO FLUSHING TONIGHT")
  - scoreboards and labels on objects
- Hero objects get big close-ups: the spike, the toilet hose, the bomb and its fuse spool.
- Effects on the payoff moments: lightning, sparks, ice crystals, explosions.
- Crowds of extra stickmen for reaction shots.

## Camera
- Always moving: slow push-ins, gentle orbits, tracking alongside walking characters.
- Low angle looking up at a character for drama; close-ups on faces for reactions.
- Wide establishing shot when a new place appears, then push in.
- Big zoom into the hero object when explaining how it works.
- The references cut or dissolve every 1–2 s.
  - Mainly one flowing story shot (the user's preference), with these angles and moves inside it.
  - Some cuts are fine where they help the story (the user said so on 2026-12-16):
    a quick cut or dissolve to a new place, a reaction close-up or a hero-object insert.

## Voice and tone
- Fast storyteller pace: about 200–225 words per minute.
- Narration sits mid-pitch with energy rises on the twist lines.
- Character quotes are pitched UP a lot and sped up, like a squeaky cartoon voice
  (about 290–340 Hz and 330–450 wpm). Examples:
  - "Are you insane?"
  - "It's a toilet. What's it gonna do?"
  - "Get out of my tent!"
- Pitch and speed change line by line, with smooth crossfades.
- Audio is very even: about -14 LUFS with LRA around 2 LU. Quiet music bed, plus SFX on actions.

## Script shape (about 63 s, about 215–240 words)
Copy the structure, NOT the wording. Every Short in that channel uses the same
catchphrases ("You see,", "So he", "Well,"). The user wants their own unique voice,
so never use those; pick fresh alternatives and vary them between videos.

1. Cold-open hook: one weird, surprising claim.
2. Setup and problem, opened with e.g. "Here's the thing," / "Picture this:" / "Back in ...".
3. A normal fix fails, then the crazy fix ("So he tries..." → e.g. "Fine. Then he...", "That's when he...").
4. Someone reacts with a short, pitched-up quote.
5. The twist, the thing nobody expected (e.g. "Except...", "Here's the catch...").
6. The payoff, shown with a counter or a visible result.
7. The plain science explanation (e.g. "Turns out...", "The secret?", "Here's why...").
8. The last line repeats the opening hook so the video loops.

## Captions
- 1–3 words at a time, synced to the voice.
- Bold rounded font, white fill, thick black outline, centered at about 64% height.
- Written as spoken, keeping commas and full stops. Mostly white; an accent colour only on key words.

## Edit rules from the elevator review (apply to every video)

- **Ending tail:** never end on the last syllable. Leave a 0.5–1.0 s tail after the final word (set `"tail": 1.0` in `inputs/project.json`). The pipeline adds a light echo on the last word and an end sting.
- **Cold open:** the first 3 seconds show the most dramatic visual of the story (the snap, the drop, the catch), as quick cuts under the hook line. Don't open on a calm establishing shot.
- **Location continuity:** a reaction shot must keep the same place behind the characters. Close doors or reframe so an interior scene never shows the street.
- **Micro-hook:** right before the big moment, add a beat: a close-up or low angle, a heartbeat or creak, and a music dip (`"music_duck"` in project.json).
- **Sound on every cut:** a short `cut_whoosh` on each hard cut, plus tension sounds (rope creak) and impacts (chop, latch, clank).
- **No frozen shots:** the frame loop gives every shot a slow push-in and a light handheld drift (per-segment `push` / `hand` to tune).
- **Tight lines:** cut filler words so every line hits. Prefer short sentences over clauses.
