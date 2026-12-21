# AP Training Hub — protocol & data reference

Private to Lucas. Not part of the friends' game: nothing here touches scores, leaderboards, streaks or the social tables.

## Getting in

| Where | How |
| --- | --- |
| Home screen (any device) | **Triple-tap the "Pitches" title** → password `1234` |
| After unlocking once | a `🎯 Calibrate` link appears under the home cards — **on that device only** |
| Bookmark | `https://pitch-trainer-rho.vercel.app/?calibrate=1` |

You land on the **Training Hub**, which has three parts:
- **Daily Calibration** card: the clean daily reading.
- **Coach** card: the suggested next drill and why.
- **8 drills.**

**Account sync:** sign in with Google once on each device (from the hub's ☁️ card). After that, the phone, the laptop and the iPhone home-screen app all share one dataset (see *Account sync* below).

## 🗓️ Daily routine + 📓 practice journal (Oct 20)
**Credit (Dec 21):** ⏭ Skip after real work (a minute, or one item done) counts as done — in the module and, retroactively, in the routine ticks. **Pruned once (Dec 21):** big beats, drums, Evans, write a tune, revisit, workbook, pop song and transcribe start switched off (never opened Nov 13 → Dec 20; flag `pt.routine.prune1`); ⚙︎ Edit turns them back on. **🎲 Try-outs (Dec 21):** every 3rd day one of those comes up right after the calibration ("🎲 trying it out"), a different one each time; touching a module in ⚙︎ Edit takes it out of the rotation (`pt.try.pool`). A try-out never breaks the full-routine streak.
**Two fixed steps, then practice modules in your order (Nov 13).** The AP test and the daily calibration are always first; everything after is a **practice module** you can reorder or switch off with **⚙︎ Edit** on the routine card (↑/↓ + a checkbox; saved per device in `pt.routine.cfg` = `{order, off}`). Default order: 🔍 Find the C → 🗣️ Language → 📼 Solo, bar by bar → 📖 Open Studio etude → 🔑 12 keys challenge → ⚪ Whole-tone families → ↕️ Sing intervals → 🧘 Practice in your mind → 🎻 Drone → 🎹 warmups → ⏱ Big beats → 🎼 Alan scales → ⛪ Bach chorale → 🎧 pop song by ear → 🎷 jazz tune → ✍️ transcribe language → 📗 Evans Omnibook → 🖋️ write a tune → 🔁 revisit something old → 📘 voicing workbook → 🥁 Drums → 🧩 misc (optional). The card sits at the top of the hub (each row startable on its own, **⏭** skips it for today; **▶ Next** runs the first unfinished one, and the list on every between-steps screen is tappable too (do them out of order); every step leads into the next with **▶ Start / ⏭ Skip today / Hub**). Under the title: the **🔑 key of the week** and a one-line week summary (chorales, tunes written, songs by ear, minutes of Alan scales, standards in the key).

**🔑 Key of the week (Nov 13; global, on by default — hub settings → "Key of the week", `pt.keyweek` = "off" disables, `pt.keyweek.key` overrides).** Week 1 = **A major / F♯ minor**, Fri Nov 13 → Sun Nov 22; then Monday-to-Sunday weeks, hard keys first: **A, E, F♯, B, D, A♭, E♭, D♭, G, B♭, F, C** (then repeats). Minor = the relative minor (same notes). While it's on: **today's anchor note is the key's tonic all week** (Nov 14; it briefly walked up the scale) instead of the usual rotation; every practice screen shows a 🔑 banner with a tip for that module; pickers suggest in-key material (chorales and pop songs in the key, the jazz tune "also in A if time permits" reminder, transcribed licks "also in the key"); each journal entry stores `key` (the week's tonic) and the journal shows 🔑 per day. Data/logic in [practice-data.js](practice-data.js) (`keyOfWeek`).

