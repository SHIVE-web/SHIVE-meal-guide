# Tire Short v2: tightened cut (built: 48.5 s, was 65.1 s)

> **Built** from the v2 recording (`inputs/voice.mp3`). The final word timings are in `build/timeline.json` and the exact captions in `outputs/tire_v2_captions.srt`. Opening A was built. The joke beat is the brother-in-law freezing mid-shout and staring at the camera for 0.6 s (more readable than the collector nod in the two-shot).

## 0. What was wrong in v1 (checked against the project files)
| Issue | Found in v1 | Fix in v2 |
|---|---|---|
| Runtime | 65.1 s: 62.2 s of voice (slowed 0.95–0.98×) + 2.9 s subscribe hold | 146 words read at natural speed (1.0–1.03×), 0.9 s end hold. About 49.5 s |
| Hook visual mismatch | 0:00–0:02 is a stove-blob close-up, then a quick peek at the window; the collar grab doesn't start until 0:06 | Open inside the collar grab: collar, collector and stove all in the first frame |
| "Crypt the road" | The **burned-in** captions already say "tires grip the road" (they come from `script.txt`, not speech recognition). "Crypt" comes from YouTube's **auto-captions** | Upload `outputs/tire_captions.srt` (v1) or the v2 SRT so it replaces the auto-captions |
| Mid fragments | "His government mailbags? Dripping off the hooks." is a fragment, and lines 4–6 are three separate setup beats | One clean line covers summer, winter and the mailbags (the mailbags become visual only) |
| No mid rehook | Nothing between 0:20 and 0:25 pulls viewers forward | "But this goo had a secret… yellow sulfur." at ≈0:23 |
| Rushed joke | The quote goes straight into "He didn't look up" | A silent 0.6 s reaction beat (collector + brother-in-law) |
| Zoom crops sign | FOV punch on "dead" (≈25.7 s) crops "RUBBER IS DEAD, CHARLIE" | No punch on sign beats; sign framed whole |
| Accuracy | "the tire company… isn't even his" is fine, but the story never says what he made possible | "made rubber tires possible" stated in the description; script keeps to sulfur + heat |
| Tail | 1:02–1:05 is a 3 s hold after the last word | The subscribe slap lands during the last word, then a 0.9 s hold that cuts on the loop frame |

## 1. Revised VO script (plain lines, for `inputs/script.txt`)
Estimated timestamps at a natural ElevenLabs pace (~3 words/s). Exact times are written to `build/timeline.json` once you record.

| # | Time | Line | Beat |
|---|---|---|---|
| 1 | 0:00.0–0:04.8 | A broke inventor threw glue on a red-hot stove… with the debt collector at the door. | HOOK (3 pictures) |
| 2 | 0:04.9–0:08.6 | His brother-in-law grabbed his collar: "I paid for bread, not glue soup!" | Confrontation + insult |
| — | 0:08.6–0:09.2 | *(0.6 s silent reaction beat, no VO)* | Joke lands |
| 3 | 0:09.2–0:11.2 | He didn't look up. "Watch the edges." | Cryptic reply (foreshadow) |
| 4 | 0:11.4–0:15.2 | Five years, and his rubber still melted in summer and cracked in winter. | Stakes / backstory |
| 5 | 0:15.4–0:18.5 | Across the street, the shop owner laughed: RUBBER IS DEAD. | Rival + sign |
| 6 | 0:18.7–0:22.6 | Why chase his money? That stove will burn his house down for free. | Smug thought (false comfort) |
| 7 | 0:22.8–0:25.6 | But this goo had a secret… yellow sulfur. | **MID REHOOK** |
| 8 | 0:25.8–0:29.3 | It smokes… and all he gets back is a crispy crust. | Fake failure |
| 9 | 0:29.5–0:32.9 | He bends it. It snaps back! He freezes it. Still bouncing! | Reveal |
| 10 | 0:33.1–0:36.6 | Just as the shop owner's rubber coat cracks… and falls off! | "Just as" payoff |
| 11 | 0:36.8–0:40.6 | Heat locked the sulfur in. No melting. No cracking. Vulcanized rubber. | Mechanism |
| 12 | 0:40.8–0:44.6 | He died in debt. The tire company named after him? Never his. | Ironic twist |
| 13 | 0:44.8–0:48.6 | But every tire that grips the road… started on that red-hot stove. | Loop to line 1 |
| — | 0:48.6–0:49.5 | *(0.9 s hold, cuts on the loop frame)* | |