1. **🧪 Cold AP test** — now **5 notes**, and **no score is shown anywhere** (not after the test, not in the hub, the journal or the ear model; Lucas: "don't even tell me my scores from now on"). Scores are still saved (`scoreHidden: true`, `nNotes: 5`) for analysis/export.
2. **🎯 Daily calibration** — its finish screen offers **▶ Next in your routine** first.
3. **🎹 Alan Broadbent warmups** (~5 min): a **stopwatch (no alarm)** + a **metronome** at 120 bpm (−5/−1/+1/+5, remembered in `pt.journal.bpm`, on/off). Pause stops both; the screen stays awake (Wake Lock) where supported.
3b. **🎧 Learn a song by ear** (Oct 27; non-jazz, before the workbook): first **pick the song** — type "Song — Artist", tap an idea (Elton John · Stevie Wonder · Tame Impala · Mac DeMarco · Pink Floyd, which fills in the artist), or pick one you've worked on (each shows its sessions, "of ~2–3", last date; mastered ones are folded away). Then a **20-minute countdown** (same timer as the workbook: ±5 min, pause, Done/Skip, notes) with **⭐ I've got it — mark mastered**. Logged as journal `item: "earsong"` with `song`, `songKey` (normalized), `songSession` (n-th session on that song), `mastered` (and `unmastered` if you uncheck a mastered song). The journal has a **Songs by ear** list (sessions, minutes, ⭐).
3a. **🎼 Alan scales** (Nov 13): 15-minute countdown with the metronome **on** by default (own tempo, `pt.journal.bpm.scales`). Journal `item: "scales"`.
3c. **🎷 Learn a jazz tune** (Nov 13): same picker as songs — type the tune or pick a past one (sessions, ⭐ mastered), choose **Transcription / By ear / Both** (`method`), 20-minute countdown with two reminders to tick: **guide tones (3rds & 7ths) through the whole tune** (`guideTones`) and **the right Alan scales through every chord** (`alanScales`). Journal `item: "jazztune"`, `tune`, `tuneKey`, `tuneSession`, `mastered`. Suggestions (Nov 13): 6 tunes from Lucas's **LL Jazz Standards** sheet (Google Drive) — "need to learn" first, then "kinda know" (`TUNES_LEARN`, `TUNES_KINDA` in practice-data.js); tunes already in the library drop off. With the key of the week on, a reminder **🔑 Also in A (if time permits)** (`inKey`).
3c0. **🔍 Find the C** (Nov 14, Lucas's favorite; first module after the calibration, 12 questions, also a ⭐ drill): a 7th chord that contains a C. He hears C absolutely, so: **where's the C** (root / 3rd / 5th / 7th) and **which quality** (maj7, 7, m7 → + m7♭5 → + m(maj7) → + °7) — together they name the chord (C = ♭3 of a m7 → Am7). Inversions from L2, drop-2 voicings from L4. Graded on the notes (any spelling of a °7 counts). Feedback: the C, the root, the arpeggio, the chord. Trial `findc`: `stim {rootPc, qual, role, chord, inversion, drop2, name}`, `roleResp, qualResp, respRoot, roleOk, qualOk, rtRole, rtQual, replays`.
3c0b. **🗣️ Language** (Dec 20; second module, ~7 min): one classic line taken in by ear with eyes closed, then carried through the keys. A voice leads (Web Speech; captions always shown; falls back to captions alone), he sings, the mic follows the line; the only taps are two answers. Dark full-screen session with ✕ exit / ⏸ pause / ⏭ skip this part. **Seven lines** (`PD.LICKS`: The Lick, bebop scale home, 7-to-3 ii–V–I, blues run-down, arpeggio + enclosure, 1-2-3-5, 3-to-♭9), **three days each** (`PD.languagePlan`, derived from completed journal entries; a redo the same day or an unfinished day doesn't advance). The line is played on the app's piano, swung, at 92 bpm, in his singing range (octaves 2–3) — no audio from real recordings is used or shipped. Parts, in this order on purpose (his data: relative singing is accurate, absolute placement runs ~60 ¢ flat — so every new key is *attempted before it is heard*):
    - **Arrive** — "Close your eyes. Picture a keyboard." From day 2: "Sing it. Any key." first; the app says which key it came back in (`recall.tonicPc` — absolute memory for the line).
    - **Absorb** — hear it → replay it inside → hear it → over its bass. The key is **not announced and is never the week's key** (so naming it is by ear, not by knowing the week).
    - **Echo** — sing it back; the line again to hold his against; one more try if it started > 50 ¢ away.
    - **Name** — eyes open: first note, then key (12-note grid); then the answer spoken, and the first note with its PP-MIDI tag.
    - **See** — watch it once, slowly: every note with its tag quietly under it and its key lit on the keyboard; then eyes closed, "play it in your mind"; then at tempo.
    - **Keys** — the week's key first, then hops of a tritone / minor 3rd (three days cover all 12 keys). Per key: palette cleanser → the key's *name* only → he sings. Within ±50 ¢: a soft unpitched "yes". Off: "a little low/high" or "that landed in X", then "it starts here" (note + tag) and once more. **Stuck? Tap the screen or press space** for the first note's tag (logged as `hint`; a helped attempt isn't counted in `k`). Then the slow tagged pass and the line over its bass to sing along.
    - **Bass** — the card trigger: per key, in time, **bass alone (its tag alongside) → he answers over the bass → both together**.
    Scoring reads only where the *first sung note* lands vs the line's first note, octave-free (`cents` = placement, the absolute part) and last − first vs the line's (`shapeCents` = the relative part). Journal `language`: `lick, lickId, lickCycle, lickDay, lickMode, mysteryPc, keyPcs, mic, recall {sung, tonicPc, cents, shapeCents, known}, echo {sung, cents, shapeCents, n, retry}, named {firstPc, firstResp, firstOk, keyPc, keyResp, keyOk}, through [{pc, cents, shapeCents, n, retry}], bassRound [{pc, cents, shapeCents}], n / k` (attempts read / within ±50 ¢). **🎵 The record** (Dec 21): per line he can add his own clip (a file he picks, cut to the line with ⇤ / ⇥); it lives only in that device's IndexedDB `pt-clips` (never synced or deployed) and plays at the start of See, after he has named the key by ear. Journal `record: true`. Headphones matter: on speakers the mic also hears the bass. Test hooks: `window.__calNoVoice`, `window.__calLangSpeed`.
3c0c. **📼 Solo, bar by bar** (Dec 21; after Language, ~10 min, at the piano): one recorded solo, a bar or two at a time, aiming at the exact feel and left-hand timing. **Source:** a YouTube link (YouTube's own embedded player via the IFrame API, nothing downloaded; `t=` in the link = the start; speeds 25/50/75/100 %) or an audio file (device-only; speeds 50–100 %, pitch kept). Set once: name, the solo's key (optional), where bar 1 starts. **Bars:** for a file the beat is found in the recording (onset autocorrelation, refined over 16 beats) and bar lines snap to clear onsets (±70 ms); for YouTube he taps the beat (median of the taps). Either way he checks it against a click (2× / ½×, 4/4 or 3/4) — **✓ The bars line up**. Nudging a bar line (◀ ▶, 30 ms) re-syncs the grid from there (`syncs`). **Practice:** Bars a–b with **⇠ back / − bar / ＋ bar / next ⇢**; **🔁 Loop** or **↔ Your turn** (it plays the bars, then the same length of silence, in time); speed; **These bars / From the top**; **🥁 Click** on the grid (keeps counting through the your-turn gap); **🎚 Left hand** (files: 650 Hz low-pass); space = play/stop (tap in the beat step). **Stuck?** 🎤 *What note is that?* (hum it → its name + PP-MIDI tag; any source) and, for files, 🎯 *Guess the note here* (harmonic sum at the playhead, C4–E6, top two with tags). **✓ Got these bars** → **the same bars in two other keys** (the week's key first if the solo's key is set, else a tritone / minor 3rd away; each with its tonic's tag; without a key: "up a minor 3rd", "a tritone away"), away from the recording → next bars tomorrow. **↻ Again tomorrow** keeps them. Stored in `pt-clips` id `solo` (`beat, bpb, syncs, posBar, lastLen, key, today`). Journal `solo`: `solo, source, yt, bars [first, last], fromSec, toSec, bpm, barsLearned, got, loops, minRate, ways [mode@speed], lh, click, keysDone, keys [{key, played}]`.
3c0d. **📖 Open Studio etude** (Dec 21; after Solo, 15 min): a picker + timer like the other library modules — name the etude (course · etude), carry on with one from before, ⭐ mark it mastered when it's clean at tempo. Journal `etude`.
3c0e. **🔑 12 keys challenge** (Dec 21; after the etude, 10 min, Open Studio): name the challenge (remembered), then round the cycle of 4ths starting from the key of the week, tapping each key once it's got; optional metronome. Journal `twelvekeys`: `challenge, keysDone, nKeys`.
3c1. **🎻 Drone** (Nov 14, 5 min, before the warmups): the key's tonic as a low drone (octaves 1–2 + a soft triangle above, low-passed); its PP-MIDI tag plays once first to prime the ear. Sing a few bars, then play what you sang. Journal `item: "drone"`, `dronePc`.
3c3. **⏱ Big beats** (Nov 14, 5 min, after the warmups) and **🥁 Drums** (20 min, at the end): the metronome's **⏱ big-beats button** makes it click only on bar 1 of every 1 → 2 → 4 → 8 → 16 bars (tap to double; then back to every beat); beat dots go dark so the time stays inside you. Journal `bigBeatsMax`.
3c2. **🧘 Practice in your mind** (Nov 13, ~5 min, right before the warmups): six cells a day (enclosures, scale fragments, arpeggios — `MIND_PATTERNS`), all in the key of the week. You see only the **note names**, imagine them eyes closed, then either **🎤 sing them one note at a time** (graded octave-free against the mic) or tap **I've imagined it**; then it plays them slowly while you sing along eyes closed, and you rate the inner version ✓ / ≈ / ✗. Journal `item: "mind"`, `cells [{pattern, key, notes, sung [{midi, ok, off}], nRight, rate}]`. New modules join a saved routine at their default spot.
3d. **⚪ Whole-tone families** (routine module, learning not testing — Nov 13): one family a day (alternating). **Listen**: the scale up and down slowly, each note's name lit with its PP-MIDI tag quietly alongside (4 passes); then **sing back** short phrases (↻ again / next phrase), focusing on each note's colour. No grading. Journal `item: "wholetone"`, `fam, family, listenLoops, phrases`. The quiz version stays a hub drill.
3d2. **↕️ Sing intervals** (routine module): 12 questions of the drill (below), journal `item: "intervals"`, `skill, n, k, level`. The anchor is the note **and its tag together, once** (was note → tag → note).
3e. **🎼 Alan scales** (Nov 13, keyed): with the key of the week on, the screen lists **today's 3 scales** (of Alan's 9 — Lydian, Dorian, melodic minor, Locrian ♮2, Lydian dominant, half-whole, altered, whole-half dim, whole tone — on I / ii / V of the key, rotating daily) with checkboxes. Logs `scales, scalesDone, scaleKey`.
3f. **⛪ Bach chorale** (Nov 13): **two days per chorale** — yesterday's comes back as "day 2 of 2" unless marked learned (↻ Another one drops it); otherwise the next chorale you haven't done from [bach-chorales.com](https://www.bach-chorales.com/) (415 harmonized chorales, Riemenschneider order), **in the key of the week first** (major + relative minor), with **Open the score ↗**, **↻ Another one**, and a list of recent ones to **redo**. 20-minute countdown, ⭐ mastered. Logs `chorale, choraleKey, choraleSession, bwv, href, choraleTonic, choraleMinor`.
3g. **🎧 Learn a pop song by ear** now suggests piano-forward pop songs **in the key of the week** (a hand-picked list of ~40 with keys from memory — double-check before relying on one).
3h. **✍️ Transcribe language** (30 min): pick **Rhythm changes / Blues** and the source (solo); reminder to take one lick into the key. Logs `source, form, lickInKey`.
3i. **📗 Bill Evans Omnibook** (20 min): pick the tune; reminders **by ear first → check with the book → also in the key**. Logs `tune, byEar, checked, inKey, mastered`.
3j. **🖋️ Write a tune** (20 min): blues, AABA, anything — ideas to tap; banner suggests writing it in the week's key. Logs `piece`.
3k. **🔁 Revisit something old** (30 min): relearn an old classical piece or take an old transcription to a new key. Logs `piece`.
4. **📘 Voicing workbook**: a **30-minute countdown** (±5 min), pause/resume, and the **same metronome** (off by default; its own bpm, `pt.journal.bpm.workbook`); at zero a few soft boops + vibration, then it counts overtime until **✓ Done**.

**Metronome sound (Oct 22: the first version was "a piercing tick"):** choose **🪵 Click** (a woodblock-like tock: 20 ms noise burst through a ~1 kHz band-pass) or **🔈 Boop** (a soft sine that drops 200 → 70 Hz in 70 ms); remembered in `pt.journal.metSound`. Neither has a steady pitch, so it never gives the ear a reference. Measured offline: old tick centroid ≈ 11.4 kHz at 0 dB → click ≈ 2.1 kHz at −12 dB, boop ≈ 310 Hz at −7 dB. It runs on its own look-ahead scheduler on the audio clock (sample-accurate). Journal entries record `bpm`, `bpms`, `metronome`, `metSound`.
5. Then free practice.

5b. **🧩 Misc practice** (Nov 13, optional — never holds up "routine done"): type anything or pick a past task (shows how many times you've done it and its last length), choose **5–45 min**, metronome available (off by default, `pt.journal.bpm.misc`). Journal `item: "misc"`, `task`, `taskKey`, `taskSession`, `targetSec`. Reachable from the routine-done screen and the hub.

**Skipping:** every row on the hub's routine card has a **⏭** that skips that step for today (logged as a journal skip); each step's own screen also has ⏭ Skip.

Any step: **⏸ pause**, **⏭ skip** (logged), **✕** (saves what you did and returns to the hub), optional **notes**.

**Timer sanity (Nov 3 review):** a timer screen left open counts real time, so entries showed 43 hours / 5 days. Since then a journal entry is **dated by its start** (not when it was closed), and logged time is **capped at target + 30 min** (stopwatch: 60 min), with `capped: true` + `rawSec`. The journal applies the same cap and start-date when reading older entries.

**Journal data** (separate from ear-training stats; synced like everything else): sessions with `kind: "journal"`, `item` (a module key, or aptest / calibration for skips), `key` (week's tonic when key-of-the-week is on), `activeSec` (time excluding pauses), `bpm` + `bpms` (warmups), `targetSec` (workbook), `completed / skipped / exited`, `note`. The AP test and calibration count as done from their own sessions. **📓 Practice journal** (hub → You) shows each day's routine — one chip per module in your order (✓ / ⏭ / ○, what you worked on, time, @bpm, ear-module score) — 🔑 the day's key, drills + minutes, notes; a library per module with a name field (sessions, minutes, ⭐ mastered); this week's minutes and the full-routine streak. A journal session done *before* an AP test marks that test `priorToday` (you'd been playing).

## ✍️ Writing (Dec 21)
A separate section (hub → Writing), not part of the routine — [writing.js](writing.js). **Folders by purpose:** 💿 the album (its name, a to-do list, the track order — drag or ↑↓), 🎓 Songwriting class, 🎵 Just a song, ❔ Not sure yet, and ＋ Folder for more; drag a card onto a folder pill to move it. Sort: recently touched / when written / title / furthest along. **A song or idea page** opens with *What it's about* and *How I'm writing it*, then what it's for, idea/song + status (idea · sketch · writing · done), written (month), cowriters and tags (chips, suggested from other songs), instrumentation, key · time · tempo, the form (sections with their own bars/time/key/chords; drag to reorder), notes (🎤 dictate — "key of E flat, three four time, 96 bpm" fills the fields), 🎙 voice memos, and files (sheet music, mp3/demo, live recording — or drop files anywhere on the page). Each song gets its own colour. Stored on this device only (IndexedDB `pt-writing`: `items`, `files`, `meta` [album, folders]); not synced yet.

## ↩ Misclicks
After any graded answer in any game (shown with the feedback since Nov 14), a small **↩ misclick?** button (3 a day per device, counter shown). Tapping it marks that answer `misclick: true` (+ `misclickAt`): it stays in the log but is left out of every score, level, calibration summary, the coach and `analyze()`; the ear model shows how many you've flagged and how many of those were wrong answers (`analyze().misclicks`). In the Daily AP test, where nothing has been revealed yet, a misclick lets you **answer again**: the flagged tap and the re-answer (`redo: 1`) are both logged, and the result uses the re-answer.

## ⭐ Favorites
Imagine & sing, Neighbors, Tag at home? and Inner tuner (`FAVORITES`) are listed first in the hub with a ⭐ and get a standing +0.3 coach boost (Neighbors keeps its own +0.35).

## 🧪 Daily AP test — 5 notes (10 before Oct 20), no answers shown (do it first)
Lucas: "some testing without the reveal if I'm right or not, to make it only an AP test, not relative pitch." A separate card at the top of the hub, ~1½ min.
- **10 different notes**, piano, random octaves **3–5** (one fixed octave would let "sounds low → C-ish" act as a cue). **Cleanser before every note**, so you can't compute an interval from the previous test note.
- **Nothing is revealed or named during the test** — no right/wrong, no feedback note, no tag; the tapped key just turns purple ("✓ logged"). Replay (1×) is allowed. No anchor pop-ups. The session's sound log verifies it: zero sounds heard with a name.
- **The answers are shown only at the end** (score, each note vs your answer, within-a-semitone count), plus your first-test-of-each-day bars.
- **Data:** session `kind: "aptest"`, `testOfDay`, `priorToday` (anything else trained earlier today), `priorKinds`, `minutesSinceTraining`; trials `station: "aptest"`, `stim: {pc, oct, midi, timbre, wash, feedback: false}`.
- **Analysis (`analyze().apTest`):** the **first test of each day** is the progress line (retakes are kept apart); "clean" = first thing, before any named notes that day. Also within-a-semitone, error direction, per note, RT, and the gap vs naming *with* answers shown (`vsTraining`). It's the top line of the ear model and the first scorecard row. The hub and coach say to take it before anything else.

## Daily Calibration — protocol v10 (~6½ min, 10 stations + 3 ⚓ pop-ups)
**v10 (Nov 13):** Attune → Imagine & sing ×6 → **Tune the knob ×3** → Song anchors 3 → Tag at home? 3 → Blindfold naming 6 (4 core) → **Flash naming ×4** → Neighbors 3 → What key? 2 → Lock it in 1. Inner tuner moved to drills (still a favourite); Tune the knob measures the same thing (where the imagined note sits) with a continuous answer.
- **🎛️ Tune the knob:** cleanser (detuned) → a note name → imagine it → drag a slider that bends a sustained synth tone (sine/triangle) until it matches what you hear inside → ✓. The slider spans ±300¢ around a centre shifted at random by up to ±150¢ off the true pitch, and starts ≥60¢ away, so its position gives nothing away. Logged: `errCents` (= setting − true pitch, signed), `absErr`, `stim.shift/start/lo/hi/tol/voice/oct`, `touches`, `moves`, `rt`. `correct` = |err| ≤ tol (50 → 15¢ by level; for levels only). Octave 3 at L1–2 (his singing range), 3–4, then 3–5. The point: compare the knob bias with the sung bias (−30 to −45¢). Same offset → the inner template is flat; knob centred → it's the voice. `analyze().indices.knob`: mean/median bias, median |error|, by note, by octave.
- **⚡ Flash naming:** Blindfold naming with a time limit from note onset (2.5 s at L1 → 1.2 s at L5; a draining bar shows it). A late answer is a miss (`late: true`, `resp: null`). Logged `stim.windowMs`. Why: fast answers are right ~70%, the 3–6 s zone is near guessing; this trains the instant route. `analyze().indices.flash`: accuracy, late rate, in-time accuracy, median RT, by window; scorecard row (1/12 baseline).

**v9 (Oct 22, Lucas: "calibration is too long … just imagining a note and singing it should be best"):** Attune → **Imagine & sing ×6 (self-paced)** → Song anchors 3 → Tag at home? 3 → Inner tuner 3 → Blindfold naming 6 (4 core) → Neighbors 3 → What key? 2 → Lock it in 1, with 3 anchor pop-ups. **Hold it and Find the note are drills only now.** The station list below describes each station; counts are as above.
**Imagine & sing is self-paced (v9):** no countdown — the name appears, you take as long as you need to find it in your head, then tap **"Got it"** (then sing if 🎤 is on, or rate yourself). `imagineMs` logs how long that took; `stim.selfPaced: true`, `secs: null`. The ear model's Inner pitch card shows the median time, and on-target vs off.


0. **Check-in**: energy, music heard today, headphones vs speaker.
1. **Attune**: today's note → its PP-MIDI song tag → note, three times.

**Today's note (daily anchor).** The anchor rotates: each day it's your weakest note that hasn't been the anchor in the last 11 days, so all 12 get a turn every 12 days, weakest first. "Weakest" is computed only from trials before today, so it can't drift mid-day. Once a calibration records it, it sticks for that day. A hub toggle switches back to "always C." Attune and Anchor lock use it, and sessions/trials record `anchorPc`.
2. **Song anchors**: learn your 2 weakest notes (note · tag · note), then 3 recall trials, all **bare note → tag** since v5: hear the plain piano note, recall its tag, name it. (Tag → note was 95% in 1.7 s: recognizing the *song* gives the name whatever its pitch. It stays in the drill at L1 for learning the tags.)
2b. **Imagine & sing** (back in v8, right after the tags — Lucas: "that's how I get my inner ear audiating and engaged"): 3 questions — see a note name, hear it inside, then sing it (🎤 on: the mic grades you in cents) or rate yourself. It was drill-only in v5–v7; ≤v4 it was station 3.
3. **Tag at home?** (v5): 4 tags, half shifted — is it at its real pitch? (see *Drills*)
4. **Inner tuner** (v5): 4 imagine-then-judge questions (see *Drills*); it measures the internal template without a mic.
5. **Blindfold naming**: the diagnostic core (below). **10 questions since v5** (was 6–8): 6 **core** (middle octave, piano, cleanser, cold note — exactly the "same test every day" condition, logged `core: true`) + 4 from the usual randomized mix (no-cleanser, pure tone, octave spread).
6. **Neighbors** (v4): 4 next-door questions (see *Drills*). It joined the calibration because it measures chroma with no reference in any octave and timbre, which you can't fake with your vocal range. Its calibration level starts one step below where the Neighbors drill had got to, not at L1.
7. **Hold it**: keep a note alive for 4–7 s (L1) → 10–18 s (L5), then: **the same note, or a different note?** (v6; Lucas: "too focused on making the note slightly different".) Different notes are ≥3 semitones away at L1, ≥2 at L2–3, and from L3 a share (30% → 60%) are semitone neighbors. Half the holds play **stray notes** in the gap (never the held note's or the probe's name), half play noise. ≤v5 the probe was 60¢ → 12¢ off; that data is kept apart (`probeKind`).
8. **What key?** (v7, replaces Octave twins — Lucas: "too easy and pure relative pitch"): 3 questions. A chord or short progression → name the key (12 keys). L1 major triad in root position → L2 any inversion, octaves 3–4 → L3 major or minor → L4 a I–IV–V–I progression → L5 varied progressions (I–vi–IV–V–I, ii–V–I, I–IV–I–V–I), voiced close around the tonic and always ending on I. Cleanser first; answer any time (answering stops the rest of the progression); replay 1×. Feedback: the last chord again, then the root's note · tag · note. Goal: learn chords by their overall color, not note by note.
9. **Find the note** (3 since v5): "there's an E♭ in this chord — bottom, middle or top?" Higher levels add inversions, then dim/aug, then spread voicings.
10. **Lock it in**: your weakest notes, note · tag · note.

**Every answer, in every station, ends with note · song tag · note.** The tags are 0.74 s, so this costs little time. Ending on the labeled note keeps the "last heard note" clean for the relative-pitch test.

**⚓ Anchor pop-ups (v3).** "Is this exactly today's note?" is no longer a block. Back to back, the answer was easy: you could still hear the anchor from the previous question. Instead it pops up at random:
- **In the calibration:** 5 checks (7 when anchor is the focus) at random points between other stations' questions, never back to back, and not in the first two questions.
- **In every drill:** after at least 3 questions, a 22% chance per question.
- **Scoring:** a pop-up keeps the host drill's header, hides ⏫/⏬, and doesn't count toward the drill's stats.
- **Logged:** each pop-up records `popup, host` (what it interrupted), `sinceAnchorMs` (time since you last *heard* the anchor), and `trialsSinceAnchor`. Together these measure **how long today's note survives in memory**.
- ≤v4: lures were in cents and tightened with level (±300¢ … ±30¢). There is no standalone Anchor lock drill anymore.
- **v5 (Lucas: "too focused on being out of tune"):** 50/50 **today's note or a different note**, played on piano, no cents. Lures are ≥3 semitones away at L1, ≥2 at L2–3, and from L3 a share are semitone neighbors (25% → 50%); octaves spread with level. **Say "no" and you name the note** (12 keys) or tap **🤷 not sure**. Logged: `lureKind: "note"`, `lureSemis`, `offsetCents` (= semitones × 100, so old cent-based summaries still read), `guess` (pc or "idk"), `guessCorrect`, `rtGuess`. Analysis keeps versions apart: `anchorLock.current` (note lures, + guesses and false alarms by semitone distance) vs `anchorLock.cents` (≤v4); the scorecard has a row for each.

**Pacing and responses (v3).** Lucas's notes: a game replayed the just-answered note straight into the next question (a forced relative-pitch shortcut), some games had no replay, and you couldn't answer the moment you knew. Now:
- **Breather:** 0.7 s of silence before each question's first sound.
- **Song anchors** use the cleanser at every level. That station was the culprit: at L1–2 the next tag followed the last note directly.
- **Blindfold naming**'s deliberate no-cleanser trials (the relative-pitch test) get a **1.8 s** gap, logged as `preGapMs`.
- **▶ replay (1×)** in Blindfold naming, Neighbors, In tune?, anchor pop-ups and Song anchors. It's logged as `replays`. Hold it gets none, since a replay would defeat the memory test.
- **Answer the instant you know:** buttons are armed at **note onset**, and RT is measured from onset (`rtFrom: "onset"`). Before v3 the buttons were visible but dead until a fixed delay passed, a CSS bug where `display` overrode `[hidden]`; that's now fixed.
- ✕ / ⇄ unwind immediately even mid-feedback, with no stray notes.

**Version history:**
- **v1** (first week): no Song anchors station, tags only at the end, hold = ±1 semitone through noise, anchor lures in whole semitones, always C.
- **v2:** Song anchors, cents-level hold/anchor, rotating daily anchor, tuning-cue fixes.
- **v3:** pop-ups, pacing, replay, RT from onset.
- **v4:** Neighbors station in the calibration; Neighbors trios (three next-door notes, names shown only once the note sounds); coach weights Neighbors up.
- **v10:** Tune the knob (in Inner tuner's calibration slot) + Flash naming.
- **v9:** ~6 min: Imagine & sing first ×6 and self-paced; Hold it + Find the note → drills; fewer reps elsewhere (naming 6 with 4 core, pop-ups 3).
- **v8:** Imagine & sing back in the calibration, right after Song anchors.
- **v7:** What key? replaces Octave twins (retired; its data stays); misclick flag; favorites first in the hub with a coach boost.
- **v6:** Hold it probes are the same note or a different note (no cents).
- **v5:** cold draws; naming core (10 naming per calibration); Song anchors bare-only in the calibration; new games Gut & check, Inner tuner, Tag at home?, Name or hold?; anchor pop-ups use whole-note lures + "which note?"; Imagine → drills; Triangulate retired.

Every record carries its `protocol`. Compare like with like.

**Cold draws (v5) — why and how.** The Oct 13 review found Neighbors was riding on short-term memory: every answer ends with its note named (note · tag · note), and with 12 notes cycling, the next question's answer had often just been heard. Answer heard named in the last minute → 78% (25/32); not → 50% (30/60).
- A question is **warm** if any of its notes (the target; for Neighbors every choice) was heard *with its name showing* in the last 60 s (`WARM_MS`); otherwise **cold**.
- **Cold draw:** naming, Neighbors, Gut & check, Inner tuner and Tag at home pick a cold note when one exists (Neighbors: a cold *target* first, then a position whose other choices are cold too). With no cold option it takes the **stalest**.
- **Policy:** always cold in the calibration; **75% cold / 25% free** in drills, so the warm-vs-cold contrast stays measurable.
- **Logged** on every such question: `stim.draw` (cold | free), `stim.warm`, `stim.warmAgoMs` (ms since the freshest of its notes was heard named; null = not this session), and for Neighbors `stim.targetWarm`.

**Comparing across protocols (how v5 data meshes with older data).**
- Nothing old changes meaning; v5 only adds fields. Every record has `protocol`, and the ear model marks ◆ on the first day of each protocol.
- **Warmth is one definition for all data:** v5 logs it; for v3.5–v4 sessions (which saved a `soundLog`) `warmOf()` rebuilds it from the log with the same 60 s rule; older trials are "unknown" and stay out of cold-only numbers. The Neighbors headline and its scorecard row are cold-only (old rebuilt + new logged, pooled).
- **The progress line is unchanged:** naming in octave 4, piano, cleanser on. v5's core questions meet that definition exactly, so they extend the old line (6 a day instead of ~3). Naming accuracy barely moved with warmth (71% vs 69%), so cold core targets shouldn't create a step; check `fixedNaming.cold` vs `.warm` if one appears.
- **Song anchors are split by direction everywhere** (`kind`: cue2note vs note2cue). The calibration's overall song score drops in v5 because it's now all the hard direction — compare `noteToCue` across protocols, not the station total.
- **Daily cold reading** (overall calibration accuracy) changes composition whenever stations change; read it within a protocol (◆ marks).
- Retired/moved stations keep their old data: Triangulate (drills ≤ v4), Imagine in the calibration (≤ v4).

### The palette cleanser
A quiet scatter of random atonal notes before each absolute trial. Intervening *tones* (not noise) disrupt pitch working memory (Deutsch), so it wipes the last labeled note and you can't count from it.

**Tuning-critical trials have no hidden cues** (protocol v2.1: In tune?, Hold it, and Anchor lock at cent-level lures). Lucas spotted that off notes were easy. There were two leaks:
1. The cleanser played *in-tune* notes, giving a tuning grid to judge the next note against.
2. Detuned piano samples sound subtly "processed."

The fixes:
- These trials use a **detuned cleanser** (each scatter note randomly ±50¢), so no grid is left behind.
- In-tune and off notes are played by the **same synth voice**: a random pick of triangle / sine / fmsine / amtriangle, at ±2 dB. No sample repitching, so pitch is the only difference.
- `stim.voice` is logged on every one of these trials.

### Embedded experiments (why the data can reveal mechanism)
Conditions are **stratified-randomized within each block**, in calibration and drills alike:

| Station | Manipulation | Share | Isolates |
| --- | --- | --- | --- |
| Naming | cleanser **skipped** | ~30% | relative-pitch leak |
| Naming | **sine** instead of piano | ~20% of cleansed | timbre-bound vs general memory |
| Naming | octave from a level-dependent set | all | register / height cues |
| Hold it | **stray notes** vs noise in the gap | 50/50 | holding the *sound* (echoic) vs the *name* (labeled) |
| Anchor / In tune | target vs lure | 50/50 | template precision |

These proportions don't change with level, so the indices stay comparable over weeks.

## Drills
Each skill also runs as an **endless adaptive drill**, launched from the hub, the coach, or "Keep training" after a calibration.
- **In-drill staircase:** 3 right in a row → level up; 2 of the last 3 wrong → level down.
- **😴 too easy / 😵 too hard:** move one level immediately. Logged as events — this is data too.
- **✕** ends the drill (shows a summary plus the coach's next pick); **⇄** switches drills mid-trial.
- **Check-in every 12 questions:** a card with this set's accuracy, level and best streak, plus **this drill's score over time** (daily accuracy bars, all runs, today highlighted, and level history). Choices:
  - **Keep going**;
  - **⇄ Next: [coach's pick]**, with the reason, which jumps straight into it;
  - **📊 Full ear model**.

  Each choice is logged as a drill event `{type: "checkpoint", choice: go|next|history, atTrial, accSoFar}`. The drill's `endReason` becomes `next` or `history` when used.
- Drill levels are stored per skill (`pt.cal.drillLv`) and start from the calibration level. Drills **never** change calibration levels.
- **In tune?** is drill-only: is this note exactly on a pitch, or ±50¢ → ±10¢ off?
- **Triangulate 🧭** — **retired in v5.** It asked you to imagine an assigned anchor and find a mystery note from it. Exact accuracy was 31% vs 64% for plain naming (p≈.002) with the same ±1 rate (77% vs 80%) at 9.6 s a question: stepping out from the anchor turned close guesses into off-by-ones. Its data stays in the ear model; Gut & check tests the underlying idea directly.
- **Gut & check ⚡** (v5, drill): name the note on instinct — that **gut** answer is locked in — then check it with your inner MIDI and **keep it or tap a different note**. Logged: `gut, gutCorrect, resp` (final), `correct, changed, rt` (gut, from onset), `rtCheck` (gut tap → final), `errGut, errSemis`. Analysis: gut vs final accuracy, wrong→right vs right→wrong, which way changes go. Motivation: slow naming misses ran sharp (16/20, p≈.01) while fast ones were balanced — this shows whether the deliberate check adds information or costs it.
- **Inner tuner 🎛️** (v5, drill + calibration): cleanser → "imagine E♭" (3 → 2 s) → a synth tone **off true pitch** by ±150/100¢ (L1, since Nov 3; was ±100/70) … ±35/20¢ (L5), in **octave 3 at L1–2** (Lucas imagines in his singing range; at ±70–100¢ in octave 4 the answers were at chance and falling), sharp and flat balanced → **higher or lower than what you imagined?** Graded against *true* pitch, so feedback pulls your imagery toward it. Over many questions the 50% point (PSE, fit per note when ≥8) is where your imagined note actually sits — no mic. Logged: `pc, oct, cents, voice, secs`; `resp` up/down.
- **Name or hold? 🏷️** (v5, drill; Lucas's idea): a note plays and you hold it through noise or stray notes (4–7 s at L1 → 12–20 s at L5, more stray notes). **Half the time its name is shown** while it plays; the probe is the same note or a **full semitone** off (so remembering just the name can work). Fully crossed 2×2×2: named/unnamed × noise/stray notes × same/different. After answering, an optional 4-second prompt: did you hold **the sound, the name, or both**? (On unnamed trials "the name" means you named it yourself.) Question: does the name help — and does it help most under stray notes, which wipe a sound memory but not a label? Compare with *Hold it* (unnamed, cents-level probes).
- **Tag at home? 🏠** (v5, drill + calibration): a PP-MIDI tag plays, half the time shifted (±200¢ L1, ±100 L2 … ±50/35¢ L5) — **is it at its real pitch?** Every version, including home, goes through the same granular player (`player: "grain"`) at the same speed, so texture and tempo can't give a shift away. Tests whether the tags carry pitch, not just their tune. Logged: `pc, cents, home, variant, player`.
- **🧪 Work in progress (Nov 14, own fold in the hub):** **Choir 🎧** — SATB in stereo (bass + tenor left, alto + soprano right), in the key of the week; sing your voice and follow it through 2–4 chords (I–IV–V–I or I–vi–ii–V7); mic-graded or self-rated (`choir`: `stim {voice, prog, line}`). **Triad web 🕸️** (after Aimee Nolte) — one triad (mostly the key's own): sing a voice / name the interval between two voices / which voice is the root; reveal plays every voice with its name and PP-MIDI tag (`triweb`: `stim {qual, inversion, chord, kind, pair, voice, ivAns, rootIdx}`). **Tag families** — placeholder card (4 tags per note, cut from songs Lucas names).
- **Saving can't hang (Nov 14):** every IndexedDB step times out (4–6 s), drops the stale connection (iOS Safari after backgrounding) and falls back to localStorage; Done/Skip disable themselves and show "Saving…" so one tap is enough.
- **Tucked away (Nov 13):** Gut & check, Name or hold?, Hold it, Find the note and In tune? (`TUCKED`) moved under **More drills** in the hub — rarely played or judged weak. Nothing deleted; data stays.
- **Gut & check** now has **▶ Hear it again** after the gut answer (as many times as you like while checking); logged as `checkReplays`.
- **Pick apart 🎹** (Nov 13, drill): an interval or chord plays; **name every voice**, bottom to top (with 🎤 on you can sing each one first). L1 two notes → L2 2–3 → L3 triads → L4 3–4 + inversions + 7ths → L5 4 voices, spread. Correct only if every voice is right; also logs per-voice results and `transposed` (every answer off by the same k ≠ 0: right shape, wrong place — relative hearing). Reveal: each voice with its name, then the chord.
- **Whole-tone families ⚪** (Nov 13, drill + routine module): the two whole-tone scales as two entities — the **C family** (C D E F♯ G♯ A♯) and the **D♭ family** (C♯ D♯ F G A B). "Which family?" for a note (L1 with both home notes as named anchors), 3-note phrases from L3, wider octaves and shorter notes later; with 🎤 on, some questions are **sing-back** (home note + a phrase, sing its last note). Feedback plays the family up and back to the note, named.
- **Sing intervals ↕️** (Nov 13, drill + routine module): a named note with its tag plays → "sing a whole step down" etc. L1 half/whole steps → … → L5 every interval to the octave, up and down. Graded by the mic, or self-rated (✓/✗) without one.
- **Neighbors 👯** (drill + calibration station since v4): "Is this E♭ or D?" Next-door chroma with no reference.
  - L1 whole-step pair → L2 semitone pair in octaves 3–5 → **L3 trio**: three next-door notes (e.g. D, E♭, E) whose names only appear once the note sounds → L4 trio + octaves 3–5 + random synth timbres → L5 trio + 0.5 s notes in octaves 2–6.
  - Why the reveal: with the names on screen first you can pre-imagine the candidates and just compare. Revealing them at the note forces recognition first, then a short check among three. RT is from onset, as everywhere.

## The coach (`suggestDrills` in [calibrate-data.js](calibrate-data.js))
Rule-based, from your data:
- No calibration today → **calibrate first.**
- Otherwise each skill is scored:
  - base score: 1 − accuracy over the last 3 days;
  - **+** if it hasn't been drilled in 2 days;
  - **−** if you drilled it in the last 20 minutes, or flagged it "too easy" today.
- Mechanism flags raise a skill and become its stated reason:
  - relative-pitch leak → Blindfold naming;
  - hidden anchor → naming;
  - timbre lock → naming;
  - stray notes wreck your holds → Hold it;
  - weak notes → Song anchors;
  - slow naming misses lean sharp (≥70%) → Gut & check; sung template off by ≥15¢ → Inner tuner;
  - ≥40% of naming misses are next-door notes → Neighbors.
- **New games get a nudge** so they collect data: Gut & check +0.2, Inner tuner +0.15, Name or hold +0.15, Tag at home +0.1. **Neighbors and naming are judged on cold questions** once there are ≥6 in the last 3 days.
- **Neighbors is weighted up (+0.35) while you're building.** It's pure chroma recognition with no reference, in any octave and timbre. A specific diagnosis (like a relative-pitch leak) can still outrank it.

## Doing it several times a day
Every run is stamped with `localDate` and `sessionOfDay` (1, 2, 3…).
- **Daily progress uses the first completed calibration of each day** (the cold, unpracticed reading). Later runs are practice and show up separately ("run of the day" in context).
- **Calibration levels move at most one step per day:** that day's runs are pooled, then ≥80% → up, ≤50% → down.
- Mechanism indices use all trials. The contrasts are randomized within trial, so more trials = more power, not bias.

## The adaptive program (`makePlan`)
- **Per-station level 1–5** from the per-day staircase above. One table (`paramsFor`) drives calibration and drills:
  - hold cents and length;
  - anchor lures;
  - naming octave spread;
  - twins offsets;
  - triad inversions;
  - song-anchor choices (4 → 6 → 12, then bare-note recall, then cleanser);
  - imagery prep time;
  - in-tune cents;
  - Neighbors choices (pair → trio), octaves, timbre, note length.
- **Weak notes oversampled:** Beta-smoothed error over the last 200 naming + song-anchor trials.
- **Budget:** the weakest station over the last 3 calibrations gets +2 trials, the strongest −1.

## Data
Everything is written the instant a trial completes, to IndexedDB `pitches-calibration` (with a localStorage fallback). Partial calibrations and every drill are kept. Old v1 records are read as-is (no migration needed).

**Export:** Hub → 📊 Your ear model & data → **Export JSON** (full bundle + analysis) or **CSV** (one row per trial; nested fields flattened to `stim_*` / `sing_*`). On iPhone it opens the share sheet → AirDrop to the Mac.

## Account sync (phone ↔ laptop)
**Setup:** none beyond signing in. On each device, open the hub → ☁️ **Sign in with Google**. You'll come straight back to the hub. Your Pitches profile (name + photo) must exist, which it already does if you've used the main app.

**Where the data lives:** no extra table and no SQL. Sync rows are packed (40 per record) into **private self-addressed records** in the app's existing `messages` table, with sender = recipient = you. That table's row-level security only lets a row's sender or recipient read it, so only your login can see them. They're tagged `CALSYNC1` and filtered out of every DM view. The server sets `created_at`, which makes incremental pulls reliable.

How it works:
- **Local first.** Everything is written to the device's IndexedDB instantly, so training works with no signal and syncs when you're back online.
- **When it syncs:** opening the hub pulls then pushes; **opening the ear model syncs first (up to 8 s)**, so it never shows one browser's stale slice; every finished calibration or drill syncs again; during a run, trials trickle up every ~45 s.
- **The ear model says what it's showing:** a coverage line with sync status, how many sessions from how many devices/browsers, and the latest run's time. It turns amber when sync was skipped or failed.
- **Push:** this device's own records, changed since its last push. The store is append-only, so an updated session is simply re-sent and the newest version wins.
- **Pull:** every record the server stored since this device's last pull.
- **No sync loops.** Pulled records carry an internal `_pulled` flag and are never pushed back. A device never overwrites its *own* sessions with cloud copies.
- **Follows you across devices:** drill levels (from the latest drill session of each skill, on any device), the streak (calibration days from any device), the coach and the ear model.
- **Device tags.** Every session carries `device {id, kind: phone|desktop}`, so the analysis can compare phone vs laptop.
- **Tested:**
  - `tools/test-cal-dmstore.mjs`: the adapter against a mock Supabase that enforces the real RLS. Checks chunking, incremental and paged pulls, that DMs and other users' rows never leak in, and that the DM views stay clean.
  - `tools/shot-sync.mjs`: two simulated devices sharing a fake server. Each device's runs appear on the other, levels follow, idle re-syncs upload nothing, and pulled rows are never re-uploaded.
- Export pulls first, so it includes every device.

### Sessions
- Calibration: `kind: "calibration", protocol, localDate, sessionOfDay, dayIndex, checkin, plan, summary {skill:{n,k}}, completed, durSec, env, device {id, kind}`
- Both kinds also store the session's full **sound ledger**:
  - `soundCounts {heard[12], labeled[12], bySrc {n, c, t, d}[12]}`: per-note totals;
  - `soundLog`: one row per sound, `[msFromStart, midi, src, labeled 0|1, cents]`.
  - `src` is n = question/feedback note, c = cleanser, t = PP-MIDI tag, d = hold distractor.
  - A sound is `labeled` when its name was on screen: feedback after you answered, Attune / learn / Lock-in, and the Imagine reveal.
- Drill: `kind: "drill", skill, startLevel, endLevel, events [{t, type: tooEasy|tooHard|autoUp|autoDown, from, to, atTrial}], n, graded, k, bestStreak, endReason (end|switch|exit), durSec`
- v1 sessions have no `kind` and count as calibrations.

### Trials
Common fields: `id, sessionId, mode (calibration|drill), protocol, station, gi, ti, t, hour, dow, level, correct (true/false/null), rt (ms from note onset → tap, v3+), rtFrom, replays`.

**`ctx`: what you'd heard before each question.** It's computed from sounds *before* the question started, so the question's own note and feedback don't count.
- **Target and timing:**
  - `targetPc`: the note being asked (target / targetPc / pc, by station);
  - `startAt`, `askAt`: question start, and when the answer buttons were armed (≈ note onset);
  - `gapMs`: from your last answer to this question's start; `onsetGapMs`: from your last answer to this note sounding;
  - `questionNo`: this question's number in the session.
- **Repeats:**
  - `prevTargets` / `prevStations`: the last 3 questions;
  - `sameRun`: how many questions in a row just before this one asked the same note;
  - `askedBefore`: how many times this note was already asked this session.
- **Exposure:**
  - `heardBefore` / `labeledBefore`: times this note had sounded this session, at all and with its name showing;
  - `sinceHeardMs` / `sinceLabeledMs`: time since it last sounded, and since it last sounded labeled;
  - `soundsBefore`: everything heard this session before this question.

These let analysis separate **pitch memory** from **classification**. Example signs of memory: a run of repeats, or the note heard labeled a few seconds earlier. Also look for relative-pitch use from recently heard references and whether cleanser exposure matters. The test `tools/shot-v5.mjs` recomputes every trial's ctx from the session `soundLog` and checks that they match exactly.

| station | `stim` | other |
| --- | --- | --- |
| attune / lockin | `pc` | — |
| cue | `pc, kind (learn / cue2note / note2cue), choices, cleansed` | `resp` |
| imagine | `pc, secs` | `resp` (sung / nailed / off), `sing {ok, hz, midi, cents, oct}` |
| anchor | `pc, anchorPc, isAnchor, offsetCents, oct, voice` (v1: `offset` semitones, anchor always C) · v5: `lureKind, lureSemis` | `resp` yes/no · v5: `guess` (pc / "idk"), `guessCorrect, rtGuess` |
| nhold | `pc, oct, dur, labeled, interference, distractors, same, probeSemis, voice, draw, warm, warmAgoMs` | `resp` same/diff, `strategy` (sound / name / both / null) |
| name | `pc, oct, midi, wash, timbre, prevMidi, prevPc, prevInt` | `resp, errSemis` |
| hold | `pc, dur, same, probeCents, interference (noise/tones), distractors, voice` (v1: `probeOffset`) · v6: `probeKind: "note", probeSemis, probePc` (`probeCents` = semitones × 100) | `resp` |
| twins | `a, b, offset, octs, oddSlot, notes` | `resp, replays` |
| triad | `rootPc, quality, inversion, spread, chord, targetPc, posIdx` | `resp, replays` |
| tune | `pc, oct, inTune, cents, voice` | `resp` in/off |
| key | `pc = keyPc, kind (triad/prog), quality, inversion, prog, oct, chords, draw, warm, warmAgoMs` | `resp, replays, errSemis` |
| any (v7) | — | `misclick, misclickAt` (flagged slip); AP test: `redo` |
| tri | `anchor, target, dist, oct, midi` | `resp, replays, errSemis` |
| pair | `pc, set` (low → high; `pair` is the same list, kept for old readers)`, nChoices (2/3), pos (target's index in set), reveal (names shown only at the note), step, oct, timbre, dur` · v5: `draw, warm, targetWarm, warmAgoMs` | `resp, replays, errSemis` |
| name (v5 adds) | `core, draw, warm, warmAgoMs` | — |
| gut | `pc, oct, midi, timbre, wash, draw, warm, warmAgoMs` | `gut, gutCorrect, resp, changed, rt, rtCheck, errGut, errSemis` |
| tuner | `pc, oct, cents, voice, secs, draw, warm, warmAgoMs` | `resp` up/down |
| taghome | `pc, cents, home, variant, player, draw, warm, warmAgoMs` | `resp` home/shifted, `replays` |
| voices | `root, quality, size, inversion, spread, chord, pcs, oct, draw, warm, warmAgoMs` | `voices` [{pc, resp, correct}], `nCorrect, transposed, resp` (joined), `replays` |
| wt | `pc, fam (pc % 2: 0 = C family), kind (note/phrase/sing), anchor, phrase, oct, draw, warm, warmAgoMs` | `resp, replays, sing` |
| isng | `pc, from (midi), semis (±), size, name, target, oct, draw, warm, warmAgoMs` | `resp, sing` |
| gut (Nov 13 adds) | — | `checkReplays` |

## What `analyze()` estimates
Validated against simulated listeners in `tools/test-cal-analysis.mjs`.

| Index | Method | Reads as |
| --- | --- | --- |
| Scorecard | each station's accuracy, Wilson 95% range, and chance (per-trial: 1/12, 1/choices, 1/3; yes/no tasks: the more common answer's rate). Leaky versions excluded: anchor block (non-pop-up), In tune? without `voice` | what's clearly above guessing |
| Progress (fixed test) | naming in octave 4, piano, cleanser on, per day; slope over days with ≥4 trials | improvement that difficulty changes can't fake |
| Daily reading | first completed calibration per day, at that day's levels; ▲ marks days a level went up | real progress, not same-day practice (read with the ▲s) |
| How you know a note | naming and Neighbors accuracy by answer time (<1.5 / 1.5–3 / 3–6 / >6 s) | fast + right = recognition; slow + right = generate-and-compare |
| Relative-pitch leak | acc(no cleanser) − acc(cleanser), 95% CI; perseveration | >0 → computing from the last note |
| Hidden anchor | RT ~ distance from each of 12 notes; permutation p | slope at X → counting from X; flat → direct recognition |
| Gut vs compute | median RT correct vs wrong; % fast-correct | fast + right = categorical |
| Song anchors | tag→note vs bare-note→tag accuracy, per note | association strength; the bare direction is the AP bridge |
| Hold it | noise − stray-notes accuracy (tone-interference cost); accuracy by semitone distance (v6) or by cents (≤v5). Versions kept apart: `hold.current` (note) vs `hold.cents`; the headline switches to the note version at 8 holds | big cost → holding the sound, not the name |
| In tune? | accuracy by cents off; fixed version only (`stim.voice`) | tuning-template resolution |
| Mental anchors | Triangulate accuracy + RT per imagined anchor; by distance | which internal reference notes you can actually use |
| Neighbors | **cold vs warm** (any choice; and target-only), 2-choice (semitone vs whole step, per pair) and trio (overall, middle vs edge, per set) | real chroma (cold) vs short-term memory (warm); muddy boundaries |
| Gut & check | gut vs final accuracy; wrong→right, right→wrong; change direction; error direction gut vs final | does the slow check help? |
| Inner tuner | logistic fit of P(higher) vs cents → PSE (overall, per note); accuracy by size | where imagined notes sit, in cents |
| What key? | accuracy for chords vs progressions, major vs minor, per key; misses a 4th/5th off (related key) vs a semitone vs a third | chord color learning |
| Tag at home? | home called home; shifted caught, by size and direction | do the tags carry pitch? |
| Name or hold? | named vs unnamed accuracy (95% CI), split by noise vs stray notes, by hold length; accuracy by self-reported strategy | is a name a better memory than the sound? |
| Timbre lock | piano − sine | >0 → piano-bound |
| Register cues | accuracy spread across octaves | height vs chroma |
| Chroma | octave twins by offset | — |
| Inner pitch | sung signed cents bias / abs error | template drift |
| Anchor precision | pop-ups only: accuracy, hit rate (per anchor note), **by time since last heard** (<1 min / 1–5 min / >5 min), false alarms by lure cents; the old block is kept apart as `legacy` | how sharp each daily anchor is, and how long it lasts |
| Confusions | top true→answered pairs; mean signed error | semitone vs tonal confusions |
| Context | time of day, energy, music today, run of the day, mode, device (phone vs laptop), warm-up | when your AP is best |

## Analysis handoff (for Claude, when asked)
**Standing brief from Lucas:** after about a week of data, don't wait to be told what's too easy. Find stations or levels at ceiling (or flagged 😴 too easy), **diagnose why**, and design a creative fix.

The usual cause is a cue leak that lets a non-AP strategy pass. Examples so far:
- the anchor echo in a back-to-back block;
- an in-tune cleanser that left a tuning grid;
- detuned piano samples that sound "processed";
- the last note replayed straight into the next question.

Check ceiling accuracy, RT distributions, replay use and "too easy" events by station × level × protocol.

Using `ctx`:
- **Memory vs classification:** compare accuracy on `sameRun > 0` or short `sinceLabeledMs` trials (memory-assisted) against cold ones (`labeledBefore = 0`).
- **Exposure effects:** check whether `heardBefore` (e.g. from cleansers) helps or hurts.
- **Pacing:** look at how `onsetGapMs` relates to accuracy and RT.

These are *candidate* explanations to test, not conclusions.

1. Export JSON (from the device you use, or the Mac browser if the cloud backup is on). Drop it into `calibration-data/` in this repo; that folder is gitignored and never committed.
2. Ask Claude to "analyze my calibration data." The plan:
   - check data quality per protocol version: sessions, trials per condition, RT outliers, v1/v2 split;
   - fit mixed-effects models (correctness ~ cleanser × timbre × octave, plus hold interference × cents; random intercept per session and per day) and RT models on correct trials;
   - use the cold-reading series for learning curves, and the drill logs for within-day practice effects and what "too easy" really meant;
   - write down the **current best model of how Lucas produces pitch names** (e.g. "anchors on E, computes up to a 4th, tag recall strong for C/E/G but weak for sharps, holds the name not the sound");
   - design **new stations/drills** that force a different mechanism or test an open question, each with its own randomized contrast, so the next export shows whether it worked.