146 words. Line 13 ends on "red-hot stove", and line 1 starts on "…on a red-hot stove", so the replay sounds continuous.

### ElevenLabs v3 version (same words)
[urgent, breathless] A broke inventor threw glue on a red-hot stove… with the debt collector at the door.

[angry] His brother-in-law grabbed his collar: [shouting] "I paid for BREAD, not glue soup!"

[calm, deadpan] He didn't look up. [quietly] "Watch the edges."

[storytelling, quick] Five years, and his rubber still melted in summer… and cracked in winter.

[amused] Across the street, the shop owner laughed: [smug] RUBBER IS DEAD.

[smug, slow drawl] Why chase his money? That stove will burn his house down for free.

[mysterious, leaning in] But this goo had a secret… [whispers] yellow sulfur.

[tense] It smokes… [disappointed, slow] and all he gets back is… a crispy crust.

[building excitement] He bends it. It snaps back! [excited] He freezes it. STILL bouncing!

[gleeful] Just as the shop owner's rubber coat cracks… [laughs] and falls off!

[clear, punchy] Heat locked the sulfur in. No melting. No cracking. [proud] Vulcanized rubber.

[ironic, slower] He died in debt. The tire company named after him? [deadpan] Never his.

[warm, punchy] But every tire that grips the road… started on that red-hot stove.

Recording tips:
- Read it at normal speed, not slowed.
- Leave about half a second of silence after "glue soup!". The pipeline also adds the gap (see §6).
- Stop right after "stove". No outro.

## 2. A/B opening cuts (0:00–0:03), to test retention past 0:08
Both cuts use the same voice from 0:03 on, so only the first 3 seconds differ.

**Cut A: "Stakes first" (VO line 1 as written)**
- 0.00–0.6 "A broke inventor": open *mid-action*. The brother-in-law is already holding Charles's collar (two-shot, faces 3/4). Charles flicks a glob of glue off his stick without looking. Fist SFX on the door.
- 0.6–1.8 "threw glue on a red-hot stove": the camera dips 0.6 m to the glob splatting on the glowing plate, with steam and sizzle. This is a camera move, not a cut, and both men stay in the top third of frame.
- 1.8–3.0 "with the debt collector at the door": whip-pan left to the side window. The collector's face is squashed against the glass, shouting, and the door jumps on its hinges (thwump ×2).

**Cut B: "Quote first" (cold open on the insult)**
- 0.00–1.6: the brother-in-law in close-up, shaking Charles by the collar: "I paid for BREAD… not glue soup!" Move the quote to the top of the script. Line 2 then becomes just "He'd been at it all night." or is dropped, which saves ~1 s.
- 1.6–3.0: "A broke inventor threw glue on a red-hot stove…" Pull back to reveal the stove and the banging door in one move.
- B's script, lines 1–2: `"I paid for bread, not glue soup!"` / `A broke inventor threw glue on a red-hot stove… with the debt collector at the door.`

How to test:
- Shorts has no built-in A/B test for the video itself (YouTube's Test & Compare covers thumbnails and titles on long videos).
- Upload A to YouTube Shorts and B to TikTok the same day, or upload A and B to Shorts a week apart at the same hour.
- Compare "stayed to watch" (Shorts) or % watched past 0:08 / average watch time (TikTok).
- Keep the winner as the template for the next Short.

## 3. Shot-by-shot plan (one continuous camera take, `render/scenes/tire.js`)
Every beat stays in the same kitchen, except the trip out the window to the store, which is one continuous move. There are no hard cuts.

| Time | VO | Camera | Animation / FX | SFX |
|---|---|---|---|---|
| 0.0–3.0 | L1 | See Cut A or B above | Glob splat + steam; collector at the window; door jumps | fist knock ×3, sizzle, wind bed (low) |
| 4.9–8.6 | L2 | Two-shot from front-left (az −32°). Faces at upper-middle, clear of the caption line | Brother-in-law shakes the collar on "BREAD"; sweat drop; Charles keeps stirring | cloth rustle, thwump on "bread" |
| **8.6–9.2** | *(silence)* | **Hold. Tiny 3% push-in only** | **Joke beat:** the collector's squashed face nods hard at the window. The brother-in-law slowly turns to look at him and back at Charles, then lets go. Charles still doesn't look up | single knock + soft glass squeak |
| 9.2–11.2 | L3 | Push to a Charles close-up (az −10°), then tilt down to the glob's edge on "edges" | Charles points his stick at the rim of the glob | soft whoosh on the tilt |
| 11.4–15.2 | L4 | Glide to the goods wall: boot melts ("summer") → boot cracks ("winter") → mailbags droop and drip in frame (no VO line) | Melt, crack, split, drips | squish, rock crack, drip ×2 |
| 15.4–18.5 | L5 | Fly through the window to the store porch. **Frame the whole sign** (sign center at ~35% frame height, rival's face beside it). **No FOV punch** | Rival rocks, then stands laughing | wind gust, stamp on "DEAD" |
| 18.7–22.6 | L6 | Slow push on the rival's laughing face; he points at Charles's chimney | Chimney smoke behind the window | fire crackle (low), ka-ching on "free" |
| **22.8–25.6** | **L7 rehook** | **Fly back in through the window, straight down onto the sulfur jar.** Hold a tight insert on "yellow sulfur" | The jar tips, sulfur sparkles pour onto the glob, a short music dip | music duck −50% for 0.6 s, sparkle on "sulfur" |
| 25.8–29.3 | L8 | Slow push in on the glob as it smokes and blackens; crust close on "crust" | Smoke column; the brother-in-law face-palms in the background | flame whoosh, deep thud on "crust" (−3 st VO drop) |
| 29.5–32.9 | L9 | Mid shot of Charles's hands: bend → snap back → dunk in the snow bucket → it bounces up past the lens | Crust half hinges and springs back; frost puff; 3 bounces | spring, frost, boing + 2 bounces |
| 33.1–36.6 | L10 | Swing to the window: the rival is frozen mid-laugh, his coat crackles and falls off in pieces | Crack decals → panels drop; red long johns; shivering | rock crack, crash, teeth chatter |
| 36.8–40.6 | L11 | Push in on the slate. Each phrase draws on: strands → sulfur links → "NO MELT · NO CRACK" → "VULCANIZED RUBBER" | Chalk draws in sync with the stressed words | chalk tick ×3, sparkle on "Vulcanized" |
| 40.8–44.6 | L12 | Door bursts open (collector with "PAY UP! $200,000"). A modern tire rolls in and stops, tag pops: "NAMED AFTER HIM · NOT HIS COMPANY" | Collector shouting; Charles shrugs | door crash, tire roll whoosh, boing on "Never his" |
| 44.8–48.6 | L13 | Pull back to Charles holding the bouncing crust. On "stove", he slaps SUBSCRIBE (sign pops) and the camera dips to the stove plate | Wink; subscribe sparkle | pop + bell on "stove" |
| 48.6–49.5 | hold | **End on the same framing as frame 0:00** (plate close-up, stick entering frame) so the loop is seamless | Glob mid-air (matches the opening splat) | sizzle tail fades 0.3 s |

### Caption, safe-zone and framing rules for this cut
- Captions are 1–3 words, synced to word starts, and the stressed word goes in its own chunk ("BREAD", "crust", "Vulcanized", "Never his").
- Caption centre at **60% height** (`caption_y: 0.60`). Max width **72% of the frame** (`caption_maxw: 0.72`, new option) so long chunks can't reach the like/comment rail on the right.
- Faces and signs stay between 8% and 78% of the frame width and above 75% of the frame height (clear of the bottom title/description area).
- Use FOV punches only on impact words: bread, crust, snaps, bouncing, falls off, Vulcanized, Never his. **Never use them on sign beats** (L5, L11, L12 tag) or mid-phrase.

## 4. Accuracy notes (all lines checked)
- Charles Goodyear found in 1839 that rubber mixed with **sulfur** and **heated** became stable: it didn't go sticky in heat or brittle in cold. He patented it in 1844. The "dropped on a hot stove" moment is the classic account of the discovery.
- "Vulcanized rubber" is the name used for it (from Vulcan, the Roman god of fire).
- He was jailed for debt more than once and died in 1860 owing about $200,000.
- The **Goodyear Tire & Rubber Company** was founded in 1898 by Frank Seiberling and named in his honor. Goodyear and his family had nothing to do with it, so "Never his" is accurate.
- Avoid "he invented the tire". Vulcanized rubber made rubber tires possible, and the pneumatic tire came later. The script never claims he invented the tire.

Description line to use: *"In 1839, Charles Goodyear discovered that heating rubber with sulfur made it tough and springy: vulcanized rubber, the material that made rubber tires possible. The Goodyear Tire & Rubber Company was founded in 1898, decades after his death, and named in his honor."*

## 5. Synced captions
- `outputs/tire_v2_captions.srt`: **exact** v2 captions from the real word timings.
- `outputs/tire_captions.srt`: **exact** captions for the current v1 video ("tires grip the road" spelled correctly). Upload it now to replace YouTube's auto-captions.

## 6. Build instructions (your project files)
After you record the v2 voice:

```bash
# 1. archive v1, drop in the new voice + script
mkdir -p inputs/archive/tire_v1 && git mv inputs/script.txt inputs/audio_plan.json inputs/archive/tire_v1/ && cp inputs/project.json inputs/archive/tire_v1/
cp <new_recording>.mp3 inputs/voice.mp3          # then paste the 13 plain lines of §1 into inputs/script.txt

# 2. project.json changes (see below), then re-align + mix
python3 scripts/build_audio.py
python3 scripts/export_srt.py outputs/tire_v2_captions.srt     # exact SRT from the real word timings

# 3. render (resumable) + checks
find build/segs -type f -delete && node render/render.mjs video-resume 4
ffmpeg -i outputs/tire_short.mp4 -af ebur128=peak=true -f null -    # expect I ≈ -14 LUFS, peak ≤ -1.5
ffmpeg -v error -i outputs/tire_short.mp4 -f null -                 # must print nothing
for t in 0.3 1.5 2.6 8.9 15.5 23.5 29.0 34.5 40.0 44.0 48.0 49.3; do ffmpeg -v error -y -ss $t -i outputs/tire_short.mp4 -frames:v 1 previews/qa_$t.png; done
```

`inputs/project.json` changes for v2:
```jsonc
"beats": [["up",21,1.03],["quote",29,1.02],["quote",-12.5,0.97],["base",8,1.02],["taunt",17,1.0],
          ["taunt",21,0.97],["up",21,1.0],["base",8,1.0],["up",21,1.03],["up",21,1.02],
          ["base",10,1.0],["down",-4,0.97],["base",12,1.0]],
"word_fx": [[2,"soup",0,1.0,0,0.6],            // 0.6 s silent joke beat after "glue soup!"
            [7,"sulfur",4,1.0,0.25,0],          // rehook: pre-pause + bright lift
            [8,"crust",-3,0.97,0.2,0],          // heavy drop
            [11,"vulcanized",3,1.0,0.15,0],
            [12,"never",-3,0.97,0.2,0]],        // deadpan
"music_duck": [[7,"sulfur",-0.3,0.4,0.5]],       // brief dip under the rehook
"end_hold": 0.9,                                 // was 3.4 → removes the 1:02–1:05 dead air
"caption_y": 0.60, "caption_maxw": 0.72,
"master_lufs": -14
```
`sfx_cues` keep the same words where the line survives, re-keyed to the new line numbers (e.g. `[9,"snaps","spring",-0.05,0.13]`, `[10,"falls","crash",0,0.12]`, `[13,"stove","pop",0,0.14]`). The scene file then needs its line references renumbered (16 → 13 lines) and the changes in §3 applied (new opening, joke beat, rehook insert, no sign punches, subscribe on the last word, end on the loop frame). I'll do that when the new recording arrives.

### Quick fix for the v1 upload (no re-record)
v1 can only lose its tail without jump cuts in the one-take camera:
```bash
# trim the 3 s end hold to ~1.5 s (keeps the subscribe pop), fade the audio
ffmpeg -i outputs/tire_short.mp4 -t 63.4 -c:v copy -af "afade=t=out:st=63.0:d=0.4" -c:a aac -b:a 192k outputs/tire_short_trim.mp4
```
That gets v1 to 63.4 s. The 45–55 s target needs the v2 recording.
