// calibrate.js — Lucas's private AP Training Hub (behind 1234; not part of the
// friends' game). Three things live here:
//   • Daily Calibration — a fixed ~9-minute run of every skill; the clean daily
//     reading. Protocol v5 (see CALIBRATION.md for what changed when).
//   • Drills — each skill as an endless adaptive drill. End, switch, or flag
//     "too easy / too hard" any time; all of it is logged.
//   • The coach (calibrate-data.js suggestDrills) — suggests the next drill and why.
// Every trial goes to calibrate-data.js (IndexedDB + optional private backup).
// Protocol, fields and analysis handoff: CALIBRATION.md.
//
// Research basis: note categorization with feedback builds adult AP (Van Hedger
// et al. 2019); production/imagery builds the internal template; intervening
// TONES (not noise) disrupt pitch memory (Deutsch) → an atonal cleanser before
// absolute trials, randomly skipped in naming to measure relative-pitch leak;
// PP-MIDI song tags give every pitch class an associative handle.

import { PitchDetector } from "https://esm.sh/pitchy@4";
import * as D from "./calibrate-data.js";
import * as PD from "./practice-data.js";
import { calUpload, calDownload, calCloudStatus, signInGoogle } from "./social.js";
import { openWriting } from "./writing.js";

export function setupCalibrate(ctx) {
  const { Tone, PITCH_NAMES } = ctx;
  const PC = PD.NAME;                                              // flats except F# (display); the tag bank keys by PITCH_NAMES
  const root = document.getElementById("calibrate");
  // The day's anchor note (rotates daily, weakest first; "always C" toggle).
  // 🔑 Key of the week (Nov 13): one global setting; when on, every practice module
  // and today's anchor note follow it (the anchor walks up the scale, a degree a day).
  const keyWeekOn = () => { try { return localStorage.getItem("pt.keyweek") !== "off"; } catch (_) { return true; } };
  const keyOverride = () => { try { return localStorage.getItem("pt.keyweek.key") || null; } catch (_) { return null; } };
  const KW = () => (keyWeekOn() ? PD.keyOfWeek(D.localDate(Date.now()), keyOverride()) : null);
  const anchorMode = () => { if (keyWeekOn()) return "key"; try { return localStorage.getItem("pt.cal.anchorMode") || "rotate"; } catch (_) { return "rotate"; } };
  const todayAnchor = (all) => (anchorMode() === "key" ? KW().pc : D.anchorOfDay(all, D.localDate(Date.now()), anchorMode()));
  const anchorWhy = () => { const m = anchorMode(), kw = KW(); return m === "fixed" ? " (always C)" : m === "key" ? ` · the key of the week (all week)` : " · rotates daily, weakest first"; };
  let dayAnchor = 0;
  const TITLE = D.SKILL_TITLE;
  const META = {
    cue:     { icon: "🎵", color: "#ffe1a6", blurb: "Each note's song tag — hear the tag, name the note (and back)." },
    name:    { icon: "🎯", color: "#c8d8ff", blurb: "Name a note cold. No reference, cleanser in between." },
    imagine: { icon: "🧠", color: "#e6dbff", blurb: "Hear a named note inside, then sing it — the mic grades you." },
    anchor:  { icon: "⚓", color: "#bfe9cf", blurb: "Is this today's note? If not, which one?" },
    hold:    { icon: "🧊", color: "#d4f1f4", blurb: "Hold a note through noise or stray notes — then the same note, or a different one?" },
    twins:   { icon: "🪞", color: "#ffd9e6", blurb: "Retired: too easy, and relative pitch could answer it." },
    key:     { icon: "🔑", color: "#fde4cf", blurb: "Hear a chord or a short progression — what key is it in? Learn chords by their overall color." },
    triad:   { icon: "🎹", color: "#fde2c8", blurb: "There's an E♭ in this chord — bottom, middle or top?" },
    tune:    { icon: "🎚️", color: "#dff3d8", blurb: "Exactly on a note, or a hair off? (pure pitch — no timbre tells)" },
    tri:     { icon: "🧭", color: "#e0e7ff", blurb: "Retired: imagining an anchor turned close guesses into off-by-ones." },
    gut:     { icon: "⚡", color: "#fde68a", blurb: "Name it on instinct, then check with your inner MIDI — keep or change. Does checking help?" },
    tuner:   { icon: "🎛️", color: "#ccfbf1", blurb: "Imagine a named note, then hear one a hair off: higher or lower than yours? No mic." },
    knob:    { icon: "🎛️", color: "#e0f2fe", blurb: "Imagine a named note, then slide a tone until it matches what you hear inside. Where does your inner pitch sit?" },
    flash:   { icon: "⚡", color: "#fef9c3", blurb: "Name it before the bar runs out — trains instant recognition over slow checking." },
    wt:      { icon: "⚪", color: "#f1f5f9", blurb: "The two whole-tone scales as two families: which one is this note in? Sing them back, too." },
    isng:    { icon: "↕️", color: "#ecfccb", blurb: "Hear a named note, sing a half step, whole step, 3rd… up or down. Grows to every interval." },
    findc:   { icon: "🔍", color: "#fee2e2", blurb: "A 7th chord with a C in it: find the C, say what it is (root/3rd/5th/7th) and the quality — that names the chord." },
    choir:   { icon: "🎧", color: "#e0e7ff", blurb: "WIP · SATB in stereo, two voices per ear: sing your voice and follow it as the chords move. Headphones." },
    triweb:  { icon: "🕸️", color: "#f5f3ff", blurb: "WIP · One triad, every relationship: sing any voice, name intervals, find the root — then each voice with its tag." },
    voices:  { icon: "🔬", color: "#fae8ff", blurb: "Hear a chord, then pull it apart: sing and name each voice, bottom to top." },
    aptest:  { icon: "🧪", color: "#ede9fe", blurb: "10 notes, no answers shown until the end — the pure AP number." },
    nhold:   { icon: "🏷️", color: "#e0f2fe", blurb: "Hold a note through noise or stray notes — sometimes you're told its name. Same, or a semitone off?" },
    taghome: { icon: "🏠", color: "#fce7f3", blurb: "A song tag, sometimes shifted: is it at its real pitch? Makes the tags carry pitch." },
    pair:    { icon: "👯", color: "#fef3c7", blurb: "E♭ or D? Then three next-door notes, named only once you hear it." },
  };
  // window.__calTestCloud lets the Playwright sync test stand in a fake server for Supabase.
  D.setCloud((typeof window !== "undefined" && window.__calTestCloud) || { upload: calUpload, download: calDownload, status: calCloudStatus });

  let abort = false, timers = [], noiseNode = null, _resolve = null, gen = 0;
  let run = null;                                     // the active calibration or drill
  let lastLabeled = null, sine = null, mic = null, micCtx = null;

  // ---- tiny async framework -------------------------------------------------
  // Every in-flight sleep is resolvable, so ✕ / ⇄ can release a trial that's
  // mid-wait (e.g. 16 s into a hold) instead of leaving it hanging forever.
  const pending = new Set();
  const sleep = (ms) => (abort ? Promise.resolve() : new Promise((res) => {
    const fin = () => { clearTimeout(t); pending.delete(fin); res(); };
    const t = setTimeout(fin, ms);
    pending.add(fin);
  }));
  function flushWaits() { [...pending].forEach((f) => f()); }
  function later(fn, ms) { const g = gen; const t = setTimeout(() => { if (!abort && g === gen) fn(); }, ms); timers.push(t); return t; }
  function clearTimers() { gen++; timers.forEach(clearTimeout); timers = []; }
  function wait() { return new Promise((res) => { _resolve = res; }); }
  function done(v) { if (_resolve) { const r = _resolve; _resolve = null; r(v); } }
  const rand = (n) => Math.floor(Math.random() * n);
  const pick = (a) => a[rand(a.length)];
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pcOf = (m) => ((Math.round(m) % 12) + 12) % 12;
  const clampL = (l) => Math.max(1, Math.min(D.LEVEL_MAX, l));
  const pct = (x) => (x == null ? "—" : `${Math.round(x * 100)}%`);
  const newId = (p) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

  // ---- audio ------------------------------------------------------------------
  const midiName = (m) => `${PC[pcOf(m)]}${Math.floor(Math.round(m) / 12) - 1}`;
  const midiOf = (pc, oct) => (oct + 1) * 12 + pc;               // C4 = 60
  const hzOf = (m, cents = 0) => 440 * Math.pow(2, (m + cents / 100 - 69) / 12);
  async function piano() { await ctx.ensurePiano(); return ctx.getPiano(); }
  // Sound ledger: every note this session plays, with whether its NAME was showing
  // (run.answered — feedback, passive stations). Trials log what you'd heard before
  // each question; sessions keep the full log. src: note | cleanser | tag | distractor.
  function heard(m, src = "note", cents = 0, atMs = 0) {
    if (!run) return;
    (run.sounds || (run.sounds = [])).push({ t: Date.now() + atMs, m: Math.round(m), pc: pcOf(m), src, labeled: !!run.answered, c: Math.round(cents) || 0 });
  }
  async function playMidi(m, dur = 1.4, at = 0, vel = 0.8) {
    if (abort) return;
    heard(m, "note", 0, at * 1000);
    const p = await piano(); try { p.triggerAttackRelease(midiName(m), dur, Tone.now() + at, vel); } catch (_) {}
  }
  async function playHz(m, cents, dur = 1.4, vel = 0.8) {           // microtonal piano (Sampler repitches)
    if (abort) return;
    heard(m, "note", cents);
    const p = await piano(); try { p.triggerAttackRelease(hzOf(m, cents), dur, Tone.now(), vel); } catch (_) {}
  }
  function ensureSine() {
    if (!sine) {
      sine = new Tone.Synth({ oscillator: { type: "sine" }, envelope: { attack: 0.03, attackCurve: "sine", decay: 0.1, sustain: 0.85, release: 0.35 } }).toDestination();
      sine.volume.value = -6;
    }
    return sine;
  }
  async function playStim(m, timbre, dur = 1.4) {
    if (abort) return;
    if (timbre === "sine") { heard(m); try { ensureSine().triggerAttackRelease(hzOf(m), dur, Tone.now()); } catch (_) {} }
    else await playMidi(m, dur);
  }
  async function playChord(midis, dur = 1.8, vel = 0.65) {
    if (abort) return;
    midis.forEach((m) => heard(m));
    const p = await piano(); midis.forEach((m) => { try { p.triggerAttackRelease(midiName(m), dur, Tone.now(), vel); } catch (_) {} });
  }
  async function arpeggiate(midis, gap = 0.46) {
    if (abort) return;
    const p = await piano();
    midis.forEach((m, i) => { heard(m, "note", 0, i * gap * 1000); try { p.triggerAttackRelease(midiName(m), 0.6, Tone.now() + i * gap, 0.8); } catch (_) {} });
    await sleep(midis.length * gap * 1000 + 300);
  }
  // Atonal "palette cleanser": random notes that overwrite pitch working memory.
  // detuned=true scatters them ±50¢ too, so it leaves NO in-tune grid behind to
  // judge the next note against (needed wherever tuning itself is the question).
  async function cleanser(detuned = false) {
    if (abort) return;
    const p = await piano(); const now = Tone.now(), N = 9;
    for (let i = 0; i < N; i++) {
      const m = 36 + rand(48), dc = detuned ? Math.random() * 100 - 50 : 0;
      heard(m, "cleanser", dc, i * 85);
      try { p.triggerAttackRelease(detuned ? hzOf(m, dc) : midiName(m), 0.14, now + i * 0.085, 0.28 + Math.random() * 0.15); } catch (_) {}
    }
    await sleep(N * 85 + 650);
  }
  // Synth voices for tuning-critical stimuli: in-tune and detuned notes go through
  // IDENTICAL processing (no piano-sample repitching), with a random voice and
  // ±2 dB per trial, so pitch is the only thing that differs.
  const VOICES = ["triangle", "sine", "fmsine", "amtriangle"];
  const voices = {};
  function voice(type) {
    if (!voices[type]) {
      voices[type] = new Tone.PolySynth(Tone.Synth, { oscillator: { type }, envelope: { attack: 0.01, decay: 1.1, sustain: 0.25, release: 0.5 } }).toDestination();
    }
    return voices[type];
  }
  async function playTuned(m, cents, type, dur = 1.4) {
    if (abort) return;
    heard(m, "note", cents);
    try { const v = voice(type); v.volume.value = -8 + (Math.random() * 4 - 2); v.triggerAttackRelease(hzOf(m, cents), dur, Tone.now()); } catch (_) {}
  }
  function stopNoise() { if (noiseNode) { try { noiseNode.n.stop(); noiseNode.n.dispose(); noiseNode.g.dispose(); } catch (_) {} noiseNode = null; } }
  function noiseBed(ms, db = -26) {
    return new Promise((res) => {
      stopNoise();
      try {
        const g = new Tone.Gain(0).toDestination(), n = new Tone.Noise("pink").connect(g); n.start();
        const now = Tone.now(), end = now + ms / 1000, lvl = Tone.dbToGain(db);
        g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(lvl, now + 0.08);
        g.gain.setValueAtTime(lvl, Math.max(now + 0.09, end - 0.3)); g.gain.linearRampToValueAtTime(0, end);
        noiseNode = { n, g };
      } catch (_) {}
      sleep(ms + 80).then(() => { stopNoise(); res(); });
    });
  }
  // Stray notes during a hold (never the held note's own name, nor the probe's).
  async function distractors(n, ms, avoidPc) {
    if (abort) return;
    const avoid = [].concat(avoidPc);                               // never the held note's (or probe's) name
    const p = await piano(), now = Tone.now();
    for (let i = 0; i < n; i++) {
      let m; do { m = 48 + rand(36); } while (avoid.includes(pcOf(m)));
      heard(m, "distractor", 0, ((i + 0.5) * ms) / n);
      try { p.triggerAttackRelease(midiName(m), 0.35, now + ((i + 0.5) * ms) / n / 1000, 0.45); } catch (_) {}
    }
    await sleep(ms);
  }
  // The PP-MIDI song tag for a pitch class; resolves when the sample ends.
  async function cueSample(pc, wait = true) {
    if (abort) return;
    try {
      const b = ctx.getBank && ctx.getBank(); if (!b) return;
      const nm = PITCH_NAMES[pcOf(pc)], r = b.play(nm, {});
      heard(midiOf(pcOf(pc), 4), "tag");
      if (!wait) return;                                            // fire and go (answer while it plays)
      const buf = r && b.buffers[nm] && b.buffers[nm][r.variantIdx];
      await sleep(Math.min(3500, ((buf && buf.duration) || 1) * 1000) + 120);
    } catch (_) {}
  }
  // A note's PP-MIDI tag quietly under the note itself (fire and go).
  function tagSoft(pc, db = -14, stopAfter = null) { try { const b = ctx.getBank && ctx.getBank(); if (b) b.play(PITCH_NAMES[pcOf(pc)], { volume: db, stopAfter }); } catch (_) {} }
  // A song tag through a granular player, optionally shifted by `cents` (Tag at home?).
  // EVERY version — home ones too — goes through the same grains at the same speed,
  // so the grain texture and the tempo can't give a shifted tag away.
  async function grainTag(pc, cents = 0) {
    if (abort) return null;
    try {
      const b = ctx.getBank && ctx.getBank(); if (!b) return null;
      const bufs = b.buffers[PITCH_NAMES[pcOf(pc)]] || [], vi = rand(bufs.length), buf = bufs[vi]; if (!buf) return null;
      const g = new Tone.GrainPlayer({ url: buf, grainSize: 0.07, overlap: 0.035, detune: cents, loop: false }).toDestination();
      g.volume.value = -1 + (Math.random() * 3 - 1.5);
      heard(midiOf(pcOf(pc), 4), "tag", cents);
      g.start();
      const ms = Math.min(3500, (buf.duration || 1) * 1000) + 150;
      setTimeout(() => { try { g.dispose(); } catch (_) {} }, ms + 1500);
      return { variantIdx: vi, ms };
    } catch (_) { return null; }
  }
  // note → its tag → note again (so the last thing heard is the labeled note).
  async function noteCue(pc, oct = 4) {
    const m = midiOf(pcOf(pc), oct), g0 = gen, alive = () => !abort && gen === g0;
    if (!alive()) return;
    exposed(pc);
    await playMidi(m, 0.9); await sleep(750); if (!alive()) return;
    await cueSample(pc); if (!alive()) return;
    await playMidi(m, 1.0); await sleep(700);
    lastLabeled = m;
  }

  // ---- mic (optional sung production in "Imagine") ------------------------------
  const singOn = () => { try { return localStorage.getItem("pt.cal.sing") === "1"; } catch (_) { return false; } };
  async function ensureMic() {
    if (mic) return mic;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const ac = micCtx || new (window.AudioContext || window.webkitAudioContext)();
      micCtx = ac; try { await ac.resume(); } catch (_) {}
      const src = ac.createMediaStreamSource(stream), an = ac.createAnalyser(); an.fftSize = 2048; src.connect(an);
      mic = { stream, src, an, buf: new Float32Array(an.fftSize), det: PitchDetector.forFloat32Array(an.fftSize), sr: ac.sampleRate };
    } catch (_) { mic = null; }
    return mic;
  }
  function stopMic() {
    if (mic) { try { mic.stream.getTracks().forEach((t) => t.stop()); mic.src.disconnect(); } catch (_) {} mic = null; }
    if (micCtx) { try { micCtx.close(); } catch (_) {} micCtx = null; }
  }
  async function captureSung(ms, onLevel) {
    const m = await ensureMic(); if (!m) return { ok: false, reason: "no-mic" };
    const hz = [], end = performance.now() + ms;
    while (performance.now() < end && !abort) {
      m.an.getFloatTimeDomainData(m.buf);
      let rms = 0; for (let i = 0; i < m.buf.length; i++) rms += m.buf[i] * m.buf[i]; rms = Math.sqrt(rms / m.buf.length);
      const [p, clarity] = m.det.findPitch(m.buf, m.sr);
      if (clarity > 0.88 && p > 65 && p < 1100 && rms > 0.008) hz.push(p);
      if (onLevel) onLevel(Math.min(1, rms * 12), hz.length);
      await new Promise((r) => setTimeout(r, 30));
    }
    if (hz.length < 8) return { ok: false, reason: "no-pitch", frames: hz.length };
    hz.sort((a, b) => a - b);
    const med = hz[hz.length >> 1], midi = 69 + 12 * Math.log2(med / 440);
    return { ok: true, hz: Math.round(med * 10) / 10, midi: Math.round(midi * 100) / 100, frames: hz.length };
  }
  // A sung LINE rather than one note: the pitch track [ms, midi] from your first sound
  // until you go quiet (`quietMs`), giving up if nothing starts within `onsetMs`; with
  // both 0 it simply runs `maxMs` (singing in time). While `hold()` is true (a hint is
  // sounding) it hears nothing and the wait starts over. PD.lineSung reads the track.
  async function captureLine({ maxMs, onsetMs = 0, quietMs = 900, minHz = 70, alive = () => true, hold = null, onLevel } = {}) {
    const m = await ensureMic(); if (!m) return { ok: false, reason: "no-mic", frames: [] };
    const frames = []; let t0 = performance.now(), lastAt = 0;
    while (!abort && alive()) {
      if (hold && hold()) { frames.length = 0; t0 = performance.now(); lastAt = 0; await new Promise((r) => setTimeout(r, 60)); continue; }
      const t = performance.now() - t0, started = frames.length >= 6;
      if (t > maxMs || (!started && onsetMs && t > onsetMs) || (started && quietMs && t - lastAt > quietMs)) break;
      if (!started && quietMs && frames.length && t - lastAt > 400) frames.length = 0;      // a blip, not singing
      m.an.getFloatTimeDomainData(m.buf);
      let rms = 0; for (let i = 0; i < m.buf.length; i++) rms += m.buf[i] * m.buf[i]; rms = Math.sqrt(rms / m.buf.length);
      const [p, clarity] = m.det.findPitch(m.buf, m.sr);
      if (clarity > 0.88 && p > minHz && p < 1100 && rms > 0.008) { frames.push([Math.round(t), 69 + 12 * Math.log2(p / 440)]); lastAt = t; }
      if (onLevel) onLevel(Math.min(1, rms * 12));
      await new Promise((r) => setTimeout(r, 25));
    }
    return { ok: frames.length >= 6, reason: frames.length >= 6 ? null : "no-pitch", frames };
  }
  async function prepAudio(needMic) {
    if (needMic && singOn() && !micCtx) { try { micCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) {} }  // inside the tap
    try { await Tone.start(); } catch (_) {}
    try { await ctx.ensurePiano(); } catch (_) {}
    try { await ctx.ensureSampleBank(); } catch (_) {}
    if (needMic && singOn()) await ensureMic();
  }

  // ---- DOM ----------------------------------------------------------------------
  const $ = (s) => root.querySelector(s);
  function stage(html) {
    root.innerHTML = html;
    const w = (id, fn) => { const el = root.querySelector(id); if (el) el.onclick = fn; };
    w("#cal-exit", () => interrupt("hub"));
    w("#dr-end", () => interrupt("end"));
    w("#dr-switch", () => interrupt("switch"));
    w("#dr-easy", () => bump(+1));
    w("#dr-hard", () => bump(-1));
  }
  function interrupt(intent) { if (!run) return; run.intent = intent; abort = true; clearTimers(); stopNoise(); done(null); flushWaits(); }
  function toast(t) {
    let el = document.getElementById("cal-toast");
    if (!el) { el = document.createElement("div"); el.id = "cal-toast"; el.className = "toast cal-toast"; document.body.appendChild(el); }
    el.textContent = t; el.classList.remove("show"); void el.offsetWidth; el.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove("show"), 2300);
  }
  // Header: calibration shows overall progress; a drill shows level + live stats.
  function head(skill, info = {}) {
    if (run.mode === "aptest") {
      return `<div class="cal-top">
          <button class="cal-x" id="cal-exit">✕</button>
          <div class="cal-prog"><div class="cal-prog-bar" style="width:${Math.round((info.i / info.n) * 100)}%"></div></div>
          <div class="cal-step">${info.i + 1}/${info.n}</div>
        </div>
        <div class="cal-kicker">🧪 Daily AP test · no answers until the end</div>`;
    }
    if (run.mode === "drill") {
      const acc = run.g ? `${Math.round((run.k / run.g) * 100)}%` : "—", hs = run.skill;   // always the host drill's header
      return `<div class="dr-top">
          <button class="cal-x" id="dr-end" title="end">✕</button>
          <div class="dr-title">${META[hs].icon} ${TITLE[hs]} <span class="dr-lv">L${run.level}</span></div>
          <button class="dr-sw" id="dr-switch" title="switch drill">⇄</button>
        </div>
        <div class="dr-stats">${run.n} done · ${acc} · 🔥 ${run.streak}</div>
        ${info.popup ? `<div class="cal-popup">⚓ Pop-up — anchor check</div>` : ""}`;
    }
    const title = info.popup ? "⚓ Anchor pop-up" : run.stepTitle || TITLE[skill];
    return `<div class="cal-top">
        <button class="cal-x" id="cal-exit">✕</button>
        <div class="cal-prog"><div class="cal-prog-bar" style="width:${Math.round(((run.step - 1) / CAL.length) * 100)}%"></div></div>
        <div class="cal-step">${run.step}/${CAL.length}</div>
      </div>
      <div class="cal-kicker">${title}${run.plan.focus && run.plan.focus === skill ? " · today's focus" : ""}</div>
      ${info.n ? `<div class="cal-trialcount">${info.i + 1}/${info.n}</div>` : ""}`;
  }
  const foot = (info = {}) => (run && run.mode === "drill" && !info.popup ? `<div class="dr-foot"><button id="dr-hard">😵 too hard</button><button id="dr-easy">😴 too easy</button></div>` : "");
  function setPhase(t) { const el = $("#cal-phase"); if (el) el.textContent = t; }
  function fb(ok, html) {
    const el = $("#cal-fb"); if (el) { el.innerHTML = html; el.className = "cal-fb " + (ok ? "ok" : "bad"); }
    if (run && run.mode !== "aptest" && run.lastTrial && !$("#cal-mis")) showMisclick();       // every graded answer gets ↩ misclick
  }
  async function ask(sel) {
    const g = $(sel); if (!g) return { v: null, rt: null };
    g.hidden = false;
    if (run) run.askAt = Date.now();                                 // choices armed ≈ note onset
    const shown = performance.now();
    g.querySelectorAll("[data-v]").forEach((b) => (b.onclick = () => done(b.dataset.v)));
    const v = await wait();
    return { v, rt: Math.round(performance.now() - shown) };
  }
  // A short breather before each question's first sound, so the note you just
  // answered isn't followed straight away by the next one (no relative shortcut).
  const BREATH = 700;
  // "▶ replay (1×)": one extra listen, logged; hidden once you answer.
  const replayBtn = `<button class="cal-cta ghost-cta cal-r1" id="cal-r1" hidden>▶ replay (1×)</button>`;
  function armReplay(fn) {
    const st = { n: 0 }, b = $("#cal-r1");
    if (b) { b.hidden = false; b.onclick = () => { if (st.n) return; st.n = 1; b.disabled = true; b.textContent = "replayed"; fn(); }; }
    return st;
  }
  // Anchor exposure clock — pop-ups log how long since you last heard today's note.
  function exposed(pc) { if (run && pcOf(pc) === run.anchor) { run.lastAnchorAt = Date.now(); run.trialsSinceAnchor = 0; } }
  function markChoices(sel, right, chosen) {
    if (run) run.answered = true;                                   // from here on, sounds come with their name
    const r1 = $("#cal-r1"); if (r1) r1.hidden = true;
    root.querySelectorAll(`${sel} [data-v]`).forEach((b) => {
      b.onclick = null;
      if (b.dataset.v === String(right)) b.classList.add("ok"); else if (b.dataset.v === String(chosen)) b.classList.add("bad");
    });
    showMisclick();
  }
  // "↩ misclick": flag the answer you just gave as a slip of the finger (3 a day,
  // per device). It's kept in the log with misclick:true but left out of scores,
  // levels and analysis; the ear model shows how many you've flagged.
  const MIS_CAP = 3;
  function misLeft() { try { const m = JSON.parse(localStorage.getItem("pt.cal.misclicks")) || {}; return MIS_CAP - (m[D.localDate(Date.now())] || 0); } catch (_) { return MIS_CAP; } }
  function misUse() { try { const m = JSON.parse(localStorage.getItem("pt.cal.misclicks")) || {}, d = D.localDate(Date.now()); m[d] = (m[d] || 0) + 1; localStorage.setItem("pt.cal.misclicks", JSON.stringify(m)); } catch (_) {} }
  function flagMisclick() {
    if (!run || !run.lastTrial || run.misclick || misLeft() <= 0) return false;
    run.misclick = true; misUse();
    const t = { ...run.lastTrial, misclick: true, misclickAt: Date.now() };
    run.lastTrial = t; D.putTrial(t).catch(() => {});
    const lr = run.lastRecord, r = lr && run.tally[lr.skill];
    if (r) { r.n = Math.max(0, r.n - 1); if (lr.correct) r.k = Math.max(0, r.k - 1); }
    return true;
  }
  function showMisclick(label = "↩ misclick?", onFlag = null) {
    if (!run || !run.lastTrial || misLeft() <= 0) return null;
    const host = root.querySelector(".cal-stage"); if (!host) return null;
    const old = $("#cal-mis"); if (old) old.remove();
    const b = document.createElement("button");
    b.id = "cal-mis"; b.className = "cal-mis"; b.textContent = `${label} (${misLeft()} left today)`;
    b.onclick = () => { if (flagMisclick()) { b.textContent = "↩ flagged — this one won't count"; b.disabled = true; if (onFlag) onFlag(); } };
    host.appendChild(b);
    return b;
  }
  const grid = (opts) => `<div class="cal-grid" id="cal-grid" hidden${opts.length < 12 ? ` style="grid-template-columns:repeat(${opts.length === 4 ? 2 : 3},1fr)"` : ""}>${opts.map((j) => `<button class="cal-key" data-v="${j}">${PC[j]}</button>`).join("")}</div>`;

  // ---- levels, conditions, logging ---------------------------------------------
  const lvlFor = (skill) => (run.mode === "drill" && skill === run.skill ? run.level : run.plan.levels[skill] || 1);
  const P = (skill) => D.paramsFor(skill, lvlFor(skill));
  // Stratified condition blocks, so randomized contrasts stay balanced in both modes.
  function nextCond(skill) {
    const q = run.sched[skill] || (run.sched[skill] = []);
    if (!q.length) q.push(...makeBlock(skill, run.mode === "calibration" ? run.plan.counts[skill] || 6 : skill === "tri" ? 12 : 10));
    return q.shift();
  }
  function makeBlock(skill, n) {
    const arr = Array.from({ length: n }, () => ({})), idx = () => shuffle([...Array(n).keys()]);
    const p = P(skill);
    if (skill === "name") {
      // Calibration (v5): a fixed "core" — middle octave, piano, cleanser, cold note —
      // so the daily progress line has enough trials; the rest keep the old mix.
      const core = run.mode === "calibration" ? Math.min(n, run.plan.counts.nameCore || 0) : 0, m = n - core;
      const nNo = m ? Math.max(1, Math.round(m * p.noWashFrac)) : 0, nSine = m >= 5 ? Math.max(1, Math.round(m * p.sineFrac)) : 0;
      const mix = shuffle([...Array(m).keys()]).map((r) => ({ wash: r >= nNo, timbre: r >= nNo && r < nNo + nSine ? "sine" : "piano" }));
      return shuffle([...Array.from({ length: core }, () => ({ core: true, wash: true, timbre: "piano" })), ...mix]);
    }
    if (skill === "tuner") idx().forEach((j, r) => { arr[j].sign = r % 2 ? 1 : -1; arr[j].mag = (r >> 1) % 2; });
    if (skill === "nhold") idx().forEach((j, r) => { arr[j].labeled = r % 2 === 0; arr[j].interference = (r >> 1) % 2 ? "tones" : "noise"; arr[j].same = (r >> 2) % 2 === 0; });
    if (skill === "taghome") idx().forEach((j, r) => { arr[j].home = r < Math.ceil(n / 2); arr[j].sign = r % 2 ? 1 : -1; });
    if (skill === "hold") {
      idx().forEach((j, r) => { arr[j].interference = r < Math.round(n * p.tonesFrac) ? "tones" : "noise"; });
      idx().forEach((j, r) => { arr[j].same = r < Math.floor(n / 2); });
    }
    if (skill === "anchor") idx().forEach((j, r) => { arr[j].isAnchor = r < Math.ceil(n / 2); });
    if (skill === "tune") idx().forEach((j, r) => { arr[j].inTune = r < Math.ceil(n / 2); });
    if (skill === "cue") idx().forEach((j, r) => { arr[j].bare = r % 2 === 1; });
    if (skill === "tri") idx().forEach((j, r) => { arr[j].anchor = r % 12; });
    return arr;
  }
  // Mark a question's start: context is computed from what was heard BEFORE it.
  function beginTrial(labeled = false) { if (!run) return; run.trialStartAt = Date.now(); run.answered = labeled; run.askAt = null; run.away = false; run.awayMs = 0; run.misclick = false; run.lastTrial = null; run.lastRecord = null; }
  // Leaving the page mid-question (phones pause audio) spoils that question: it's
  // logged with away:true and kept out of scores, levels and analysis.
  let hiddenAt = null;
  document.addEventListener("visibilitychange", () => {
    if (!run) return;
    if (document.hidden) { run.away = true; hiddenAt = Date.now(); }
    else if (hiddenAt) { run.awayMs = (run.awayMs || 0) + (Date.now() - hiddenAt); hiddenAt = null; }
  });
  // What you'd heard before this question: gaps, recent targets, repeats, per-note
  // exposure (any sound vs. labeled) — separates pitch MEMORY from classification.
  function trialCtx(skill, st = {}) {
    const tp = Number.isFinite(st.target) ? st.target : Number.isFinite(st.targetPc) ? st.targetPc : Number.isFinite(st.pc) ? st.pc : null;
    const t0 = run.trialStartAt || Date.now(), targets = run.targets || [];
    const before = (run.sounds || []).filter((e) => e.t < t0);
    const tgt = tp == null ? [] : before.filter((e) => e.pc === tp), lab = tgt.filter((e) => e.labeled);
    const ago = (arr) => (arr.length ? t0 - arr[arr.length - 1].t : null);
    let sameRun = 0; for (let i = targets.length - 1; i >= 0 && tp != null && targets[i].pc === tp; i--) sameRun++;
    return {
      targetPc: tp, startAt: t0, askAt: run.askAt || null,
      gapMs: run.lastAnswerAt ? t0 - run.lastAnswerAt : null,                          // last answer → this question starts
      onsetGapMs: run.lastAnswerAt && run.askAt ? run.askAt - run.lastAnswerAt : null,  // last answer → this note sounds
      prevTargets: targets.slice(-3).map((x) => x.pc), prevStations: targets.slice(-3).map((x) => x.station),
      sameRun, askedBefore: tp == null ? null : targets.filter((x) => x.pc === tp).length,
      heardBefore: tgt.length, labeledBefore: lab.length, sinceHeardMs: ago(tgt), sinceLabeledMs: ago(lab),
      soundsBefore: before.length, questionNo: targets.length + 1,
    };
  }
  function logTrial(skill, fields) {
    if (!run || !run.session) return;
    const passive = skill === "attune" || skill === "lockin" || (fields.stim && fields.stim.kind === "learn");
    const ctx = trialCtx(skill, fields.stim);
    if (!passive) {
      (run.targets || (run.targets = [])).push({ pc: ctx.targetPc, station: skill, t: Date.now() });
      run.lastAnswerAt = Date.now();
    }
    fields = { ...fields, ctx, ...(run.away ? { away: true, awayMs: run.awayMs || null } : {}) };
    const now = new Date();
    const rec = {
      id: `${run.session.id}:${run.seq}`, sessionId: run.session.id, schema: D.SCHEMA_VERSION, protocol: D.PROTOCOL,
      mode: run.mode, station: skill, gi: run.seq++, t: now.getTime(), hour: now.getHours(), dow: now.getDay(),
      level: lvlFor(skill), rtFrom: "onset", correct: null, rt: null, ...fields,
    };
    if (!passive) run.lastTrial = rec;                             // the misclick button can flag it
    D.putTrial(rec).catch(() => {});
    pushSoon();
  }
  // Trickle-push during a run so a dropped phone loses at most ~45 s of cloud copy.
  let pushT = null;
  function pushSoon() { if (pushT) return; pushT = setTimeout(() => { pushT = null; D.syncCloud().catch(() => {}); }, 45000); }
  function record(skill, correct) {
    if (typeof correct !== "boolean" || run.away) return;
    const r = run.tally[skill] || (run.tally[skill] = { n: 0, k: 0 });
    r.n++; if (correct) r.k++;
    run.lastRecord = { skill, correct };
    run.trialsSinceAnchor = (run.trialsSinceAnchor || 0) + 1;
  }
  const weightedPc = () => D.weightedPick(run.plan.pcWeights, 1)[0];
  // When was each note last heard WITH its name (feedback, tags, passive stations)?
  function lastLabeledAt() {
    const now = Date.now(), at = {};
    ((run && run.sounds) || []).forEach((e) => { if (e.labeled && e.t <= now) at[e.pc] = Math.max(at[e.pc] || 0, e.t); });
    return at;
  }
  // Cold draw (v5): avoid notes short-term memory could answer (heard named in the
  // last minute). Always in the calibration; 75% of the time in drills — the other
  // 25% ("free") keeps the warm-vs-cold contrast measurable. With no cold option it
  // takes the stalest. Logs the policy, warmth, and ms since the freshest of the
  // question's notes was heard named (warmAgoMs; null = not this session).
  function drawCold(items, notesOf, weight = () => 1) {
    const at = lastLabeledAt(), now = Date.now();
    const ago = (x) => { const ts = notesOf(x).map((pc) => at[pc]).filter(Boolean); return ts.length ? now - Math.max(...ts) : Infinity; };
    const isWarm = (x) => ago(x) < D.WARM_MS;
    const policy = run.mode === "calibration" || Math.random() < 0.75 ? "cold" : "free";
    const item = D.chooseCold(items, policy === "cold" ? isWarm : () => false, { weight, staleness: ago }).item;
    const a = ago(item);
    return { item, draw: policy, warm: isWarm(item), warmAgoMs: Number.isFinite(a) ? a : null };
  }
  const drawPc = () => drawCold(PC.map((_, j) => j), (pc) => [pc], (pc) => run.plan.pcWeights[pc]);

  // ===========================================================================
  // SKILL TRIALS — one trial each; shared by calibration and drills.
  // Return { correct } (true/false/null), or null if interrupted.
  // ===========================================================================
  async function trCue(info) {
    const p = P("cue"), cond = nextCond("cue"), pc = weightedPc();
    // v5: the calibration asks only bare note → tag (tag → note is song recognition, 95% easy).
    const kind = run.mode === "calibration" || (p.mixBare && cond.bare) ? "note2cue" : "cue2note";
    let opts = PC.map((_, j) => j);
    if (p.choices < 12) opts = shuffle([pc, ...shuffle(opts.filter((j) => j !== pc)).slice(0, p.choices - 1)]).sort((a, b) => a - b);
    stage(head("cue", info) + `
      <div class="cal-stage">
        <div class="cal-say">${kind === "cue2note" ? "Which note does this song tag start on?" : "Bare note — what's its song tag? Hear it inside, then name the note."}</div>
        <div class="cal-phase" id="cal-phase">🌀 clearing…</div>
        ${grid(opts)}
        ${replayBtn}
        <div class="cal-fb" id="cal-fb"></div>
      </div>` + foot());
    await sleep(BREATH); await cleanser(); if (abort) return null;
    const hear = () => (kind === "cue2note" ? cueSample(pc, false) : playMidi(midiOf(pc, 4), 1.4));
    await hear(); if (abort) return null;
    setPhase(kind === "cue2note" ? "🎧 name its first note ↓" : "🎧 …its tag? name it ↓");
    const rp = armReplay(hear);
    const { v, rt } = await ask("#cal-grid"); if (abort || v == null) return null;
    const resp = +v, correct = resp === pc;
    record("cue", correct);
    logTrial("cue", { ti: info.i, stim: { pc, kind, choices: opts.length, cleansed: true }, resp, correct, rt, replays: rp.n });
    markChoices("#cal-grid", pc, resp);
    fb(correct, `${correct ? "✅" : "❌"} ${PC[pc]} — note · tag · note`);
    await sleep(500);
    await noteCue(pc);
    return abort ? null : { correct };
  }

  // Imagine & sing (v9: self-paced — no countdown). The name appears; take as long
  // as you need to find it in your head, then tap. imagineMs = how long that took.
  async function trImagine(info) {
    const p = P("imagine"), pc = weightedPc(), sing = singOn();
    stage(head("imagine", info) + `<div class="cal-stage"><div class="cal-phase">🌀 clearing your ear…</div></div>` + foot());
    await sleep(BREATH); await cleanser(); if (abort) return null;
    stage(head("imagine", info) + `
      <div class="cal-stage">
        <div class="cal-say">Find this note in your head — take your time:</div>
        <div class="cal-big">${PC[pc]}</div>
        <div class="cal-hint">Don't hum. ${sing ? "When you can hear it, tap — then sing it." : "When you can hear it, tap."}</div>
        <div class="cal-choices" id="img-go" hidden><button class="cal-choice" data-v="go">${sing ? "🎤 Got it — sing" : "✓ Got it"}</button></div>
      </div>` + foot());
    const go = await ask("#img-go"); if (abort || go.v == null) return null;
    const imagineMs = go.rt;
    let sung = null;
    if (sing) {
      stage(head("imagine", info) + `
        <div class="cal-stage"><div class="cal-big">🎤</div><div class="cal-say">Sing <b>${PC[pc]}</b> now — hold it steady</div>
          <div class="cal-meter"><div class="cal-meter-bar" id="cal-meter"></div></div></div>` + foot());
      sung = await captureSung(2300, (lvl) => { const b = $("#cal-meter"); if (b) b.style.width = `${Math.round(lvl * 100)}%`; });
      if (abort) return null;
      if (sung.ok) { sung.cents = Math.round(((((sung.midi - pc) % 12) + 18) % 12 - 6) * 100); sung.oct = Math.floor(Math.round(sung.midi) / 12) - 1; }
    }
    run.answered = true;                                           // the name is on screen for the reveal
    if (sung && sung.ok) {
      const c = sung.cents, correct = Math.abs(c) <= 50;
      record("imagine", correct);
      logTrial("imagine", { ti: info.i, stim: { pc, secs: null, selfPaced: true }, imagineMs, resp: "sung", correct, sing: sung });
      const how = Math.abs(c) <= 15 ? "dead on 🎯" : `${c > 0 ? "+" : ""}${c}¢ ${c > 0 ? "sharp" : "flat"}`;
      stage(head("imagine", info) + `<div class="cal-stage"><div class="cal-say">That's</div><div class="cal-big ok-glow">${PC[pc]}</div>
        <div class="cal-fb ${correct ? "ok" : "bad"}">You sang ${how}${Math.abs(c) > 50 ? ` — closer to ${PC[pcOf(sung.midi)]}` : ""}</div></div>` + foot());
      await noteCue(pc);
      return abort ? null : { correct };
    }
    stage(head("imagine", info) + `
      <div class="cal-stage"><div class="cal-say">That's</div><div class="cal-big ok-glow">${PC[pc]}</div>
        ${sung ? `<div class="cal-hint">(mic didn't catch a clear pitch)</div>` : ""}
        <div class="cal-say">How close were you?</div>
        <div class="cal-choices" id="cal-ch" hidden><button class="cal-choice" data-v="nailed">🎯 Nailed it</button><button class="cal-choice" data-v="off">😬 Off</button></div>
      </div>` + foot());
    await noteCue(pc); if (abort) return null;
    const tm = later(() => done(null), 6000);
    const { v, rt } = await ask("#cal-ch"); clearTimeout(tm); if (abort) return null;
    logTrial("imagine", { ti: info.i, stim: { pc, secs: null, selfPaced: true }, imagineMs, resp: v, rt: v ? rt : null, sing: sung });
    return { correct: null };
  }

  // ⚓ Anchor pop-up (v5): today's note or a DIFFERENT note, 50/50 — no cents.
  // Say "no" and you guess which note it was (or "not sure").
  async function trAnchor(info) {
    const p = P("anchor"), cond = nextCond("anchor"), isAnchor = !!cond.isAnchor, A = run.anchor;
    let semis = 0;
    if (!isAnchor) {
      const near = Math.random() < p.nearFrac, opts = [];
      for (let d = -5; d <= 6; d++) if (d && (near ? Math.abs(d) === 1 : Math.abs(d) >= p.minDist)) opts.push(d);
      semis = pick(opts);
    }
    const pc = pcOf(A + semis), oct = pick(p.octaves), m = midiOf(pc, oct);
    stage(head("anchor", info) + `
      <div class="cal-stage">
        <div class="cal-say" id="anc-say">Is this today's note — <b>${PC[A]}</b>?</div>
        <div class="cal-phase" id="cal-phase">🌀 clearing…</div>
        <div class="cal-choices" id="cal-ch" hidden><button class="cal-choice" data-v="yes">Yes, it's ${PC[A]}</button><button class="cal-choice" data-v="no">No</button></div>
        ${grid(PC.map((_, j) => j))}
        <button class="cal-cta ghost-cta" id="anc-idk" hidden>🤷 Not sure</button>
        ${replayBtn}
        <div class="cal-fb" id="cal-fb"></div>
      </div>` + foot(info));
    const sinceMs = run.lastAnchorAt ? Date.now() - run.lastAnchorAt : null, sinceTrials = run.trialsSinceAnchor ?? null;
    await sleep(BREATH); await cleanser(); if (abort) return null;
    const hear = () => playMidi(m, 1.5);
    setPhase("🎧 your call ↓");
    await hear(); if (abort) return null;
    const rp = armReplay(hear);
    const { v, rt } = await ask("#cal-ch"); if (abort || v == null) return null;
    const correct = (v === "yes") === isAnchor;
    let guess = null, rtGuess = null;
    if (v === "no") {
      const ch = $("#cal-ch"); if (ch) ch.hidden = true;
      const say = $("#anc-say"); if (say) say.innerHTML = "Not " + PC[A] + " — <b>which note was it?</b>";
      setPhase("🎯 name it ↓");
      const idk = $("#anc-idk"); if (idk) { idk.hidden = false; idk.onclick = () => done("idk"); }
      const askAt0 = run.askAt;                                      // ctx keeps the NOTE's onset, not the guess prompt
      const g = await ask("#cal-grid"); if (abort || g.v == null) return null;
      run.askAt = askAt0;
      guess = g.v === "idk" ? "idk" : +g.v; rtGuess = g.rt;
      if (idk) idk.hidden = true;
    }
    const guessCorrect = Number.isFinite(guess) ? guess === pc : null;
    record("anchor", correct);
    logTrial("anchor", { ti: info.i, stim: { pc, anchorPc: A, isAnchor, lureKind: "note", lureSemis: semis, offsetCents: semis * 100, oct, voice: "piano",
      popup: !!info.popup, host: run.mode === "drill" ? run.skill : run.curSkill || null, sinceAnchorMs: sinceMs, trialsSinceAnchor: sinceTrials },
      resp: v, correct, rt, replays: rp.n, guess, guessCorrect, rtGuess });
    if (guess != null && guess !== "idk") markChoices("#cal-grid", pc, guess); else { if (run) run.answered = true; const r1 = $("#cal-r1"); if (r1) r1.hidden = true; }
    if (v === "yes") markChoices("#cal-ch", isAnchor ? "yes" : "no", v);
    const gtxt = guess === "idk" ? "" : guess != null ? (guessCorrect ? ` — and you named it ✅` : ` (you guessed ${PC[guess]})`) : "";
    fb(correct, `${correct ? "✅ Right" : "❌ Nope"} — that was ${midiName(m)}${gtxt}. Here's ${PC[A]}:`);
    await sleep(400);
    await noteCue(A);
    return abort ? null : { correct };
  }

  // The diagnostic core: cleanser presence + timbre come from a stratified block.
  async function trName(info) {
    const p = P("name"), cond = nextCond("name");
    const wash = cond.wash !== false, timbre = cond.timbre || "piano", core = !!cond.core;
    const oct = core ? 4 : pick(p.octaves), dr = drawPc(), pc = dr.item, m = midiOf(pc, oct);
    const prevMidi = lastLabeled, prevPc = prevMidi == null ? null : pcOf(prevMidi);
    stage(head("name", info) + `
      <div class="cal-stage">
        <div class="cal-say">Name it — no reference tone.</div>
        <div class="cal-phase" id="cal-phase">${wash ? "🌀 clearing…" : "…"}</div>
        ${grid(PC.map((_, j) => j))}
        ${replayBtn}
        <div class="cal-fb" id="cal-fb"></div>
      </div>` + foot());
    // No-cleanser trials (the relative-pitch test) still get a real pause after the last note.
    const preGapMs = wash ? BREATH : 1800;
    await sleep(preGapMs); if (wash) await cleanser();
    if (abort) return null;
    setPhase(timbre === "sine" ? "🎧 name it ↓ (pure tone)" : "🎧 name it ↓");
    await playStim(m, timbre, 1.4); if (abort) return null;
    const rp = armReplay(() => playStim(m, timbre, 1.4));
    const { v, rt } = await ask("#cal-grid"); if (abort || v == null) return null;
    const resp = +v, correct = resp === pc;
    record("name", correct);
    logTrial("name", { ti: info.i, stim: { pc, oct, midi: m, wash, timbre, prevMidi, prevPc, prevInt: prevPc == null ? null : D.circ(prevPc, pc), preGapMs, core, draw: dr.draw, warm: dr.warm, warmAgoMs: dr.warmAgoMs },
      resp, correct, rt, replays: rp.n, errSemis: correct ? 0 : D.circ(pc, resp) });
    markChoices("#cal-grid", pc, resp);
    fb(correct, correct ? `✅ ${PC[pc]}` : `❌ it was ${PC[pc]}`);
    await sleep(400);
    exposed(pc);
    await playStim(m, timbre, 1.0); await sleep(700);
    await cueSample(pc);
    await playStim(m, timbre, 1.0); await sleep(700);           // end on the labeled note
    lastLabeled = m;
    return abort ? null : { correct };
  }

  // Hold it (v6): keep a note alive through noise or stray notes, then: the SAME
  // note, or a DIFFERENT one? (≤v5 the probe was a few cents off.)
  async function trHold(info) {
    const p = P("hold"), cond = nextCond("hold");
    const dur = run.mode === "calibration" && run.plan.holdDurs[info.i] ? run.plan.holdDurs[info.i] : p.range[0] + rand(p.range[1] - p.range[0] + 1);
    const pc = rand(12), m = midiOf(pc, 4), same = !!cond.same, interference = cond.interference || "noise";
    let probeSemis = 0;
    if (!same) {
      const near = Math.random() < p.nearFrac, opts = [];
      for (let d = -5; d <= 6; d++) if (d && (near ? Math.abs(d) === 1 : Math.abs(d) >= p.minDist)) opts.push(d);
      probeSemis = pick(opts);
    }
    const probePc = pcOf(m + probeSemis), vtype = pick(VOICES);           // same voice for both → only the note can differ
    stage(head("hold", info) + `
      <div class="cal-stage">
        <div class="cal-hint">${dur}s hold · ${interference === "tones" ? "stray notes" : "noise"} · same note or a different one?</div>
        <div class="cal-say">Lock onto this note. Keep it alive — don't hum.</div>
        <div class="cal-phase" id="cal-phase">🎧 listen</div>
        <div class="cal-count" id="cal-count"></div>
        <div class="cal-choices" id="cal-ch" hidden><button class="cal-choice" data-v="same">Same note</button><button class="cal-choice" data-v="diff">Different note</button></div>
        <div class="cal-fb" id="cal-fb"></div>
      </div>` + foot());
    await sleep(BREATH); if (abort) return null;
    await playTuned(m, 0, vtype, 1.3); await sleep(1300); if (abort) return null;
    setPhase(interference === "tones" ? "🎹 ignore these… hold it" : "🌫️ hold it…");
    countdown($("#cal-count"), dur);
    if (interference === "tones") await distractors(p.distractors, dur * 1000, [pc, probePc]); else await noiseBed(dur * 1000);
    if (abort) return null;
    const ce = $("#cal-count"); if (ce) ce.textContent = "";
    setPhase("🎧 same note?");
    await playTuned(m + probeSemis, 0, vtype, 1.3); if (abort) return null;
    const { v, rt } = await ask("#cal-ch"); if (abort || v == null) return null;
    const correct = (v === "same") === same;
    record("hold", correct);
    logTrial("hold", { ti: info.i, stim: { pc, dur, same, probeKind: "note", probeSemis, probePc, probeCents: probeSemis * 100, interference, distractors: interference === "tones" ? p.distractors : 0, voice: vtype }, resp: v, correct, rt });
    markChoices("#cal-ch", same ? "same" : "diff", v);
    fb(correct, `${correct ? "✅" : "❌"} ${same ? `Same note — ${midiName(m)}` : `Different — ${PC[pc]} then ${PC[probePc]} (${Math.abs(probeSemis)} semitone${Math.abs(probeSemis) > 1 ? "s" : ""} ${probeSemis > 0 ? "up" : "down"})`}`);
    lastLabeled = m + probeSemis;
    await sleep(2000);
    return abort ? null : { correct };
  }

  async function trTwins(info) {
    const p = P("twins"), a = rand(12), offset = pick(p.offsets), b = (a + offset) % 12;
    const octs = shuffle([3, 4, 5]), oddSlot = rand(3);
    const notes = octs.map((o, j) => midiOf(j === oddSlot ? b : a, o));
    let replays = 0;
    stage(head("twins", info) + `
      <div class="cal-stage">
        <div class="cal-say">Two of these share a note name, in different octaves. Which is the odd one out?</div>
        <div class="cal-dots">${[0, 1, 2].map((j) => `<span class="cal-dot" data-d="${j}">${j + 1}</span>`).join("")}</div>
        <button class="cal-cta ghost-cta" id="cal-replay">▶ replay</button>
        <div class="cal-choices" id="cal-ch" hidden>${[0, 1, 2].map((j) => `<button class="cal-choice" data-v="${j}">${j + 1}</button>`).join("")}</div>
        <div class="cal-fb" id="cal-fb"></div>
      </div>` + foot());
    const playSeq = async () => {
      for (let j = 0; j < 3 && !abort; j++) {
        root.querySelectorAll(".cal-dot").forEach((d) => d.classList.toggle("on", +d.dataset.d === j));
        await playMidi(notes[j], 0.9);
        if (j < 2) await sleep(900);                                 // answer as soon as the 3rd note starts
      }
      setTimeout(() => root.querySelectorAll(".cal-dot").forEach((d) => d.classList.remove("on")), 800);
    };
    $("#cal-replay").onclick = () => { replays++; playSeq(); };
    await sleep(BREATH); await playSeq(); if (abort) return null;
    const { v, rt } = await ask("#cal-ch"); if (abort || v == null) return null;
    const resp = +v, correct = resp === oddSlot;
    record("twins", correct);
    logTrial("twins", { ti: info.i, stim: { a, b, offset, octs, oddSlot, notes }, resp, correct, rt, replays });
    markChoices("#cal-ch", oddSlot, resp);
    fb(correct, `${correct ? "✅" : "❌"} ${notes.map(midiName).join(" · ")}`);
    lastLabeled = notes[2];
    await sleep(2400);
    return abort ? null : { correct };
  }

  async function trTriad(info) {
    const q = P("triad"), POS = ["bottom", "middle", "top"];
    const SHAPE = { maj: [4, 7], min: [3, 7], dim: [3, 6], aug: [4, 8] };
    const quality = pick(["maj", "min"].concat(q.dimAug ? ["dim", "aug"] : []));
    const [third, fifth] = SHAPE[quality];
    const inversion = pick([0].concat(q.firstInv ? [1] : [], q.secondInv ? [2] : []));
    const r = midiOf(rand(12), pick([3, 4]));
    let chord = inversion === 0 ? [r, r + third, r + fifth] : inversion === 1 ? [r + third, r + fifth, r + 12] : [r + fifth, r + 12, r + 12 + third];
    const spread = q.spread && Math.random() < 0.5;
    if (spread) chord = [chord[0], chord[1] + 12, chord[2] + 12];
    chord.sort((x, y) => x - y);
    const posIdx = rand(3), targetPc = pcOf(chord[posIdx]);
    let replays = 0;
    stage(head("triad", info) + `
      <div class="cal-stage">
        <div class="cal-say">There's a <b>${PC[targetPc]}</b> in this chord.<br>Bottom, middle, or top?</div>
        <div class="cal-phase" id="cal-phase">🌀 clearing…</div>
        <button class="cal-cta ghost-cta" id="cal-replay">▶ replay chord</button>
        <div class="cal-choices col" id="cal-ch" hidden>${POS.map((p, j) => `<button class="cal-choice" data-v="${j}">${p[0].toUpperCase() + p.slice(1)}</button>`).join("")}</div>
        <div class="cal-fb" id="cal-fb"></div>
      </div>` + foot());
    $("#cal-replay").onclick = () => { replays++; playChord(chord); };
    await sleep(BREATH); await cleanser(); if (abort) return null;
    setPhase("🎧 where is it? ↓");
    await playChord(chord); if (abort) return null;
    const { v, rt } = await ask("#cal-ch"); if (abort || v == null) return null;
    const resp = +v, correct = resp === posIdx;
    record("triad", correct);
    logTrial("triad", { ti: info.i, stim: { rootPc: pcOf(r), quality, inversion, spread, chord, targetPc, posIdx }, resp, correct, rt, replays });
    markChoices("#cal-ch", posIdx, resp);
    fb(correct, `${correct ? "✅" : "❌"} ${PC[targetPc]} was the <b>${POS[posIdx]}</b> note`);
    await sleep(400);
    await arpeggiate(chord); if (abort) return null;
    exposed(targetPc);
    await playMidi(chord[posIdx], 0.9); await sleep(650);
    await cueSample(targetPc);
    lastLabeled = chord[posIdx];
    return abort ? null : { correct };
  }

  async function trTune(info) {
    const p = P("tune"), cond = nextCond("tune"), inTune = !!cond.inTune;
    const pc = weightedPc(), oct = pick([3, 4, 5]), m = midiOf(pc, oct);
    const cents = inTune ? 0 : (Math.random() < 0.5 ? -1 : 1) * p.cents;
    const vtype = pick(VOICES);
    stage(head("tune", info) + `
      <div class="cal-stage">
        <div class="cal-say">Exactly on a note — or a hair off?</div>
        <div class="cal-hint">off by ±${p.cents}¢ when it's off</div>
        <div class="cal-phase" id="cal-phase">🌀 clearing…</div>
        <div class="cal-choices" id="cal-ch" hidden><button class="cal-choice" data-v="in">🎯 In tune</button><button class="cal-choice" data-v="off">〰️ Off</button></div>
        ${replayBtn}
        <div class="cal-fb" id="cal-fb"></div>
      </div>` + foot());
    await sleep(BREATH); await cleanser(true); if (abort) return null;
    setPhase("🎧 in tune or off? ↓");
    await playTuned(m, cents, vtype, 1.6); if (abort) return null;
    const rp = armReplay(() => playTuned(m, cents, vtype, 1.6));
    const { v, rt } = await ask("#cal-ch"); if (abort || v == null) return null;
    const correct = (v === "in") === inTune;
    record("tune", correct);
    logTrial("tune", { ti: info.i, stim: { pc, oct, inTune, cents, voice: vtype }, resp: v, correct, rt, replays: rp.n });
    markChoices("#cal-ch", inTune ? "in" : "off", v);
    fb(correct, `${correct ? "✅" : "❌"} ${inTune ? `Right on ${PC[pc]}` : `${cents > 0 ? "+" : ""}${cents}¢ off ${PC[pc]}`} — here's the real one:`);
    await sleep(400);
    await noteCue(pc, oct);
    return abort ? null : { correct };
  }

  // Triangulate: mystery note → imagine an assigned anchor → find the note from it.
  // Anchors are stratified over all 12, so the data shows which mental anchors work.
  async function trTri(info) {
    const p = P("tri"), cond = nextCond("tri"), anchor = Number.isFinite(cond.anchor) ? cond.anchor : rand(12);
    const dists = []; for (let d = -p.maxDist; d <= p.maxDist; d++) if (d) dists.push(d);
    const dist = pick(dists), target = (anchor + dist + 12) % 12, oct = pick(p.octaves), m = midiOf(target, oct);
    let replays = 0;
    stage(head("tri", info) + `
      <div class="cal-stage">
        <div class="cal-phase" id="cal-phase">🌀 clearing…</div>
        <div class="cal-say" id="tri-say">Listen to the mystery note.</div>
        <button class="cal-cta ghost-cta" id="cal-replay" hidden>▶ replay mystery note</button>
        ${grid(PC.map((_, j) => j))}
        <div class="cal-fb" id="cal-fb"></div>
      </div>` + foot());
    $("#cal-replay").onclick = () => { replays++; playMidi(m, 1.2); };
    await sleep(BREATH); await cleanser(); if (abort) return null;
    setPhase(`🧭 imagine ${PC[anchor]} → name it ↓`);
    const say = $("#tri-say"); if (say) say.innerHTML = `Mystery note… now hear <b>${PC[anchor]}</b> in your head (don't hum).<br>From ${PC[anchor]}, find the mystery note.`;
    await playMidi(m, 1.4); if (abort) return null;
    const rb = $("#cal-replay"); if (rb) rb.hidden = false;
    const { v, rt } = await ask("#cal-grid"); if (abort || v == null) return null;
    const resp = +v, correct = resp === target;
    record("tri", correct);
    logTrial("tri", { ti: info.i, stim: { anchor, target, dist, oct, midi: m }, resp, correct, rt, replays, errSemis: correct ? 0 : D.circ(target, resp) });
    markChoices("#cal-grid", target, resp);
    const rel = `${Math.abs(dist)} semitone${Math.abs(dist) > 1 ? "s" : ""} ${dist > 0 ? "above" : "below"} ${PC[anchor]}`;
    fb(correct, `${correct ? "✅" : "❌"} ${PC[target]} — ${rel}. Hear both with their tags: ${PC[anchor]} → ${PC[target]}`);
    await sleep(400);
    // The real anchor, then the mystery note — each followed by its PP-MIDI tag, in order.
    exposed(anchor); exposed(target);
    setPhase(`⚓ anchor: ${PC[anchor]}`);
    await playMidi(m - dist, 0.9); await sleep(750); if (abort) return null;
    await cueSample(anchor); if (abort) return null;
    setPhase(`🎯 mystery: ${PC[target]}`);
    await playMidi(m, 1.0); await sleep(750); if (abort) return null;
    await cueSample(target); if (abort) return null;
    lastLabeled = m;
    return abort ? null : { correct };
  }

  // Neighbors: "E♭ or D?" — chroma between next-door notes, no reference.
  // From L3 it's three next-door notes, and their names only appear once the note
  // sounds, so you can't pre-imagine the candidates — you recognize, then check.
  async function trPair(info) {
    // Cold draw: the TARGET is what short-term memory helps with most, so pick a cold
    // target first, then (cold policy) a position whose other choices are cold too.
    const p = P("pair"), n = p.n || 2, dt = drawCold(PC.map((_, j) => j), (x) => [x]), pc = dt.item;
    const setAt = (pos) => Array.from({ length: n }, (_, j) => (pc + (j - pos) * p.step + 24) % 12);
    const at = lastLabeledAt(), now0 = Date.now(), hot = (x) => at[x] && now0 - at[x] < D.WARM_MS;
    const okPos = [...Array(n).keys()].filter((q) => !setAt(q).some(hot));
    const pos = dt.draw === "cold" && okPos.length ? pick(okPos) : rand(n), set = setAt(pos);
    const fresh = set.map((x) => at[x]).filter(Boolean);
    const dr = { draw: dt.draw, warm: set.some(hot), targetWarm: dt.warm, warmAgoMs: fresh.length ? now0 - Math.max(...fresh) : null };
    const oct = pick(p.octaves), m = midiOf(pc, oct);
    const vtype = p.synth && Math.random() < 0.5 ? pick(VOICES) : null;
    const names = (xs) => xs.map((x) => `<b>${PC[x]}</b>`).join(xs.length > 2 ? ", " : " or ").replace(/, (?=[^,]*$)/, " or ");
    stage(head("pair", info) + `
      <div class="cal-stage">
        <div class="cal-say" id="pair-say">${p.reveal ? "Which next-door note? The three names appear with it." : `Is this ${names(set)}?`}</div>
        <div class="cal-phase" id="cal-phase">🌀 clearing…</div>
        <div class="cal-choices${n > 2 ? " trio" : ""}" id="cal-ch" hidden>${set.map((x) => `<button class="cal-choice big-note" data-v="${x}">${PC[x]}</button>`).join("")}</div>
        ${replayBtn}
        <div class="cal-fb" id="cal-fb"></div>
      </div>` + foot());
    await sleep(BREATH); await cleanser(); if (abort) return null;
    const hear = () => (vtype ? playTuned(m, 0, vtype, p.dur) : playMidi(m, p.dur));
    setPhase(vtype ? "🎧 which one? (synth)" : "🎧 which one?");
    await hear(); if (abort) return null;
    const say = $("#pair-say"); if (p.reveal && say) say.innerHTML = `${names(set)}?`;
    const rp = armReplay(hear);
    const { v, rt } = await ask("#cal-ch"); if (abort || v == null) return null;
    const resp = +v, correct = resp === pc;
    record("pair", correct);
    logTrial("pair", { ti: info.i, stim: { pc, set, pair: set, nChoices: n, pos, reveal: !!p.reveal, step: p.step, oct, timbre: vtype || "piano", dur: p.dur, draw: dr.draw, warm: dr.warm, targetWarm: dr.targetWarm, warmAgoMs: dr.warmAgoMs }, resp, correct, rt, replays: rp.n, errSemis: correct ? 0 : D.circ(pc, resp) });
    markChoices("#cal-ch", pc, resp);
    fb(correct, `${correct ? "✅" : "❌"} it was ${PC[pc]}`);
    await sleep(300);
    await noteCue(pc, oct);
    return abort ? null : { correct };
  }

  // Gut & check: name it on instinct (locked in), then check with your inner MIDI
  // and keep or change. Logging both answers shows whether checking helps.
  async function trGut(info) {
    const p = P("gut"), dr = drawPc(), pc = dr.item, oct = pick(p.octaves), m = midiOf(pc, oct);
    stage(head("gut", info) + `
      <div class="cal-stage">
        <div class="cal-say" id="gut-say">⚡ Gut answer first — tap the first name that comes.</div>
        <div class="cal-phase" id="cal-phase">🌀 clearing…</div>
        ${grid(PC.map((_, j) => j))}
        <button class="cal-cta ghost-cta" id="gut-keep" hidden>✓ Keep it</button>
        <button class="cal-cta ghost-cta" id="gut-again" hidden>▶ Hear it again</button>
        <div class="cal-fb" id="cal-fb"></div>
      </div>` + foot());
    await sleep(BREATH); await cleanser(); if (abort) return null;
    setPhase("⚡ gut ↓");
    await playMidi(m, 1.4); if (abort) return null;
    const a1 = await ask("#cal-grid"); if (abort || a1.v == null) return null;
    const gut = +a1.v, t1 = performance.now();
    root.querySelectorAll("#cal-grid [data-v]").forEach((b) => b.classList.toggle("gut", b.dataset.v === String(gut)));
    const say = $("#gut-say"); if (say) say.innerHTML = `Gut: <b>${PC[gut]}</b>. Now check it with your inner MIDI — keep it, or tap a different note.`;
    setPhase("🧠 check ↓");
    const keep = $("#gut-keep"); if (keep) { keep.hidden = false; keep.textContent = `✓ Keep ${PC[gut]}`; keep.onclick = () => done(String(gut)); }
    let checkReplays = 0;                                           // Nov 13: hear it again while checking (as often as you like)
    const ag = $("#gut-again"); if (ag) { ag.hidden = false; ag.onclick = () => { checkReplays++; playMidi(m, 1.4); }; }
    root.querySelectorAll("#cal-grid [data-v]").forEach((b) => (b.onclick = () => done(b.dataset.v)));
    const v2 = await wait(); if (abort || v2 == null) return null;
    const resp = +v2, rtCheck = Math.round(performance.now() - t1), correct = resp === pc, gutCorrect = gut === pc, changed = resp !== gut;
    if (keep) keep.hidden = true;
    if (ag) ag.hidden = true;
    record("gut", correct);
    logTrial("gut", { ti: info.i, stim: { pc, oct, midi: m, timbre: "piano", wash: true, draw: dr.draw, warm: dr.warm, warmAgoMs: dr.warmAgoMs }, gut, gutCorrect, resp, correct, changed,
      rt: a1.rt, rtCheck, checkReplays, errGut: gutCorrect ? 0 : D.circ(pc, gut), errSemis: correct ? 0 : D.circ(pc, resp) });
    markChoices("#cal-grid", pc, resp);
    const verdict = !changed ? (correct ? "gut was right ✓" : "kept the gut — it was off") : gutCorrect ? "your check talked you OUT of the right answer" : correct ? "your check fixed it ✓" : "the check didn't save it";
    fb(correct, `${correct ? "✅" : "❌"} it was ${PC[pc]} · gut ${PC[gut]}${changed ? ` → ${PC[resp]}` : ""} — ${verdict}`);
    await sleep(400);
    await noteCue(pc, oct);
    return abort ? null : { correct };
  }

  // Inner tuner: imagine a named note, then hear one a hair off true pitch —
  // higher or lower than what you imagined? Graded against TRUE pitch, so the
  // feedback pulls your imagined notes toward it; the 50% point over many
  // trials is where your imagined note actually sits (no mic needed).
  async function trTuner(info) {
    const p = P("tuner"), cond = nextCond("tuner"), dr = drawPc(), pc = dr.item, oct = pick(p.octaves), m = midiOf(pc, oct);
    const mags = p.cents, cents = (cond.sign || (Math.random() < 0.5 ? -1 : 1)) * mags[(cond.mag ?? rand(mags.length)) % mags.length];
    const vtype = pick(VOICES), secs = p.secs;
    stage(head("tuner", info) + `<div class="cal-stage"><div class="cal-phase">🌀 clearing your ear…</div></div>` + foot());
    await sleep(BREATH); await cleanser(true); if (abort) return null;
    stage(head("tuner", info) + `
      <div class="cal-stage">
        <div class="cal-say">Hear this note in your head — don't hum:</div>
        <div class="cal-big">${PC[pc]}</div>
        <div class="cal-count" id="cal-count">${Math.ceil(secs)}</div>
        <div class="cal-phase" id="cal-phase"></div>
        <div class="cal-choices" id="cal-ch" hidden><button class="cal-choice" data-v="down">⬇ Lower than mine</button><button class="cal-choice" data-v="up">⬆ Higher than mine</button></div>
        <div class="cal-fb" id="cal-fb"></div>
      </div>` + foot());
    await countdown($("#cal-count"), Math.ceil(secs)); if (abort) return null;
    setPhase("🎧 higher or lower than yours? ↓");
    await playTuned(m, cents, vtype, 1.4); if (abort) return null;
    const { v, rt } = await ask("#cal-ch"); if (abort || v == null) return null;
    const correct = (v === "up") === cents > 0;
    record("tuner", correct);
    logTrial("tuner", { ti: info.i, stim: { pc, oct, cents, voice: vtype, secs, draw: dr.draw, warm: dr.warm, warmAgoMs: dr.warmAgoMs }, resp: v, correct, rt });
    markChoices("#cal-ch", cents > 0 ? "up" : "down", v);
    fb(correct, `${correct ? "✅" : "❌"} that tone was ${Math.abs(cents)}¢ ${cents > 0 ? "sharp" : "flat"} of true ${PC[pc]} — here's the real one:`);
    await sleep(400);
    await noteCue(pc, oct);
    return abort ? null : { correct };
  }

  // Tag at home?: a PP-MIDI tag, half the time shifted — is it at its real pitch?
  // Recognizing the SONG is easy; this asks whether the tag's PITCH is stored too.
  async function trTagHome(info) {
    const p = P("taghome"), cond = nextCond("taghome"), home = cond.home ?? Math.random() < 0.5;
    const dr = drawPc(), pc = dr.item;
    const cents = home ? 0 : (cond.sign || (Math.random() < 0.5 ? -1 : 1)) * pick(p.cents);
    let variant = null;
    stage(head("taghome", info) + `
      <div class="cal-stage">
        <div class="cal-say">Is this song tag at its <b>real pitch</b>?</div>
        <div class="cal-phase" id="cal-phase">🌀 clearing…</div>
        <div class="cal-choices" id="cal-ch" hidden><button class="cal-choice" data-v="home">🏠 Home</button><button class="cal-choice" data-v="shifted">↕ Shifted</button></div>
        ${replayBtn}
        <div class="cal-fb" id="cal-fb"></div>
      </div>` + foot());
    await sleep(BREATH); await cleanser(); if (abort) return null;
    setPhase("🎧 home or shifted? ↓");
    const r = await grainTag(pc, cents); if (abort) return null;
    variant = r ? r.variantIdx : null;
    const rp = armReplay(() => grainTag(pc, cents));
    const { v, rt } = await ask("#cal-ch"); if (abort || v == null) return null;
    const correct = (v === "home") === home;
    record("taghome", correct);
    logTrial("taghome", { ti: info.i, stim: { pc, cents, home, variant, player: "grain", draw: dr.draw, warm: dr.warm, warmAgoMs: dr.warmAgoMs }, resp: v, correct, rt, replays: rp.n });
    markChoices("#cal-ch", home ? "home" : "shifted", v);
    fb(correct, `${correct ? "✅" : "❌"} ${home ? `that was ${PC[pc]}'s tag at home` : `${PC[pc]}'s tag, shifted ${cents > 0 ? "up" : "down"} ${Math.abs(cents)}¢`} — home is:`);
    await sleep(400);
    await noteCue(pc);
    return abort ? null : { correct };
  }

  // Name or hold?: hold a note through noise or stray notes; half the time you're
  // TOLD its name. The probe is the same note or a full semitone off, so holding
  // the name alone can work. Afterwards (optional): how did you hold it?
  async function trNHold(info) {
    const p = P("nhold"), cond = nextCond("nhold"), dr = drawPc(), pc = dr.item, m = midiOf(pc, 4);
    const labeled = !!cond.labeled, interference = cond.interference || "noise", same = !!cond.same;
    const dur = p.range[0] + rand(p.range[1] - p.range[0] + 1), probeSemis = same ? 0 : (Math.random() < 0.5 ? -1 : 1) * p.semis;
    const vtype = pick(VOICES);
    stage(head("nhold", info) + `
      <div class="cal-stage">
        <div class="cal-hint">${dur}s hold · ${interference === "tones" ? "stray notes" : "noise"} · probe: same note or a semitone off</div>
        <div class="cal-big${labeled ? " ok-glow" : ""}">${labeled ? PC[pc] : "?"}</div>
        <div class="cal-say">${labeled ? "That's its name — hold the sound, the name, or both." : "No name this time — hold the sound (or name it yourself)."}</div>
        <div class="cal-phase" id="cal-phase">🎧 listen</div>
        <div class="cal-count" id="cal-count"></div>
        <div class="cal-choices" id="cal-ch" hidden><button class="cal-choice" data-v="same">Same</button><button class="cal-choice" data-v="diff">Different</button></div>
        <div class="cal-fb" id="cal-fb"></div>
        <div id="nh-strat" hidden></div>
      </div>` + foot());
    await sleep(BREATH); if (abort) return null;
    if (labeled) run.answered = true;                                // the name is on screen while it sounds
    await playTuned(m, 0, vtype, 1.3); await sleep(1300); if (abort) return null;
    run.answered = false;
    setPhase(interference === "tones" ? "🎹 ignore these… hold it" : "🌫️ hold it…");
    countdown($("#cal-count"), dur);
    if (interference === "tones") await distractors(p.distractors, dur * 1000, pc); else await noiseBed(dur * 1000);
    if (abort) return null;
    const ce = $("#cal-count"); if (ce) ce.textContent = "";
    setPhase("🎧 probe — same note?");
    await playTuned(m + probeSemis, 0, vtype, 1.3); if (abort) return null;
    const { v, rt } = await ask("#cal-ch"); if (abort || v == null) return null;
    const correct = (v === "same") === same;
    record("nhold", correct);
    markChoices("#cal-ch", same ? "same" : "diff", v);
    fb(correct, `${correct ? "✅" : "❌"} ${same ? `Same note — ${PC[pc]}` : `Different — ${PC[pc]} then ${PC[pcOf(m + probeSemis)]} (a semitone ${probeSemis > 0 ? "up" : "down"})`}`);
    // Optional, 4 s: how did you hold it? (tap or ignore)
    const st = $("#nh-strat");
    if (st) {
      st.hidden = false;
      st.innerHTML = `<div class="cal-hint">How did you hold it? (optional)</div><div class="cal-ci-opts">${[["sound", "🎧 the sound"], ["name", "🏷️ the name"], ["both", "🤝 both"]].map(([k, t]) => `<button class="cal-ci" data-s="${k}">${t}</button>`).join("")}</div>`;
      st.querySelectorAll("[data-s]").forEach((b) => (b.onclick = () => done(b.dataset.s)));
    }
    const tm = later(() => done(null), 4000);
    const strategy = await wait(); clearTimeout(tm); if (abort) return null;
    if (st) st.hidden = true;
    logTrial("nhold", { ti: info.i, stim: { pc, oct: 4, dur, labeled, interference, distractors: interference === "tones" ? p.distractors : 0, same, probeSemis, voice: vtype, draw: dr.draw, warm: dr.warm, warmAgoMs: dr.warmAgoMs },
      resp: v, correct, rt, strategy: strategy || null });
    lastLabeled = m + probeSemis;
    await sleep(600);
    return abort ? null : { correct };
  }

  // What key? (v7, replaces Octave twins): a major/minor triad or a short
  // progression — name the key (the chord's root). Learns chords by their
  // overall color rather than note by note. Cleanser first, so the previous
  // answer can't serve as a reference.
  const DEG = { I: [0, 4, 7], ii: [2, 5, 9], IV: [5, 9, 12], V: [7, 11, 14], vi: [9, 12, 16] };
  function voiceNear(chord, center) {                          // pick the inversion/octave nearest a center pitch
    let best = null;
    for (let inv = 0; inv < 3; inv++) for (const sh of [-24, -12, 0, 12]) {
      const c = chord.map((m, j) => m + sh + (j < inv ? 12 : 0)).sort((a, b) => a - b);
      const d = Math.abs(c.reduce((a, b) => a + b, 0) / 3 - center);
      if (!best || d < best.d) best = { c, d };
    }
    return best.c;
  }
  async function trKey(info) {
    const p = P("key"), dr = drawPc(), keyPc = dr.item, oct = pick(p.octaves), tonic = midiOf(keyPc, oct);
    const quality = p.kind === "triad" && p.minor && Math.random() < 0.5 ? "min" : "maj";
    let chords, prog = null, inversion = 0;
    if (p.kind === "triad") {
      const iv = quality === "min" ? [0, 3, 7] : [0, 4, 7];
      inversion = p.inv ? rand(3) : 0;
      chords = [iv.map((x, j) => tonic + x + (j < inversion ? 12 : 0)).sort((a, b) => a - b)];
    } else {
      prog = pick(p.progs);
      const center = tonic + 5;
      chords = prog.split("-").map((dg) => voiceNear(DEG[dg].map((x) => tonic + x), center));
      chords[chords.length - 1] = voiceNear(DEG.I.map((x) => tonic + x), center);
    }
    let stopProg = false;                                          // answering stops the rest of the progression
    const playAll = async () => {
      stopProg = false;
      for (let i = 0; i < chords.length && !abort && !stopProg; i++) { await playChord(chords[i], chords.length > 1 ? 0.95 : 1.8); if (chords.length > 1) await sleep(900); }
    };
    stage(head("key", info) + `
      <div class="cal-stage">
        <div class="cal-say">${p.kind === "triad" ? "Which chord is this? Name its root." : "What key is this progression in?"}</div>
        <div class="cal-phase" id="cal-phase">🌀 clearing…</div>
        ${grid(PC.map((_, j) => j))}
        ${replayBtn}
        <div class="cal-fb" id="cal-fb"></div>
      </div>` + foot());
    await sleep(BREATH); await cleanser(); if (abort) return null;
    setPhase(p.kind === "triad" ? "🎧 which chord? ↓" : "🎧 which key? ↓");
    if (chords.length === 1) await playChord(chords[0], 1.8);
    else { playAll(); }                                            // answer any time once it starts
    if (abort) return null;
    const rp = armReplay(() => (chords.length === 1 ? playChord(chords[0], 1.8) : playAll()));
    const { v, rt } = await ask("#cal-grid"); stopProg = true; if (abort || v == null) return null;
    const resp = +v, correct = resp === keyPc;
    record("key", correct);
    logTrial("key", { ti: info.i, stim: { pc: keyPc, keyPc, kind: p.kind, quality, inversion, prog, oct, chords, draw: dr.draw, warm: dr.warm, warmAgoMs: dr.warmAgoMs },
      resp, correct, rt, replays: rp.n, errSemis: correct ? 0 : D.circ(keyPc, resp) });
    markChoices("#cal-grid", keyPc, resp);
    fb(correct, `${correct ? "✅" : "❌"} ${PC[keyPc]} ${quality === "min" ? "minor" : "major"}${prog ? ` · ${prog}` : ""} — the chord, then its root's tag:`);
    await sleep(400);
    await playChord(chords[chords.length - 1], 1.2); await sleep(1100); if (abort) return null;
    await noteCue(keyPc, oct);
    return abort ? null : { correct };
  }

  // 🎛️ Tune the knob (v10): see a name, imagine it, then slide a sustained tone until it
  // matches what you hear inside. No voice involved, so the error (in cents) shows where
  // the IMAGINED note sits. The slider's centre is shifted at random off the true pitch
  // and the tone starts ≥60¢ away, so the slider's position gives nothing away.
  async function trKnob(info) {
    const p = P("knob"), dr = drawPc(), pc = dr.item, oct = pick(p.octaves), m = midiOf(pc, oct), vtype = pick(["triangle", "sine"]);
    const shift = Math.round((Math.random() * 2 - 1) * 150), lo = shift - p.range, hi = shift + p.range;
    let start; do { start = Math.round(lo + Math.random() * (hi - lo)); } while (Math.abs(start) < 60);
    stage(head("knob", info) + `<div class="cal-stage"><div class="cal-phase">🌀 clearing your ear…</div></div>` + foot());
    await sleep(BREATH); await cleanser(true); if (abort) return null;
    stage(head("knob", info) + `
      <div class="cal-stage">
        <div class="cal-say">Imagine this note, then slide the tone onto it:</div>
        <div class="cal-big">${PC[pc]}</div>
        <input type="range" id="knob" class="knob" min="${lo}" max="${hi}" step="1" value="${start}">
        <div class="cal-hint">Touch and drag — the tone plays while you hold. Take your time.</div>
        <div class="cal-choices" id="knob-go" hidden><button class="cal-choice" data-v="ok">✓ That's it</button></div>
        <div class="cal-fb" id="cal-fb"></div>
      </div>` + foot());
    const syn = new Tone.Synth({ oscillator: { type: vtype }, envelope: { attack: 0.03, decay: 0, sustain: 1, release: 0.15 } }).toDestination();
    syn.volume.value = -10;
    const el = $("#knob"); let on = false, touches = 0, moves = 0;
    const hz = () => hzOf(m, +el.value);
    const down = () => { if (abort || on) return; on = true; touches++; heard(m, "note", +el.value); try { syn.triggerAttack(hz()); } catch (_) {} };
    const up = () => { if (!on) return; on = false; try { syn.triggerRelease(); } catch (_) {} };
    el.addEventListener("pointerdown", down); el.addEventListener("touchstart", down, { passive: true });
    ["pointerup", "pointercancel", "touchend", "touchcancel", "blur"].forEach((ev) => el.addEventListener(ev, up));
    el.addEventListener("input", () => { moves++; if (on) { try { syn.frequency.rampTo(hz(), 0.015); } catch (_) {} } else if (!abort) { heard(m, "note", +el.value); try { syn.triggerAttackRelease(hz(), 0.6); } catch (_) {} } });
    const go = await ask("#knob-go");
    up(); setTimeout(() => { try { syn.dispose(); } catch (_) {} }, 400);
    if (abort || go.v == null) return null;
    const err = +el.value, correct = Math.abs(err) <= p.tol;
    el.disabled = true;
    record("knob", correct);
    logTrial("knob", { ti: info.i, stim: { pc, oct, shift, start, lo, hi, tol: p.tol, voice: vtype, draw: dr.draw, warm: dr.warm, warmAgoMs: dr.warmAgoMs },
      resp: err, errCents: err, absErr: Math.abs(err), correct, rt: go.rt, touches, moves });
    if (run) run.answered = true;
    const kg = $("#knob-go"); if (kg) kg.hidden = true;
    fb(correct, `${correct ? "✅" : "❌"} ${Math.abs(err) < 8 ? `Dead on — that's true ${PC[pc]}` : `${Math.abs(err)}¢ ${err < 0 ? "flat" : "sharp"} of true ${PC[pc]}`} (±${p.tol}¢ counts) — here's the real one:`);
    await sleep(400);
    await noteCue(pc, oct);
    return abort ? null : { correct };
  }

  // ⚡ Flash naming (v10): Blindfold naming with a time limit from the note's onset; a late
  // answer is a miss. Trains instant recognition instead of the slow 12-way search.
  async function trFlash(info) {
    const p = P("flash"), dr = drawPc(), pc = dr.item, oct = pick(p.octaves), m = midiOf(pc, oct), W = p.windowMs;
    stage(head("flash", info) + `
      <div class="cal-stage">
        <div class="cal-say">Name it — fast. ⚡ ${(W / 1000).toFixed(1)} s</div>
        <div class="cal-phase" id="cal-phase">🌀 clearing…</div>
        <div class="fl-bar"><div id="fl-fill"></div></div>
        ${grid(PC.map((_, j) => j))}
        <div class="cal-fb" id="cal-fb"></div>
      </div>` + foot());
    await sleep(BREATH); await cleanser(); if (abort) return null;
    setPhase("⚡ go!");
    await playMidi(m, 1.2); if (abort) return null;
    const fill = $("#fl-fill"); if (fill) { fill.style.transition = `width ${W}ms linear`; void fill.offsetWidth; fill.style.width = "0%"; }
    const tm = later(() => done("__late"), W);
    const { v, rt } = await ask("#cal-grid"); clearTimeout(tm);
    if (abort || v == null) return null;
    const late = v === "__late", resp = late ? null : +v, correct = !late && resp === pc;
    if (fill) { fill.style.transition = "none"; fill.style.width = fill.getBoundingClientRect().width + "px"; }
    record("flash", correct);
    logTrial("flash", { ti: info.i, stim: { pc, oct, midi: m, windowMs: W, draw: dr.draw, warm: dr.warm, warmAgoMs: dr.warmAgoMs }, resp, correct, rt: late ? null : rt, late,
      errSemis: correct || late ? 0 : D.circ(pc, resp) });
    markChoices("#cal-grid", pc, late ? null : resp);
    fb(correct, late ? `⏱ Too slow — it was ${PC[pc]}` : correct ? `✅ ${PC[pc]} in ${(rt / 1000).toFixed(1)} s` : `❌ it was ${PC[pc]}`);
    await sleep(300);
    await noteCue(pc, oct);
    return abort ? null : { correct };
  }

  // 🔬 Pick apart (Nov 13): a chord sounds as one unit; you take it apart — sing each
  // voice (mic grades it, if on) and name it, bottom to top. Nothing is revealed until
  // all voices are in. If the answers are the chord's shape shifted by k semitones,
  // that's logged as `transposed: k` — the intervals were heard, the level wasn't.
  async function trVoices(info) {
    const p = P("voices"), sing = singOn(), size = pick(p.sizes), dr = drawPc(), rootPc = dr.item, oct = pick(p.octaves);
    const Q = size === 2 ? pick([[3], [4], [5], [7], [8], [9], [10], [11]]) : size === 3 ? pick([[4, 7], [3, 7], [3, 6], [4, 8]]) : pick(p.sevenths ? [[4, 7, 11], [3, 7, 10], [4, 7, 10], [3, 6, 10]] : [[4, 7, 11], [3, 7, 10]]);
    let chord = [0, ...Q].map((x) => midiOf(rootPc, oct) + x);
    const inversion = p.inv && size >= 3 ? rand(size) : 0;
    for (let i = 0; i < inversion; i++) chord.push(chord.shift() + 12);
    if (p.spread && size >= 3 && Math.random() < 0.5) chord = [chord[0] - 12, ...chord.slice(1)];
    chord.sort((a, b) => a - b);
    const pcs = chord.map(pcOf), POS = size === 2 ? ["bottom", "top"] : size === 3 ? ["bottom", "middle", "top"] : ["bottom", "2nd", "3rd", "top"];
    let replays = 0;
    stage(head("voices", info) + `
      <div class="cal-stage">
        <div class="cal-say" id="vc-say">${size} notes. Hear them as one — then pull them apart, bottom to top.</div>
        <div class="cal-phase" id="cal-phase">🌀 clearing…</div>
        <div class="vc-slots" id="vc-slots">${POS.map((x, i) => `<span class="vc-slot" data-i="${i}">${x}</span>`).join("")}</div>
        <button class="cal-cta ghost-cta" id="vc-replay" hidden>▶ chord again</button>
        <div class="cal-meter" id="vc-meter" hidden><div class="cal-meter-bar" id="cal-meter"></div></div>
        <div class="cal-choices" id="vc-sing" hidden><button class="cal-choice" data-v="go">🎤 Sing it</button></div>
        ${grid(PC.map((_, j) => j))}
        <div class="cal-fb" id="cal-fb"></div>
      </div>` + foot());
    await sleep(BREATH); await cleanser(); if (abort) return null;
    setPhase("🎧 the chord");
    await playChord(chord, 2.2); await sleep(1500); if (abort) return null;
    const rb = $("#vc-replay"); if (rb) { rb.hidden = false; rb.onclick = () => { replays++; playChord(chord, 2.2); }; }
    const voices = []; const t0 = performance.now();
    for (let i = 0; i < size && !abort; i++) {
      root.querySelectorAll(".vc-slot").forEach((el) => el.classList.toggle("on", +el.dataset.i === i));
      let sung = null;
      if (sing) {
        setPhase(`🎤 sing the ${POS[i]} note`);
        const go = await ask("#vc-sing"); if (abort || go.v == null) return null;
        const sg = $("#vc-sing"); if (sg) sg.hidden = true;
        const mt = $("#vc-meter"); if (mt) mt.hidden = false;
        sung = await captureSung(2300, (lvl) => { const b2 = $("#cal-meter"); if (b2) b2.style.width = `${Math.round(lvl * 100)}%`; });
        if (abort) return null;
        if (mt) mt.hidden = true;
        if (sung && sung.ok) { sung.cents = Math.round(((((sung.midi - pcs[i]) % 12) + 18) % 12 - 6) * 100); sung.oct = Math.floor(Math.round(sung.midi) / 12) - 1; }
      }
      setPhase(`🎯 name the ${POS[i]} note ↓`);
      const { v, rt } = await ask("#cal-grid"); if (abort || v == null) return null;
      const resp = +v;
      root.querySelectorAll("#cal-grid [data-v]").forEach((b2) => { b2.onclick = null; b2.classList.toggle("picked", b2.dataset.v === v); });
      voices.push({ pos: POS[i], midi: chord[i], pc: pcs[i], resp, correct: resp === pcs[i], rt, sing: sung });
      await sleep(250);
      root.querySelectorAll("#cal-grid .picked").forEach((b2) => b2.classList.remove("picked"));
    }
    if (abort) return null;
    if (rb) rb.hidden = true;
    const nCorrect = voices.filter((x) => x.correct).length, correct = nCorrect === size;
    // Same shape, shifted? (every response − its voice = the same k, k ≠ 0)
    const ks = new Set(voices.map((x) => D.circ(x.pc, x.resp))), transposed = ks.size === 1 ? [...ks][0] : null;
    record("voices", correct);
    logTrial("voices", { ti: info.i, stim: { root: rootPc, quality: Q.join("-"), size, inversion, spread: chord[1] - chord[0] > 12, chord, pcs, oct, draw: dr.draw, warm: dr.warm, warmAgoMs: dr.warmAgoMs },
      voices, nCorrect, correct, transposed, rt: Math.round(performance.now() - t0), replays, resp: voices.map((x) => x.resp).join("-") });
    if (run) run.answered = true;
    // Reveal: each voice with its name, bottom to top, then the chord again.
    const slots = root.querySelectorAll(".vc-slot");
    slots.forEach((el, i) => { el.textContent = `${PC[pcs[i]]}${voices[i].correct ? " ✓" : ` ✗ (${PC[voices[i].resp]})`}`; el.classList.toggle("ok", voices[i].correct); el.classList.toggle("bad", !voices[i].correct); el.classList.remove("on"); });
    const sungTxt = sing ? voices.filter((x) => x.sing && x.sing.ok).map((x) => `${PC[x.pc]} ${x.sing.cents > 0 ? "+" : ""}${x.sing.cents}¢`).join(" · ") : "";
    fb(correct, `${correct ? "✅ All " + size : `${nCorrect}/${size}`}${transposed ? ` — same shape, ${Math.abs(transposed)} semitone${Math.abs(transposed) > 1 ? "s" : ""} ${transposed > 0 ? "up" : "down"} (relative pitch did the work)` : ""}${sungTxt ? `<br>sung: ${sungTxt}` : ""}`);
    await sleep(400);
    for (let i = 0; i < size && !abort; i++) { slots[i].classList.add("on"); await playMidi(chord[i], 0.8); await sleep(650); slots[i].classList.remove("on"); }
    if (abort) return null;
    await playChord(chord, 1.6); await sleep(1700);
    lastLabeled = chord[chord.length - 1];
    return abort ? null : { correct };
  }

  // 🔍 Find the C (Nov 14 — Lucas's favorite): he hears C absolutely, so: a 7th chord
  // with a C in it → find the C, say what it is in the chord (root / 3rd / 5th / 7th)
  // and the quality — that names the chord (C as the ♭3 of a m7 → Am7). Over time the
  // chord's own colour should take over from the deduction.
  const FC_Q = { maj7: [0, 4, 7, 11], "7": [0, 4, 7, 10], m7: [0, 3, 7, 10], m7b5: [0, 3, 6, 10], mMaj7: [0, 3, 7, 11], dim7: [0, 3, 6, 9] };
  const FC_SYM = { maj7: "maj7", "7": "7", m7: "m7", m7b5: "m7♭5", mMaj7: "m(maj7)", dim7: "°7" };
  const FC_ROLE = ["root", "3rd", "5th", "7th"];
  const pcSet = (r, Q) => Q.map((x) => (r + x) % 12).sort((a, b) => a - b).join();
  async function trFindC(info) {
    const p = P("findc"), qual = pick(p.quals), Q = FC_Q[qual], role = rand(4), rootPc = (12 - Q[role]) % 12;
    let chord = Q.map((x) => midiOf(rootPc, pick(p.octaves)) + x);
    const inversion = p.inv ? rand(4) : 0;
    for (let i = 0; i < inversion; i++) chord.push(chord.shift() + 12);
    chord.sort((a, b) => a - b);
    const drop2 = p.drop2 && Math.random() < 0.5; if (drop2) chord[2] -= 12;
    chord.sort((a, b) => a - b);
    while (chord[0] > 62) chord = chord.map((m) => m - 12);
    while (chord[0] < 45) chord = chord.map((m) => m + 12);
    const name = `${PC[rootPc]}${FC_SYM[qual]}`;
    stage(head("findc", info) + `
      <div class="cal-stage">
        <div class="cal-say">Find the C. What is it in the chord — and what kind of 7th chord is it?</div>
        <div class="cal-phase" id="cal-phase">🌀 clearing…</div>
        <div class="cal-choices" id="fc-role" hidden>${FC_ROLE.map((r, i) => `<button class="cal-choice" data-v="${i}">C = ${r}</button>`).join("")}</div>
        <div class="cal-choices" id="fc-qual" hidden>${p.quals.map((q) => `<button class="cal-choice" data-v="${q}">${FC_SYM[q]}</button>`).join("")}</div>
        <button class="cal-cta ghost-cta" id="fc-replay" hidden>▶ chord again</button>
        <div class="cal-fb" id="cal-fb"></div>
      </div>` + foot());
    await sleep(BREATH); await cleanser(); if (abort) return null;
    setPhase("🎧 the chord"); await playChord(chord, p.dur); if (abort) return null;
    let replays = 0; const rb = $("#fc-replay"); if (rb) { rb.hidden = false; rb.onclick = () => { replays++; playChord(chord, p.dur); }; }
    setPhase("↓ where's the C?");
    const a = await ask("#fc-role"); if (abort || a.v == null) return null;
    root.querySelectorAll("#fc-role [data-v]").forEach((b) => { b.onclick = null; b.classList.toggle("picked", b.dataset.v === a.v); });
    setPhase("↓ which 7th chord?");
    const b = await ask("#fc-qual"); if (abort || b.v == null) return null;
    if (rb) rb.hidden = true;
    const roleResp = +a.v, qualResp = b.v, respRoot = (12 - FC_Q[qualResp][roleResp]) % 12;
    const correct = pcSet(respRoot, FC_Q[qualResp]) === pcSet(rootPc, Q);          // °7 is symmetric: any spelling of the same notes counts
    record("findc", correct);
    logTrial("findc", { ti: info.i, stim: { rootPc, qual, role, chord, inversion, drop2, name, nRoles: 4, nQual: p.quals.length },
      roleResp, qualResp, respRoot, roleOk: roleResp === role || correct, qualOk: qualResp === qual, resp: `${PC[respRoot]}${FC_SYM[qualResp]}`, correct, rt: a.rt + b.rt, rtRole: a.rt, rtQual: b.rt, replays });
    root.querySelectorAll("#fc-role [data-v]").forEach((x) => x.classList.remove("picked"));
    markChoices("#fc-role", role, roleResp); markChoices("#fc-qual", qual, qualResp);
    fb(correct, `${correct ? "✅" : "❌"} <b>${name}</b> — C is the ${FC_ROLE[role]}${correct ? "" : ` (you said ${PC[respRoot]}${FC_SYM[qualResp]})`}. Here's the C, the root, then the chord:`);
    await sleep(500);
    await playMidi(chord.find((m) => pcOf(m) === 0), 0.9); await sleep(850); if (abort) return null;
    await playMidi(chord.find((m) => pcOf(m) === rootPc) ?? midiOf(rootPc, 3), 0.9); await sleep(850); if (abort) return null;
    await arpeggiate(chord); await playChord(chord, 1.8); await sleep(1900);
    lastLabeled = chord[chord.length - 1];
    return abort ? null : { correct };
  }

  // 🕸️ Triad web (WIP, Nov 14; after Aimee Nolte): one triad, all its relationships —
  // sing any voice, name the interval between two voices, find the root. Then every
  // voice is revealed with its name AND its PP-MIDI tag, so tags get learned in context.
  // Uses the key of the week's own triads most of the time.
  const TW_Q = { maj: [0, 4, 7], min: [0, 3, 7], dim: [0, 3, 6], aug: [0, 4, 8] };
  const IV_SHORT = ["P1", "m2", "M2", "m3", "M3", "P4", "TT", "P5", "m6", "M6", "m7", "M7", "P8"];
  async function trTriWeb(info) {
    const p = P("triweb"), sing = singOn(), kw = KW();
    const dia = kw ? [0, 2, 4, 5, 7, 9, 11].map((d, i) => ({ pc: (kw.pc + d) % 12, q: ["maj", "min", "min", "maj", "maj", "min", "dim"][i] })).filter((x) => p.quals.includes(x.q)) : [];
    const pk = dia.length && Math.random() < 0.8 ? pick(dia) : { pc: rand(12), q: pick(p.quals) }, rootPc = pk.pc, qual = pk.q;
    let chord = TW_Q[qual].map((x) => midiOf(rootPc, pick(p.octaves)) + x);
    const inversion = p.inv ? rand(3) : 0;
    for (let i = 0; i < inversion; i++) chord.push(chord.shift() + 12);
    while (chord[0] > 64) chord = chord.map((m) => m - 12);
    const POS = ["bottom", "middle", "top"], kind = pick(qual === "aug" ? ["sing", "interval"] : ["sing", "interval", "root"]);
    const pair = kind === "interval" ? pick([[0, 1], [1, 2], [0, 2]]) : null, voice = kind === "sing" ? rand(3) : null;
    const rootIdx = chord.findIndex((m) => pcOf(m) === rootPc), ivAns = pair ? chord[pair[1]] - chord[pair[0]] : null;
    const IVS = [3, 4, 5, 6, 7, 8, 9];
    const q = kind === "sing" ? `Sing the <b>${POS[voice]}</b> voice.` : kind === "interval" ? `Interval from the <b>${POS[pair[0]]}</b> to the <b>${POS[pair[1]]}</b> voice?` : "Which voice is the <b>root</b>?";
    stage(head("triweb", info) + `
      <div class="cal-stage">
        <div class="cal-say">${q}</div>
        <div class="cal-phase" id="cal-phase">🌀 clearing…</div>
        <div class="vc-slots">${POS.map((x, i) => `<span class="vc-slot" data-i="${i}">${x}</span>`).join("")}</div>
        <div class="cal-choices" id="tw-ch" hidden>${kind === "sing" ? `<button class="cal-choice" data-v="go">${sing ? "🎤 Sing it" : "✓ I hear it"}</button>`
          : kind === "interval" ? IVS.map((x) => `<button class="cal-choice" data-v="${x}">${IV_SHORT[x]}</button>`).join("") : POS.map((x, i) => `<button class="cal-choice" data-v="${i}">${x}</button>`).join("")}</div>
        <div class="cal-meter" id="tw-meter" hidden><div class="cal-meter-bar" id="cal-meter"></div></div>
        <div class="cal-choices" id="tw-rate" hidden><button class="cal-choice" data-v="nailed">🎯 Nailed it</button><button class="cal-choice" data-v="off">😬 Off</button></div>
        <button class="cal-cta ghost-cta" id="tw-replay" hidden>▶ chord again</button>
        <div class="cal-fb" id="cal-fb"></div>
      </div>` + foot());
    await sleep(BREATH); await cleanser(); if (abort) return null;
    setPhase("🎧 the triad"); await playChord(chord, 2.2); await sleep(600); if (abort) return null;
    let replays = 0; const rb = $("#tw-replay"); if (rb) { rb.hidden = false; rb.onclick = () => { replays++; playChord(chord, 2.2); }; }
    setPhase("↓");
    const { v, rt } = await ask("#tw-ch"); if (abort || v == null) return null;
    if (rb) rb.hidden = true;
    let correct = null, resp = v, sung = null;
    if (kind === "sing") {
      const ch = $("#tw-ch"); if (ch) ch.hidden = true;
      if (sing) {
        const mt = $("#tw-meter"); if (mt) mt.hidden = false;
        sung = await captureSung(2300, (lvl) => { const b2 = $("#cal-meter"); if (b2) b2.style.width = `${Math.round(lvl * 100)}%`; });
        if (abort) return null; if (mt) mt.hidden = true;
        if (sung.ok) { sung.cents = Math.round(((((sung.midi - pcOf(chord[voice])) % 12) + 18) % 12 - 6) * 100); correct = Math.abs(sung.cents) <= 50; }
        resp = "sung";
      } else {
        if (run) run.answered = true;
        await playMidi(chord[voice], 1.0); await sleep(1000);
        const r = await ask("#tw-rate"); if (abort || r.v == null) return null;
        correct = r.v === "nailed"; resp = r.v;
      }
    } else correct = kind === "interval" ? +v === ivAns : +v === rootIdx;
    record("triweb", correct);
    logTrial("triweb", { ti: info.i, stim: { rootPc, qual, inversion, chord, kind, pair, voice, ivAns, rootIdx }, resp, correct, rt, replays, sing: sung });
    if (kind === "interval") markChoices("#tw-ch", ivAns, +v); else if (kind === "root") markChoices("#tw-ch", rootIdx, +v); else if (run) run.answered = true;
    const ivs = `${IV_SHORT[chord[1] - chord[0]]} + ${IV_SHORT[chord[2] - chord[1]]} = ${IV_SHORT[chord[2] - chord[0]]}`;
    fb(correct !== false, `${correct === true ? "✅" : correct === false ? "❌" : "🎤 didn't catch a pitch"} ${PC[rootPc]} ${qual} · ${["root position", "1st inversion", "2nd inversion"][inversion]} · ${ivs}. Each voice with its tag:`);
    const slots = root.querySelectorAll(".vc-slot");
    for (let i = 0; i < 3 && !abort; i++) { slots[i].textContent = `${PC[pcOf(chord[i])]}${i === rootIdx ? " (root)" : ""}`; slots[i].classList.add("on"); playMidi(chord[i], 1.2); await cueSample(pcOf(chord[i])); slots[i].classList.remove("on"); }
    if (abort) return null;
    await playChord(chord, 1.6); await sleep(1700);
    lastLabeled = chord[2];
    return abort ? null : { correct };
  }

  // 🎧 Choir (WIP, Nov 14): SATB in stereo — bass + tenor in the left ear, alto + soprano
  // in the right. You get one voice; sing it, then follow it as the chords move (smooth
  // voice leading, in the key of the week). Headphones on.
  const CH_PROGS = [
    [[48, 55, 64, 72], [53, 57, 65, 72], [55, 59, 62, 71], [48, 55, 64, 72]],              // I IV V I (in C; B T A S)
    [[48, 55, 64, 72], [45, 57, 64, 72], [50, 57, 65, 69], [55, 59, 65, 71]],              // I vi ii V7
  ];
  const VN = { S: "soprano", A: "alto", T: "tenor", B: "bass" }, VI = { B: 0, T: 1, A: 2, S: 3 };
  let choirSyn = null;
  function choirPlay(ch, dur) {
    if (!choirSyn) {
      const mk = (pan) => { const pn = new Tone.Panner(pan).toDestination(), s = new Tone.PolySynth(Tone.Synth, { oscillator: { type: "triangle" }, envelope: { attack: 0.15, decay: 0.2, sustain: 0.7, release: 0.8 } }).connect(pn); s.volume.value = -12; return s; };
      choirSyn = { L: mk(-0.9), R: mk(0.9) };
    }
    const f = (m) => Tone.Frequency(m, "midi").toFrequency(), now = Tone.now();
    ch.forEach((m) => heard(m));
    try { choirSyn.L.triggerAttackRelease([f(ch[0]), f(ch[1])], dur, now); choirSyn.R.triggerAttackRelease([f(ch[2]), f(ch[3])], dur, now); } catch (_) {}
  }
  async function trChoir(info) {
    const p = P("choir"), sing = singOn(), kw = KW(), tonicPc = kw ? kw.pc : rand(12), shift = ((tonicPc + 6) % 12) - 6;
    const prog = pick(CH_PROGS).slice(0, p.steps).map((ch) => ch.map((m) => m + shift));
    const vName = pick(p.voices), vi = VI[vName], line = prog.map((c) => c[vi]);
    stage(head("choir", info) + `
      <div class="cal-stage">
        <div class="cal-say">🎧 Headphones. Sing the <b>${VN[vName]}</b> (${vi < 2 ? "left" : "right"} ear) — and follow it as the chords move.</div>
        <div class="cal-phase" id="cal-phase">🌀 clearing…</div>
        <div class="vc-slots">${prog.map((_, i) => `<span class="vc-slot" data-i="${i}">chord ${i + 1}</span>`).join("")}</div>
        <div class="cal-choices" id="co-go" hidden><button class="cal-choice" data-v="go">${sing ? "🎤 Sing it" : "✓ I hear it — next"}</button></div>
        <div class="cal-meter" id="co-meter" hidden><div class="cal-meter-bar" id="cal-meter"></div></div>
        <div class="cal-choices" id="co-rate" hidden><button class="cal-choice" data-v="nailed">🎯 Followed it</button><button class="cal-choice" data-v="off">😬 Lost it</button></div>
        <div class="cal-fb" id="cal-fb"></div>
      </div>` + foot());
    await sleep(BREATH); await cleanser(); if (abort) return null;
    const slots = root.querySelectorAll(".vc-slot"), sungs = [], t0 = performance.now();
    for (let k = 0; k < prog.length && !abort; k++) {
      slots.forEach((el, i) => el.classList.toggle("on", i === k));
      setPhase(`🎧 chord ${k + 1}`); choirPlay(prog[k], 2.8); await sleep(2400); if (abort) return null;
      setPhase(sing ? `🎤 sing the ${VN[vName]}` : `🧠 hear the ${VN[vName]} inside, then tap`);
      const go = await ask("#co-go"); if (abort || go.v == null) return null;
      if (sing) {
        const g = $("#co-go"); if (g) g.hidden = true; const mt = $("#co-meter"); if (mt) mt.hidden = false;
        const s2 = await captureSung(2000, (lvl) => { const b2 = $("#cal-meter"); if (b2) b2.style.width = `${Math.round(lvl * 100)}%`; });
        if (abort) return null; if (mt) mt.hidden = true;
        if (s2.ok) { s2.cents = Math.round(((((s2.midi - pcOf(line[k])) % 12) + 18) % 12 - 6) * 100); s2.good = Math.abs(s2.cents) <= 50; }
        sungs.push(s2); slots[k].classList.add(s2.ok && s2.good ? "ok" : "bad");
      }
    }
    if (abort) return null;
    slots.forEach((el, i) => { el.classList.remove("on"); el.textContent = PC[pcOf(line[i])]; });
    if (run) run.answered = true;
    setPhase(`🎼 the ${VN[vName]} alone`);
    for (let k = 0; k < line.length && !abort; k++) { slots[k].classList.add("on"); await playMidi(line[k], 0.9); await sleep(700); slots[k].classList.remove("on"); }
    if (abort) return null;
    let correct, resp;
    if (sing) { correct = sungs.length === line.length && sungs.every((x) => x.ok && x.good); resp = "sung"; }
    else { const r = await ask("#co-rate"); if (abort || r.v == null) return null; correct = r.v === "nailed"; resp = r.v; }
    record("choir", correct);
    logTrial("choir", { ti: info.i, stim: { tonicPc, voice: vName, prog, line, steps: prog.length }, resp, correct, rt: Math.round(performance.now() - t0), sing: sungs.length ? sungs : null });
    fb(correct, `${correct ? "✅" : "❌"} The ${VN[vName]}: ${line.map((m) => PC[pcOf(m)]).join(" → ")}`);
    await sleep(1600);
    lastLabeled = line[line.length - 1];
    return abort ? null : { correct };
  }

  // ⚪ Whole-tone families (Nov 13): the two whole-tone scales learned as two entities.
  // "C family" = C D E F# Ab Bb (even pitch classes), "D♭ family" = C# D# F G A B.
  // Which-family questions (with the home notes as anchors at L1; 3-note phrases from
  // L3), and — with 🎤 on — sing-back: hear the home note and a phrase, sing its last note.
  const WT_NAME = ["C family", "D♭ family"], WT_NOTES = ["C D E F♯ A♭ B♭", "D♭ E♭ F G A B"];
  async function trWT(info) {
    const p = P("wt"), sing = singOn(), dr = drawPc(), pc = dr.item, fam = pc % 2, oct = pick(p.octaves), m = midiOf(pc, oct);
    const kind = sing && Math.random() < 0.3 ? "sing" : p.phrase && Math.random() < 0.6 ? "phrase" : "note";
    const famPcs = [0, 2, 4, 6, 8, 10].map((x) => x + fam), others = shuffle(famPcs.filter((x) => x !== pc)).slice(0, 2);
    const phrase = kind === "note" ? [m] : [...others.map((x) => midiOf(x, oct)), m];
    const anchor = p.anchor || kind === "sing";
    stage(head("wt", info) + `
      <div class="cal-stage">
        <div class="cal-say">${kind === "sing" ? `Sing it back — the <b>${WT_NAME[fam]}</b>` : kind === "phrase" ? "Which whole-tone family is this phrase in?" : "Which whole-tone family is this note in?"}</div>
        <div class="cal-hint">${WT_NAME[0]}: ${WT_NOTES[0]} · ${WT_NAME[1]}: ${WT_NOTES[1]}</div>
        <div class="cal-phase" id="cal-phase">🌀 clearing…</div>
        <div class="cal-choices" id="cal-ch" hidden>${kind === "sing" ? `<button class="cal-choice" data-v="go">🎤 Sing the last note</button>` : WT_NAME.map((n, i) => `<button class="cal-choice" data-v="${i}">${n}</button>`).join("")}</div>
        <div class="cal-meter" id="wt-meter" hidden><div class="cal-meter-bar" id="cal-meter"></div></div>
        ${kind === "sing" ? "" : replayBtn}
        <div class="cal-fb" id="cal-fb"></div>
      </div>` + foot());
    await sleep(BREATH); await cleanser(); if (abort) return null;
    if (anchor) {                                                   // the home notes, with their names
      setPhase(kind === "sing" ? `⚓ home: ${fam ? "D♭" : "C"}` : "⚓ home notes: C (C family) · D♭ (D♭ family)");
      if (kind === "sing") { run.answered = true; await playMidi(midiOf(fam, oct), 0.9); await sleep(900); run.answered = false; }
      else { run.answered = true; await playMidi(midiOf(0, oct), 0.8); await sleep(850); await playMidi(midiOf(1, oct), 0.8); await sleep(1100); run.answered = false; }
      if (abort) return null;
    }
    const hear = async () => { for (let i = 0; i < phrase.length && !abort; i++) { await playMidi(phrase[i], p.dur); if (i < phrase.length - 1) await sleep(p.dur * 600); } };
    setPhase("🎧 listen");
    if (kind === "note") await hear(); else { await hear(); }
    if (abort) return null;
    let rp = { n: 0 };
    if (kind !== "sing") rp = armReplay(hear);
    setPhase(kind === "sing" ? "🎤 your turn" : "↓ which family?");
    const { v, rt } = await ask("#cal-ch"); if (abort || v == null) return null;
    let correct, resp = v, sung = null;
    if (kind === "sing") {
      const ch = $("#cal-ch"); if (ch) ch.hidden = true; const mt = $("#wt-meter"); if (mt) mt.hidden = false;
      sung = await captureSung(2300, (lvl) => { const b2 = $("#cal-meter"); if (b2) b2.style.width = `${Math.round(lvl * 100)}%`; });
      if (abort) return null;
      if (mt) mt.hidden = true;
      if (sung.ok) { sung.cents = Math.round(((((sung.midi - pc) % 12) + 18) % 12 - 6) * 100); sung.oct = Math.floor(Math.round(sung.midi) / 12) - 1; }
      correct = sung.ok ? Math.abs(sung.cents) <= 50 : null; resp = "sung";
    } else correct = +v === fam;
    record("wt", correct);
    logTrial("wt", { ti: info.i, stim: { pc, fam, kind, anchor, phrase: phrase.map(pcOf), oct, draw: dr.draw, warm: dr.warm, warmAgoMs: dr.warmAgoMs }, resp, correct, rt, replays: rp.n, sing: sung });
    if (kind !== "sing") markChoices("#cal-ch", fam, +v); else if (run) run.answered = true;
    fb(correct !== false, kind === "sing" ? (sung && sung.ok ? `${correct ? "✅" : "❌"} you sang ${Math.abs(sung.cents) <= 15 ? "dead on" : `${sung.cents > 0 ? "+" : ""}${sung.cents}¢`} from ${PC[pc]} — ${WT_NAME[fam]}` : "🎤 didn't catch a pitch — here it is:") : `${correct ? "✅" : "❌"} ${PC[pc]} is in the <b>${WT_NAME[fam]}</b> — here's the family:`);
    await sleep(400);
    // The whole family up and back to the asked note — named on screen (no tag: keeps it quick).
    exposed(pc);
    for (const x of famPcs) { if (abort) return null; await playMidi(midiOf(x, 4), 0.35); await sleep(240); }
    await sleep(250); await playMidi(m, 0.9); await sleep(900);
    lastLabeled = m;
    return abort ? null : { correct };
  }

  // ↕️ Sing intervals (Nov 13): hear a named note (with its tag), sing the asked interval
  // up or down. Starts with half and whole steps; grows to every interval to the octave.
  const IV_NAME = { 1: "half step", 2: "whole step", 3: "minor 3rd", 4: "major 3rd", 5: "perfect 4th", 6: "tritone", 7: "perfect 5th", 8: "minor 6th", 9: "major 6th", 10: "minor 7th", 11: "major 7th", 12: "octave" };
  async function trIsng(info) {
    const p = P("isng"), sing = singOn(), dr = drawPc(), pc = dr.item, oct = pick(p.octaves), m = midiOf(pc, oct);
    const size = pick(p.intervals), semis = (Math.random() < 0.5 ? -1 : 1) * size, tgt = m + semis, tpc = pcOf(tgt);
    stage(head("isng", info) + `
      <div class="cal-stage">
        <div class="cal-say">Sing a <b>${IV_NAME[size]} ${semis > 0 ? "up" : "down"}</b> from</div>
        <div class="cal-big">${PC[pc]}</div>
        <div class="cal-phase" id="cal-phase">🌀 clearing…</div>
        <div class="cal-choices" id="cal-ch" hidden><button class="cal-choice" data-v="go">${sing ? "🎤 Sing it" : "✓ I've got it"}</button></div>
        <div class="cal-meter" id="iv-meter" hidden><div class="cal-meter-bar" id="cal-meter"></div></div>
        <div class="cal-choices" id="iv-rate" hidden><button class="cal-choice" data-v="nailed">🎯 Nailed it</button><button class="cal-choice" data-v="off">😬 Off</button></div>
        <div class="cal-fb" id="cal-fb"></div>
      </div>` + foot());
    await sleep(BREATH); await cleanser(); if (abort) return null;
    run.answered = true;                                            // the note comes with its name + tag (the anchor)
    setPhase(`⚓ ${PC[pc]}`);
    playMidi(m, 1.6); await cueSample(pc); if (abort) return null;    // note + tag together, once (Lucas, Nov 13)
    run.answered = false;
    setPhase(sing ? "🎤 when you're ready" : "🧠 hear it inside, then tap");
    const go = await ask("#cal-ch"); if (abort || go.v == null) return null;
    const ch = $("#cal-ch"); if (ch) ch.hidden = true;
    let sung = null, correct = null, resp = "sung";
    if (sing) {
      const mt = $("#iv-meter"); if (mt) mt.hidden = false;
      sung = await captureSung(2300, (lvl) => { const b2 = $("#cal-meter"); if (b2) b2.style.width = `${Math.round(lvl * 100)}%`; });
      if (abort) return null;
      if (mt) mt.hidden = true;
      if (sung.ok) { sung.cents = Math.round(((((sung.midi - tpc) % 12) + 18) % 12 - 6) * 100); sung.oct = Math.floor(Math.round(sung.midi) / 12) - 1; correct = Math.abs(sung.cents) <= 50; }
    }
    if (run) run.answered = true;
    if (sing && sung && sung.ok) fb(correct, `${correct ? "✅" : "❌"} target ${PC[tpc]} — you sang ${Math.abs(sung.cents) <= 15 ? "dead on" : `${Math.abs(sung.cents)}¢ ${sung.cents > 0 ? "sharp" : "flat"}${Math.abs(sung.cents) > 50 ? ` (closer to ${PC[pcOf(sung.midi)]})` : ""}`}. Here it is:`);
    else fb(true, `Target: <b>${PC[tpc]}</b> — here it is:`);
    await sleep(300);
    await playMidi(m, 0.7); await sleep(650); await playMidi(tgt, 1.0); await sleep(900); if (abort) return null;
    if (!sing || !sung || !sung.ok) {                               // no mic reading → rate yourself
      const r = await ask("#iv-rate"); if (abort) return null;
      resp = r.v; correct = r.v === "nailed" ? true : r.v === "off" ? false : null;
      const rr = $("#iv-rate"); if (rr) rr.hidden = true;
    }
    record("isng", correct);
    logTrial("isng", { ti: info.i, stim: { pc, from: m, semis, size, name: IV_NAME[size], target: tpc, oct, draw: dr.draw, warm: dr.warm, warmAgoMs: dr.warmAgoMs }, resp, correct, rt: go.rt, sing: sung });
    await cueSample(tpc);
    return abort ? null : { correct };
  }

  const TRIAL = { cue: trCue, name: trName, imagine: trImagine, anchor: trAnchor, hold: trHold, twins: trTwins, triad: trTriad, tune: trTune, tri: trTri, pair: trPair, gut: trGut, tuner: trTuner, taghome: trTagHome, nhold: trNHold, key: trKey, knob: trKnob, flash: trFlash, voices: trVoices, findc: trFindC, choir: trChoir, triweb: trTriWeb, wt: trWT, isng: trIsng };

  async function countdown(el, secs) {
    for (let s = secs; s > 0; s--) { if (abort) return; if (el) el.textContent = s; await sleep(1000); }
    if (el && !abort) el.textContent = "♪";
  }

  // ===========================================================================
  // DAILY CALIBRATION (protocol v2)
  // ===========================================================================
  async function calAttune() {
    clearTimers(); beginTrial(true);
    const t0 = performance.now(); let skipped = false;
    stage(head("attune") + `
      <div class="cal-stage">
        <div class="cal-hint">${anchorMode() === "fixed" ? "your home note" : `today's note${anchorWhy()}`}</div>
        <div class="cal-big pulse" id="cal-anchor">${PC[run.anchor]}</div>
        <div class="cal-say">Breathe. Let it settle in — hum it quietly.</div>
        <div class="cal-hint">Note · its song tag · note. It's your anchor for today.</div>
        <button class="cal-cta ghost-cta" id="cal-skip">I've got it →</button>
      </div>`);
    $("#cal-skip").onclick = () => { skipped = true; done(); };
    const myGen = gen; let reps = 0;
    const beat = async () => {
      if (abort || myGen !== gen) return;
      const el = $("#cal-anchor"); if (el) { el.classList.remove("pulse"); void el.offsetWidth; el.classList.add("pulse"); }
      await noteCue(run.anchor);
      if (abort || myGen !== gen) return;
      reps++;
      if (reps >= 3) later(() => done(), 2500); else later(beat, 2600);
    };
    beat();
    await wait();
    logTrial("attune", { stim: { pc: run.anchor, reps }, durMs: Math.round(performance.now() - t0), skipped });
  }
  // Learn phase before Song anchors: the weakest notes, note · tag · note.
  async function calCueLearn() {
    for (const pc of run.plan.cueLearn) {
      if (abort) return;
      clearTimers();
      beginTrial(true);
      stage(head("cue") + `<div class="cal-stage"><div class="cal-hint">learn</div><div class="cal-big ok-glow">${PC[pc]}</div><div class="cal-say">note · its tag · note</div></div>`);
      await noteCue(pc); await sleep(500);
      logTrial("cue", { stim: { pc, kind: "learn" } });
    }
  }
  async function calBlock(skill) {
    if (skill === "cue") await calCueLearn();
    run.curSkill = skill;
    const n = run.plan.counts[skill];
    for (let i = 0; i < n && !abort; i++) {
      clearTimers(); beginTrial();
      const r = await TRIAL[skill]({ i, n });
      if (abort || r === null) return;
      run.slot = (run.slot || 0) + 1;
      if (run.popSlots && run.popSlots.has(run.slot)) { clearTimers(); beginTrial(); const pr = await trAnchor({ popup: true }); if (abort || pr === null) return; }
    }
  }
  // Anchor checks no longer come as a block (you'd still hear the last one):
  // they pop up at random points between other questions, never back to back.
  function makePopSlots(plan) {
    const S = D.CAL_STATIONS.filter((k) => k !== "anchor").reduce((a, k) => a + (plan.counts[k] || 0), 0);
    const K = plan.counts.anchor || 5, picks = new Set();
    for (const c of shuffle([...Array(Math.max(0, S - 2)).keys()].map((x) => x + 2))) {
      if (picks.size >= K) break;
      if (![...picks].some((q) => Math.abs(q - c) < 2)) picks.add(c);
    }
    return picks;
  }
  async function calLockin() {
    const pcs = D.weightedPick(run.plan.pcWeights.map((w) => w * w), run.plan.counts.lockin);
    for (const pc of pcs) {
      if (abort) return;
      clearTimers();
      beginTrial(true);
      stage(head("lockin") + `<div class="cal-stage"><div class="cal-big ok-glow">${PC[pc]}</div><div class="cal-say">feel where it sits — and its tag</div></div>`);
      await noteCue(pc); await sleep(400);
      logTrial("lockin", { stim: { pc, weight: Math.round(run.plan.pcWeights[pc] * 100) / 100 } });
    }
  }
  const CAL = [
    { title: "Attune", fn: calAttune },
    { title: "Imagine & sing", fn: () => calBlock("imagine") },     // v9: first, ×6 — gets the inner ear going
    { title: "Tune the knob", fn: () => calBlock("knob") },         // v10: inner pitch without the voice (Inner tuner's old slot)
    { title: "Song anchors", fn: () => calBlock("cue") },
    { title: "Tag at home?", fn: () => calBlock("taghome") },
    { title: "Blindfold naming", fn: () => calBlock("name") },
    { title: "Flash naming", fn: () => calBlock("flash") },         // v10: the fast route, under a time limit
    { title: "Neighbors", fn: () => calBlock("pair") },
    { title: "What key?", fn: () => calBlock("key") },
    { title: "Lock it in", fn: calLockin },
  ];

  function checkin() {
    return new Promise((res) => {
      const ans = { energy: null, music: null, output: null };
      const row = (q, label, opts) => `<div class="cal-ci-row"><div class="cal-ci-l">${label}</div><div class="cal-ci-opts">${opts.map(([v, t]) => `<button class="cal-ci" data-q="${q}" data-val="${v}">${t}</button>`).join("")}</div></div>`;
      root.innerHTML = `<div class="cal-stage cal-checkin">
          <div class="cal-top"><button class="cal-x" id="ci-back">✕</button><div class="cal-prog"><div class="cal-prog-bar" style="width:0%"></div></div><div class="cal-step">0/${CAL.length}</div></div>
          <div class="cal-kicker">Quick check-in</div>
          <div class="cal-say">Two taps — it's how we find when your AP is sharpest.</div>
          ${row("energy", "Energy", [["low", "😴 low"], ["ok", "😐 ok"], ["high", "⚡ high"]])}
          ${row("music", "Music heard today", [["none", "none"], ["some", "some"], ["lots", "lots"]])}
          ${row("output", "Listening on", [["headphones", "🎧 headphones"], ["speaker", "🔊 speaker"]])}
          <button class="cal-cta big" id="cal-go">Start →</button>
        </div>`;
      root.querySelectorAll("[data-q]").forEach((b) => (b.onclick = () => {
        ans[b.dataset.q] = b.dataset.val;
        root.querySelectorAll(`[data-q="${b.dataset.q}"]`).forEach((x) => x.classList.toggle("sel", x === b));
      }));
      $("#ci-back").onclick = () => res(null);
      $("#cal-go").onclick = () => res(ans);
    });
  }

  async function startCalibration() {
    const ci = await checkin();
    if (!ci) return enter();
    const p = prepAudio(true);                                 // first sync part runs inside the tap
    root.innerHTML = `<div class="cal-stage cal-trans"><div class="cal-big">🎧</div><div class="cal-say">tuning up…</div></div>`;
    await p;
    const all = await D.allData();
    const today = D.localDate(Date.now());
    const plan = D.makePlan(all);
    dayAnchor = todayAnchor(all);
    const session = {
      id: newId("s"), kind: "calibration", schema: D.SCHEMA_VERSION, protocol: D.PROTOCOL,
      startedAt: Date.now(), localDate: today,
      sessionOfDay: all.sessions.filter((s) => D.kindOf(s) === "calibration" && (s.localDate || D.localDate(s.startedAt)) === today).length + 1,
      dayIndex: all.sessions.length ? Math.floor((Date.now() - all.sessions[0].startedAt) / 86400000) : 0,
      checkin: ci, plan, completed: false, sing: singOn(), summary: {}, device: D.deviceInfo(), anchorPc: dayAnchor, anchorMode: anchorMode(),
      env: { ua: navigator.userAgent, tz: (Intl.DateTimeFormat().resolvedOptions() || {}).timeZone || null, standalone: window.matchMedia("(display-mode: standalone)").matches },
    };
    await D.putSession(session);
    D.requestPersist();
    abort = false; lastLabeled = null;
    run = { mode: "calibration", anchor: dayAnchor, popSlots: makePopSlots(plan), slot: 0, session, plan, step: 0, stepTitle: "", sched: {}, tally: {}, seq: 0, intent: null };
    for (let s = 0; s < CAL.length && !abort; s++) {
      run.step = s + 1; run.stepTitle = CAL[s].title;
      await CAL[s].fn();
      if (abort) break;
      if (s < CAL.length - 1) await transition(s + 1);
    }
    if (abort) { const intent = run.intent; await endCalibration(false); if (intent === "hub") enter(); return; }
    await finishCalibration();
  }
  async function transition(step) {
    clearTimers();
    root.innerHTML = `<div class="cal-stage cal-trans">
        <div class="cal-prog" style="max-width:220px"><div class="cal-prog-bar" style="width:${Math.round((step / CAL.length) * 100)}%"></div></div>
        <div class="cal-big">✓</div>
        <div class="cal-say">nice — next: <b>${CAL[step].title}</b></div>
      </div>`;
    await sleep(1100);
  }
  // Per-note totals for the whole session + a compact full log:
  // soundLog rows = [msFromStart, midi, src (n/c/t/d), labeled 0|1, cents].
  function soundSummary(s) {
    const ev = (run && run.sounds) || [], z = () => Array(12).fill(0), SRC = { note: "n", cleanser: "c", tag: "t", distractor: "d" };
    const sc = { heard: z(), labeled: z(), bySrc: { n: z(), c: z(), t: z(), d: z() } };
    ev.forEach((e) => { sc.heard[e.pc]++; if (e.labeled) sc.labeled[e.pc]++; sc.bySrc[SRC[e.src]][e.pc]++; });
    return { soundCounts: sc, soundLog: ev.map((e) => [e.t - s.startedAt, e.m, SRC[e.src], e.labeled ? 1 : 0, e.c]) };
  }
  async function endCalibration(completed) {
    if (!run || run.mode !== "calibration" || run.ended) return null;
    run.ended = true;
    const s = run.session;
    Object.assign(s, { completed, endedAt: Date.now(), summary: { ...run.tally }, ...soundSummary(s) });
    s.durSec = Math.round((s.endedAt - s.startedAt) / 1000);
    await D.putSession(s).catch(() => {});
    D.syncAll().then(noteSync).catch(() => {});
    return s;
  }

  // ---- streak (calibration days) -------------------------------------------------
  const dkey = (d) => D.localDate(d.getTime());
  function loadLog() { try { return JSON.parse(localStorage.getItem("pt.cal.log")) || {}; } catch (_) { return {}; } }
  function markToday(acc, n) { const l = loadLog(), k = dkey(new Date()); l[k] = { acc, n, runs: ((l[k] && l[k].runs) || 0) + 1 }; try { localStorage.setItem("pt.cal.log", JSON.stringify(l)); } catch (_) {} }
  // Calibration days from synced sessions (any device) + this device's legacy log.
  function streakFrom(sessions = []) {
    const days = new Set(Object.keys(loadLog()));
    sessions.forEach((x) => { if (D.kindOf(x) === "calibration" && x.completed) days.add(x.localDate || D.localDate(x.startedAt)); });
    const c = new Date();
    if (!days.has(dkey(c))) { c.setDate(c.getDate() - 1); if (!days.has(dkey(c))) return 0; }
    let n = 0; while (days.has(dkey(c))) { n++; c.setDate(c.getDate() - 1); } return n;
  }

  async function finishCalibration() {
    clearTimers();
    const before = run.plan.levels;
    let n = 0, k = 0; Object.values(run.tally).forEach((r) => { n += r.n; k += r.k; });
    const acc = n ? Math.round((k / n) * 100) : null;
    markToday(acc, n);
    const s = await endCalibration(true);
    stopMic();
    run = null;
    const data = await D.allData();
    const after = D.stationLevels(data.sessions);
    const coach = D.suggestDrills(data);
    const moves = Object.keys(after).filter((st) => after[st] !== before[st])
      .map((st) => `<div class="cal-move ${after[st] > before[st] ? "up" : "down"}">${after[st] > before[st] ? "⬆" : "⬇"} ${TITLE[st]} → level ${after[st]}</div>`).join("");
    const nextUp = coach.ranked[0], rnext = nextStep(routineStatus(data.sessions));
    root.innerHTML = `<div class="cal-stage cal-finish">
        <div class="cal-big">🎯</div>
        <div class="cal-title2">Calibrated.</div>
        <div class="cal-say">You're in absolute-pitch mode. Carry the anchor with you today.</div>
        <div class="cal-stats">
          <div class="cal-stat"><div class="cal-stat-n">🔥 ${streakFrom(data.sessions)}</div><div class="cal-stat-l">day streak</div></div>
          ${acc != null ? `<div class="cal-stat"><div class="cal-stat-n">${acc}%</div><div class="cal-stat-l">on target</div></div>` : ""}
          ${s && s.sessionOfDay > 1 ? `<div class="cal-stat"><div class="cal-stat-n">#${s.sessionOfDay}</div><div class="cal-stat-l">run today</div></div>` : ""}
        </div>
        ${moves ? `<div class="cal-moves"><div class="cal-hint">Program adjusted:</div>${moves}</div>` : ""}
        ${rnext ? `<button class="cal-cta" id="fin-routine">▶ Next in your routine: ${rnext.icon} ${rnext.title}</button>` : ""}
        <div class="cal-coach-mini">Coach: <b>${META[nextUp.skill].icon} ${nextUp.title}</b> — ${nextUp.reason}</div>
        <button class="cal-cta${rnext ? " ghost-cta" : ""}" id="fin-drill">🏋️ Keep training: ${nextUp.title}</button>
        <button class="cal-cta ghost-cta" id="fin-hub">Training hub</button>
        <button class="cal-cta ghost-cta" id="fin-model">📊 Your ear model</button>
      </div>`;
    $("#fin-drill").onclick = () => startDrill(nextUp.skill);
    const fr = $("#fin-routine"); if (fr) fr.onclick = () => rnext.start();
    $("#fin-hub").onclick = () => enter();
    $("#fin-model").onclick = () => renderInsights();
  }

  // ===========================================================================
  // DAILY AP TEST — 10 notes, NO feedback until the end
  // ===========================================================================
  // Nothing is revealed or named during the test, so there's no reference to
  // compute from; a cleanser before every note wipes the previous test note;
  // octaves 3–5 remove the "sounds low → C-ish" height cue; 10 different notes.
  // Logged as its own session kind, with whether you'd trained earlier today.
  const AP_N = 5;                                                  // Oct 20: 5 notes, and no score shown anywhere

  async function trApTest(info) {
    const pc = info.pcs[info.i], oct = info.octs[info.i], m = midiOf(pc, oct);
    stage(head("aptest", info) + `
      <div class="cal-stage">
        <div class="cal-say">Name it. No answer shown — just your gut.</div>
        <div class="cal-phase" id="cal-phase">🌀 clearing…</div>
        ${grid(PC.map((_, j) => j))}
        ${replayBtn}
        <div class="cal-fb" id="cal-fb"></div>
      </div>`);
    await sleep(BREATH); await cleanser(); if (abort) return null;
    setPhase("🎧 name it ↓");
    await playMidi(m, 1.4); if (abort) return null;
    const rp = armReplay(() => playMidi(m, 1.4));
    let resp, correct, redo = 0;
    for (;;) {
      const { v, rt } = await ask("#cal-grid"); if (abort || v == null) return null;
      resp = +v; correct = resp === pc;
      record("aptest", correct);
      logTrial("aptest", { ti: info.i, stim: { pc, oct, midi: m, timbre: "piano", wash: true, feedback: false }, resp, correct, rt, replays: rp.n, errSemis: correct ? 0 : D.circ(pc, resp), ...(redo ? { redo } : {}) });
      // No right/wrong: just mark the tap and move on. Nothing gets named.
      root.querySelectorAll("#cal-grid [data-v]").forEach((b) => { b.onclick = null; b.classList.toggle("picked", b.dataset.v === v); });
      fb(true, "✓ logged");
      // Nothing's been revealed, so a misclick here can simply be answered again.
      const mb = showMisclick("↩ misclick — answer again", () => done("__mis"));
      if (!mb) { await sleep(500); break; }
      const tm = later(() => done("__go"), 1600);
      const w = await wait(); clearTimeout(tm); if (abort) return null;
      if (w !== "__mis") break;
      redo++; run.misclick = false; run.lastTrial = null; run.lastRecord = null;
      mb.remove(); fb(true, "answer again ↓");
      root.querySelectorAll("#cal-grid [data-v]").forEach((b) => b.classList.remove("picked"));
    }
    const r1 = $("#cal-r1"); if (r1) r1.hidden = true;
    return abort ? null : { correct, pc, oct, resp };
  }
  async function startApTest() {
    const p = prepAudio(false);
    root.innerHTML = `<div class="cal-stage cal-trans"><div class="cal-big">🧪</div><div class="cal-say">tuning up…</div></div>`;
    await p;
    const all = await D.allData(), today = D.localDate(Date.now());
    const todays = all.sessions.filter((x) => (x.localDate || D.localDate(x.startedAt)) === today);
    const prior = todays.filter((x) => (x.n || x.completed || D.kindOf(x) === "calibration") && D.kindOf(x) !== "aptest");
    const lastEnd = Math.max(0, ...todays.map((x) => x.endedAt || x.startedAt));
    const session = { id: newId("t"), kind: "aptest", schema: D.SCHEMA_VERSION, protocol: D.PROTOCOL, startedAt: Date.now(), localDate: today, nNotes: AP_N, scoreHidden: true,
      testOfDay: todays.filter((x) => D.kindOf(x) === "aptest").length + 1, priorToday: prior.length > 0, priorKinds: [...new Set(prior.map((x) => x.skill || D.kindOf(x)))],
      minutesSinceTraining: lastEnd ? Math.round((Date.now() - lastEnd) / 60000) : null, completed: false, device: D.deviceInfo() };
    await D.putSession(session);
    D.requestPersist();
    abort = false; lastLabeled = null; clearTimers();
    run = { mode: "aptest", session, plan: D.makePlan(all), tally: {}, sched: {}, seq: 0, intent: null };
    const pcs = shuffle(PC.map((_, j) => j)).slice(0, AP_N), octs = pcs.map(() => pick([3, 4, 5])), res = [];
    for (let i = 0; i < AP_N && !abort; i++) {
      clearTimers(); beginTrial();
      const r = await trApTest({ i, n: AP_N, pcs, octs });
      if (abort || r === null) break;
      res.push(r);
    }
    const intent = run.intent;
    const s = run.session, k = res.filter((r) => r.correct).length;
    Object.assign(s, { completed: res.length === AP_N, endedAt: Date.now(), n: res.length, graded: res.length, k, summary: { ...run.tally }, ...soundSummary(s) });
    s.durSec = Math.round((s.endedAt - s.startedAt) / 1000);
    run = null;
    await D.putSession(s).catch(() => {});
    D.syncAll().then(noteSync).catch(() => {});
    if (intent === "exit") return;
    if (!s.completed) return enter();
    return routineNext("aptest");                                   // no score — straight on to the routine
  }
  // ===========================================================================
  // DAILY ROUTINE + PRACTICE JOURNAL (Oct 20)
  // ===========================================================================
  // Lucas's every-day routine: cold AP test → daily calibration → Alan Broadbent
  // warmups (metronome + stopwatch, no alarm) → 30 min voicing workbook → free.
  // Each step leads into the next; any step can be paused or skipped. Warmups,
  // workbook and skips are journal sessions (kind "journal") — synced like
  // everything else, but kept apart from the ear-training stats.
  // The cold AP test and the calibration always come first; then Lucas's practice
  // modules in HIS order, each on/off (⚙︎ Edit on the hub; pt.routine.cfg).
  const FIXED = [
    { key: "aptest", icon: "🧪", title: "Cold AP test", sub: "5 notes · no score", start: () => startApTest() },
    { key: "calibration", icon: "🎯", title: "Daily calibration", sub: "~7 min", start: () => startCalibration() },
  ];
  const MODULES = {
    findc: { icon: "🔍", title: "Find the C", sub: "ear · 12 questions", ear: "findc", start: () => startEarModule("findc", "findc") },
    twelvekeys: { icon: "🔑", title: "12 keys challenge", sub: "Open Studio · round the cycle · 10 min", field: "challenge", start: () => start12Keys() },
    etude: { icon: "📖", title: "Open Studio etude", sub: "one etude until it's clean · 15 min", sessions: true, field: "etude", start: () => startEtude() },
    solo: { icon: "📼", title: "Solo, bar by bar", sub: "1–2 bars a day by ear · loop, slow down · 10 min", sessions: true, field: "solo", start: () => startSolo() },
    language: { icon: "🗣️", title: "Language", sub: "a classic line by ear, through the keys · ~7 min", sessions: true, field: "lick", start: () => startLanguage() },
    wholetone: { icon: "⚪", title: "Whole-tone families", sub: "listen + sing back · ~5 min", start: () => startWholeTone() },
    intervals: { icon: "↕️", title: "Sing intervals", sub: "ear · 12 questions", ear: "isng", start: () => startEarModule("intervals", "isng") },
    mind: { icon: "🧘", title: "Practice in your mind", sub: "imagine, sing, then hear it · 5 min", start: () => startMind() },
    drone: { icon: "🎻", title: "Drone", sub: "sing over the tonic, then play it · 5 min", start: () => startDrone() },
    warmup: { icon: "🎹", title: "Alan Broadbent warmups", sub: "metronome + stopwatch · ~5 min", start: () => startWarmup() },
    timekeep: { icon: "⏱", title: "Big beats", sub: "the click only on bar 1, doubling · 5 min", start: () => startTimekeep() },
    scales: { icon: "🎼", title: "Alan scales", sub: "3 of the 9 scales · 15 min", start: () => startScales() },
    chorale: { icon: "⛪", title: "Bach chorale", sub: "2 days each, in the key · 20 min", sessions: true, field: "chorale", start: () => startChorale() },
    earsong: { icon: "🎧", title: "Learn a pop song by ear", sub: "suggestions in the key · 20 min", sessions: true, field: "song", start: () => startEarSong() },
    jazztune: { icon: "🎷", title: "Learn a jazz tune", sub: "guide tones + Alan scales · 20 min", sessions: true, field: "tune", start: () => startJazzTune() },
    transcribe: { icon: "✍️", title: "Transcribe language", sub: "rhythm changes or blues · 30 min", field: "source", start: () => startTranscribe() },
    evans: { icon: "📗", title: "Bill Evans Omnibook", sub: "by ear first, then the book · 20 min", sessions: true, field: "tune", start: () => startEvans() },
    compose: { icon: "🖋️", title: "Write a tune", sub: "a blues or anything · 20 min", sessions: true, field: "piece", start: () => startCompose() },
    revisit: { icon: "🔁", title: "Revisit something old", sub: "old piece or transcription, new key · 30 min", field: "piece", start: () => startRevisit() },
    workbook: { icon: "📘", title: "Voicing workbook", sub: "30-minute timer", start: () => startWorkbook() },
    drums: { icon: "🥁", title: "Drums", sub: "metronome + big beats · 20 min", start: () => startDrums() },
    misc: { icon: "🧩", title: "Misc practice", sub: "your pick, your time · optional", optional: true, field: "task", start: () => startMisc() },
  };
  const DEFAULT_ORDER = ["findc", "language", "solo", "etude", "twelvekeys", "wholetone", "intervals", "mind", "drone", "warmup", "timekeep", "scales", "chorale", "earsong", "jazztune", "transcribe", "evans", "compose", "revisit", "workbook", "drums", "misc"];
  // Dec 21 check-in: these were never opened Nov 13 → Dec 20, so they start switched off (once; ⚙︎ Edit turns them back on).
  const PRUNE_1 = ["timekeep", "drums", "evans", "compose", "revisit", "workbook", "earsong", "transcribe"];
  function routineCfg() {
    let c = null; try { c = JSON.parse(localStorage.getItem("pt.routine.cfg")); } catch (_) {}
    try { if (!localStorage.getItem("pt.routine.prune1")) { localStorage.setItem("pt.routine.prune1", "1"); c = { order: (c && c.order) || [], off: [...new Set([...((c && c.off) || []), ...PRUNE_1])] }; localStorage.setItem("pt.routine.cfg", JSON.stringify(c)); } } catch (_) {}
    const order = (c && Array.isArray(c.order) ? c.order : []).filter((k) => MODULES[k]);
    DEFAULT_ORDER.forEach((k, i) => {                                                         // a new module joins where it sits by default
      if (order.includes(k)) return;
      const nx = DEFAULT_ORDER.slice(i + 1).find((x) => order.includes(x));
      order.splice(nx ? order.indexOf(nx) : order.length, 0, k);
    });
    return { order, off: new Set((c && c.off) || []) };
  }
  const saveRoutineCfg = (c) => { try { localStorage.setItem("pt.routine.cfg", JSON.stringify({ order: c.order, off: [...c.off] })); } catch (_) {} };
  // 🎲 Every 3rd day, one of the switched-off never-tried modules comes up right after the
  // calibration, a different one each time (he asked to try them once in a while, Dec 21).
  // ⚙︎ Edit switches it on for good; one ⏭ passes it.
  function tryToday(c, day = D.localDate(Date.now())) {
    if (window.__calNoTry) return null;                              // older tests pin the routine
    let pool = null; try { pool = JSON.parse(localStorage.getItem("pt.try.pool")); } catch (_) {}
    if (!Array.isArray(pool)) { pool = PRUNE_1.filter((k) => c.off.has(k)); try { localStorage.setItem("pt.try.pool", JSON.stringify(pool)); } catch (_) {} }
    pool = pool.filter((k) => c.off.has(k) && MODULES[k]);
    const n = Math.floor(Date.parse(day + "T12:00:00") / 86400000);
    return pool.length && n % 3 === 0 ? pool[Math.floor(n / 3) % pool.length] : null;
  }
  // Touched in ⚙︎ Edit = decided: it leaves the try-out rotation.
  function tryDecided(k) { try { const pool = JSON.parse(localStorage.getItem("pt.try.pool")); if (Array.isArray(pool)) localStorage.setItem("pt.try.pool", JSON.stringify(pool.filter((x) => x !== k))); } catch (_) {} }
  const routine = (day) => {
    const c = routineCfg(), t = tryToday(c, day), mods = c.order.filter((k) => !c.off.has(k)).map((k) => ({ key: k, ...MODULES[k] }));
    return [...FIXED, ...(t ? [{ key: t, ...MODULES[t], trying: true, sub: `🎲 trying it out · ${MODULES[t].sub}` }] : []), ...mods];
  };
  const stepOf = (key) => FIXED.find((r) => r.key === key) || (MODULES[key] ? { key, ...MODULES[key] } : null);
  // ⚙︎ Edit the routine: order (↑/↓) and on/off. The calibration block stays first.
  function renderRoutineEdit() {
    clearTimers(); run = null;
    const c = routineCfg();
    const draw = () => {
      root.innerHTML = `<div class="cal-ins">
          <div class="cal-top"><button class="cal-x" id="re-back">‹</button><div class="cal-ins-h">Your routine</div><div style="width:2rem"></div></div>
          <div class="cal-ins-sum">The cold AP test and the calibration always come first. Then these, in this order:</div>
          <div class="re-list">${c.order.map((k, i) => { const m = MODULES[k]; return `<div class="re-row${c.off.has(k) ? " off" : ""}"><label><input type="checkbox" data-on="${k}" ${c.off.has(k) ? "" : "checked"}> ${m.icon} ${m.title}<i>${m.sub}</i></label><button data-up="${i}" ${i ? "" : "disabled"}>↑</button><button data-dn="${i}" ${i < c.order.length - 1 ? "" : "disabled"}>↓</button></div>`; }).join("")}</div>
          <button class="cal-cta" id="re-done">Done</button>
        </div>`;
      root.querySelectorAll("[data-on]").forEach((b) => (b.onchange = () => { if (b.checked) c.off.delete(b.dataset.on); else c.off.add(b.dataset.on); saveRoutineCfg(c); tryDecided(b.dataset.on); draw(); }));
      root.querySelectorAll("[data-up]").forEach((b) => (b.onclick = () => { const i = +b.dataset.up; [c.order[i - 1], c.order[i]] = [c.order[i], c.order[i - 1]]; saveRoutineCfg(c); draw(); }));
      root.querySelectorAll("[data-dn]").forEach((b) => (b.onclick = () => { const i = +b.dataset.dn; [c.order[i + 1], c.order[i]] = [c.order[i], c.order[i + 1]]; saveRoutineCfg(c); draw(); }));
      $("#re-back").onclick = () => enter(); $("#re-done").onclick = () => enter();
    };
    draw();
  }
  // Journal entries belong to the day they STARTED (a timer closed days later used
  // to land on the closing day).
  const dayOf = (x) => (D.kindOf(x) === "journal" && x.startedAt ? D.localDate(x.startedAt) : x.localDate || D.localDate(x.startedAt));
  // Practice time with a sanity cap: a timer screen left open counts real time, so
  // anything past target + 30 min (stopwatch: 60 min) is treated as walked-away.
  const capSec = (x) => (x.targetSec ? x.targetSec + 1800 : 3600);
  const practSec = (x) => Math.min(x.activeSec || 0, capSec(x));
  function routineStatus(sessions, today = D.localDate(Date.now())) {
    const st = {}, td = sessions.filter((x) => dayOf(x) === today);
    if (td.some((x) => D.kindOf(x) === "aptest" && x.completed)) st.aptest = "done";
    if (td.some((x) => D.kindOf(x) === "calibration" && x.completed)) st.calibration = "done";
    td.filter((x) => D.kindOf(x) === "journal").forEach((x) => { const did = x.completed || (x.skipped && (x.activeSec || 0) >= 60); if (!st[x.item] || st[x.item] === "skipped") st[x.item] = did ? "done" : x.skipped ? "skipped" : st[x.item] || "started"; });
    return st;
  }
  // Optional steps (Misc) never hold up "routine done".
  const nextStep = (st) => routine().find((r) => !r.optional && st[r.key] !== "done" && st[r.key] !== "skipped") || null;
  const MISC = () => stepOf("misc");
  async function logJournal(item, fields) {
    const now = Date.now();
    const f = { ...fields };
    if (f.activeSec != null && f.activeSec > capSec(f)) { f.rawSec = f.activeSec; f.activeSec = capSec(f); f.capped = true; }
    const kw = KW(); if (kw && f.key === undefined) f.key = kw.tonic;                 // which key-of-the-week it counted toward
    await D.putSession({ id: newId("j"), kind: "journal", item, schema: D.SCHEMA_VERSION, protocol: D.PROTOCOL, localDate: D.localDate(f.startedAt || now), startedAt: f.startedAt || now, endedAt: now, device: D.deviceInfo(), ...f }).catch(() => {});
    D.syncAll().then(noteSync).catch(() => {});
  }
  async function skipStep(key) { await logJournal(key, { skipped: true, completed: false }); return routineNext(key); }
  // How a module ended. ⏭ after real work (a minute, or one item) is credit for that work — only an untouched module counts as skipped.
  const ended = (how, worked) => ({ completed: how === "done" || (how === "skip" && !!worked), skipped: how === "skip" && !worked, exited: how === "exit" });
  // Between steps: "✓ done — next: …" with Start / Skip / Hub.
  async function routineNext(fromKey) {
    clearTimers(); run = null;
    const data = await D.allData(), st = routineStatus(data.sessions), nx = nextStep(st), from = stepOf(fromKey);
    const fromTxt = from ? `${st[fromKey] === "skipped" ? "⏭ Skipped" : "✓ Done"}: ${from.title}` : "";
    if (!nx) {
      root.innerHTML = `<div class="cal-stage cal-finish">
          <div class="cal-big">🎉</div><div class="cal-title2">Routine done</div>
          <div class="cal-say">${fromTxt ? `${fromTxt}. ` : ""}The rest of today is yours.</div>
          ${routineList(st, true)}
          <button class="cal-cta" id="rt-misc">🧩 Misc practice</button>
          <button class="cal-cta ghost-cta" id="rt-hub">Training hub</button>
          <button class="cal-cta ghost-cta" id="rt-journal">📓 Practice journal</button>
        </div>`;
      $("#rt-hub").onclick = () => enter(); $("#rt-journal").onclick = () => renderJournal(); $("#rt-misc").onclick = () => startMisc(); wirePick();
      return;
    }
    root.innerHTML = `<div class="cal-stage cal-finish">
        <div class="cal-big">${nx.icon}</div>
        ${fromTxt ? `<div class="cal-hint">${fromTxt}</div>` : ""}
        <div class="cal-title2">Next: ${nx.title}</div>
        <div class="cal-say">${nx.sub}</div>
        ${routineList(st, true)}
        <button class="cal-cta" id="rt-go">▶ Start</button>
        <button class="cal-cta ghost-cta" id="rt-skip">⏭ Skip today</button>
        <button class="cal-cta ghost-cta" id="rt-hub">Training hub</button>
      </div>`;
    $("#rt-go").onclick = () => nx.start(); $("#rt-skip").onclick = () => skipStep(nx.key); $("#rt-hub").onclick = () => enter();
    wirePick();
  }
  // Any row of the routine list starts that step (out of order is fine); ⏭ skips it.
  function wirePick() {
    root.querySelectorAll(".rt-list [data-rt]").forEach((b) => (b.onclick = () => stepOf(b.dataset.rt).start()));
    root.querySelectorAll(".rt-list [data-skip]").forEach((b) => (b.onclick = () => skipStep(b.dataset.skip)));
  }
  function routineList(st, clickable = false) {
    return `<div class="rt-list">${routine().map((r) => {
      const s2 = st[r.key], mark = s2 === "done" ? "✓" : s2 === "skipped" ? "⏭" : "○";
      const inner = `<span class="rt-m">${mark}</span><span class="rt-i">${r.icon}</span><span class="rt-t">${r.title}<i>${r.sub}</i></span>`;
      if (!clickable) return `<div class="rt-row ${s2 || "todo"}">${inner}</div>`;
      // Hub: tap the row to start it; ⏭ skips it for today (any step).
      return `<div class="rt-row ${s2 || "todo"}"><button class="rt-main" data-rt="${r.key}"${r.key === "aptest" ? ' id="hub-test"' : ""}>${inner}</button>${s2 === "done" || s2 === "skipped" ? "" : `<button class="rt-sk" data-skip="${r.key}" title="Skip today">⏭</button>`}</div>`;
    }).join("")}</div>`;
  }

  // ---- metronome: its own look-ahead scheduler on the audio clock -----------------
  // Two soft sounds (Oct 22: the old high-passed noise tick was "piercing"):
  //   click — a woodblock-like tock (noise through a ~1 kHz band-pass, 15 ms);
  //   boop  — a soft low "boop" that drops 200 → 70 Hz in 70 ms.
  // Neither has a steady pitch, so the metronome never hands the ear a reference.
  let met = null;
  const metSound = () => { try { return localStorage.getItem("pt.journal.metSound") || "click"; } catch (_) { return "click"; } };
  function metVoice(ac, out, t, accent, kind) {
    const g = ac.createGain(); g.connect(out);
    if (kind === "boop") {
      const o = ac.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(200, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.07);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(accent ? 0.55 : 0.32, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      o.connect(g); o.start(t); o.stop(t + 0.12);
    } else {
      const n = Math.round(ac.sampleRate * 0.02), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * 0.003));
      const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), lp = ac.createBiquadFilter();
      bp.type = "bandpass"; bp.frequency.value = accent ? 1150 : 950; bp.Q.value = 1.2; lp.type = "lowpass"; lp.frequency.value = 2600;
      src.buffer = b; src.connect(bp); bp.connect(lp); lp.connect(g); g.gain.value = accent ? 1.1 : 0.65; src.start(t);
    }
  }
  // `getEvery()` > 0 = "big beats": only the downbeat of every N bars clicks (4/4).
  function metStart(getBpm, onBeat, getEvery = () => 0) {
    metStop();
    const ac = Tone.getContext().rawContext, out = ac.createGain(); out.gain.value = 0.9; out.connect(ac.destination);
    met = { ac, out, next: ac.currentTime + 0.08, beat: 0, iv: null, vis: [] };
    const tick = () => {
      if (!met) return;
      if (met.next < ac.currentTime) met.next = ac.currentTime + 0.05;   // back from the background: don't burst
      while (met.next < ac.currentTime + 0.12) {
        const ev = getEvery();
        if (!ev || met.beat % (4 * ev) === 0) metVoice(ac, met.out, met.next, met.beat % 4 === 0, metSound());
        const b = ev ? -1 : met.beat % 4, delay = Math.max(0, (met.next - ac.currentTime) * 1000);   // no beat dots in big-beats mode: keep time inside
        met.vis.push(setTimeout(() => onBeat && onBeat(b), delay));
        met.next += 60 / getBpm(); met.beat++;
      }
    };
    tick(); met.iv = setInterval(tick, 25);
  }
  function metStop() { if (!met) return; clearInterval(met.iv); met.vis.forEach(clearTimeout); try { met.out.disconnect(); } catch (_) {} met = null; }
  // A metronome panel shared by the warmups and the workbook: beat dots, bpm
  // (−5/−1/+1/+5, remembered per activity), on/off, click ⇄ boop.
  // opts.chunks: the "big beats" button — tap to double the gap between clicks
  // (every beat → 1 bar → 2 → 4 → 8 → 16 bars → back to every beat).
  const EVERY = [0, 1, 2, 4, 8, 16], everyTxt = (e) => (e ? `⏱ Click every ${e} bar${e > 1 ? "s" : ""} — tap to double` : "⏱ Big beats: tap to click only on bar 1");
  function metPanel(prefKey, defaultOn, opts = {}) {
    const st = { bpm: +(localStorage.getItem(prefKey) || 120) || 120, on: defaultOn, running: true, log: [], every: opts.every || 0, everyMax: opts.every || 0 };
    st.log.push(st.bpm);
    const html = `<div class="jr-met">
        <div class="jr-beats" id="jr-beats">${[0, 1, 2, 3].map((i) => `<span data-b="${i}"></span>`).join("")}</div>
        <div class="jr-bpm"><button data-d="-5">−5</button><button data-d="-1">−</button><b id="jr-bpm">${st.bpm}</b><span>bpm</span><button data-d="1">+</button><button data-d="5">+5</button></div>
        ${opts.chunks ? `<button class="cal-cta jr-chunk" id="jr-chunk">${everyTxt(st.every)}</button>` : ""}
        <div class="jr-mrow"><button class="cal-cta ghost-cta" id="jr-met">${st.on ? "🔇 Metronome off" : "🔊 Metronome on"}</button><button class="cal-cta ghost-cta" id="jr-snd">${metSound() === "boop" ? "🔈 Boop" : "🪵 Click"}</button></div>
      </div>`;
    const flash = (b) => root.querySelectorAll("#jr-beats span").forEach((x) => x.classList.toggle("on", +x.dataset.b === b));
    const sync = () => { if (st.on && st.running) metStart(() => st.bpm, flash, () => st.every); else { metStop(); flash(-1); } };
    const wire = () => {
      root.querySelectorAll(".jr-bpm [data-d]").forEach((b) => (b.onclick = () => {
        st.bpm = Math.max(30, Math.min(300, st.bpm + +b.dataset.d)); $("#jr-bpm").textContent = st.bpm; st.log.push(st.bpm);
        try { localStorage.setItem(prefKey, String(st.bpm)); } catch (_) {}
      }));
      const ch = $("#jr-chunk"); if (ch) ch.onclick = () => { st.every = EVERY[(EVERY.indexOf(st.every) + 1) % EVERY.length]; st.everyMax = Math.max(st.everyMax, st.every); ch.textContent = everyTxt(st.every); if (!st.every) flash(-1); };
      $("#jr-met").onclick = () => { st.on = !st.on; $("#jr-met").textContent = st.on ? "🔇 Metronome off" : "🔊 Metronome on"; sync(); };
      $("#jr-snd").onclick = () => { const nx = metSound() === "boop" ? "click" : "boop"; try { localStorage.setItem("pt.journal.metSound", nx); } catch (_) {} $("#jr-snd").textContent = nx === "boop" ? "🔈 Boop" : "🪵 Click"; };
      sync();
    };
    return { st, html, wire, setRunning: (r) => { st.running = r; sync(); }, info: () => ({ bpm: st.bpm, bpms: [...new Set(st.log)], metronome: st.on || st.log.length > 1, metSound: metSound(), ...(opts.chunks ? { bigBeatsMax: st.everyMax } : {}) }) };
  }

  // ---- keep the screen awake while practicing (where supported) --------------------
  let wake = null;
  async function wakeOn() { try { if (navigator.wakeLock && !wake) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); } } catch (_) {} }
  function wakeOff() { try { if (wake) wake.release(); } catch (_) {} wake = null; }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && practiceTimer) wakeOn(); });

  // Instant feedback on Done/Skip while the entry saves (buttons can't be hit twice).
  function savingUI() { root.querySelectorAll(".jr-ctl button").forEach((b) => (b.disabled = true)); const d = $("#jr-done"); if (d) d.textContent = "Saving…"; }

  // ---- a pausable clock (counts real time, so it stays right in the background) ----
  let practiceTimer = null;
  function clockState() { return { acc: 0, since: Date.now(), running: true }; }
  const elapsed = (c) => c.acc + (c.running ? Date.now() - c.since : 0);
  const fmt = (ms) => { const t = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
  function endPractice() { if (practiceTimer) clearInterval(practiceTimer); practiceTimer = null; metStop(); wakeOff(); }

  // Alan Broadbent warmups: metronome (120 default, adjustable, remembered) + stopwatch.
  async function startWarmup() {
    abort = false; clearTimers(); run = null;
    try { await Tone.start(); } catch (_) {}
    const startedAt = Date.now(), c = clockState(), mp = metPanel("pt.journal.bpm", true);
    root.innerHTML = `<div class="cal-stage jr">
        <div class="cal-top"><button class="cal-x" id="jr-x">✕</button><div style="flex:1"></div></div>
        <div class="cal-kicker">🎹 Alan Broadbent warmups</div>
        ${KW() ? `<div class="kw-banner">🔑 ${KW().tonic} major — warm up in this key</div>` : ""}
        <div class="jr-clock" id="jr-clock">0:00</div>
        <div class="cal-hint">stopwatch · no alarm</div>
        ${mp.html}
        <div class="jr-ctl"><button class="cal-cta ghost-cta" id="jr-pause">⏸ Pause</button><button class="cal-cta" id="jr-done">✓ Done</button><button class="cal-cta ghost-cta" id="jr-skip">⏭ Skip</button></div>
        <textarea id="jr-note" class="jr-note" placeholder="Notes (optional) — what you worked on"></textarea>
      </div>`;
    mp.wire(); wakeOn();
    practiceTimer = setInterval(() => { const el = $("#jr-clock"); if (el) el.textContent = fmt(elapsed(c)); }, 250);
    $("#jr-pause").onclick = () => {
      if (c.running) { c.acc = elapsed(c); c.running = false; mp.setRunning(false); $("#jr-pause").textContent = "▶ Resume"; }
      else { c.since = Date.now(); c.running = true; mp.setRunning(true); $("#jr-pause").textContent = "⏸ Pause"; }
    };
    let finishing = false;
    const finish = async (how) => {
      if (finishing) return; finishing = true;                       // one tap is enough (no double entries)
      const sec = Math.round(elapsed(c) / 1000), note = ($("#jr-note") || {}).value || "";
      endPractice(); savingUI();
      try { await logJournal("warmup", { startedAt, activeSec: sec, ...mp.info(), ...ended(how, sec >= 60), note: note.trim() || null }); } catch (_) {}
      return how === "exit" ? enter() : routineNext("warmup");
    };
    $("#jr-done").onclick = () => finish("done"); $("#jr-skip").onclick = () => finish("skip"); $("#jr-x").onclick = () => finish("exit");
  }

  // A pausable countdown screen (±5 min, soft boops + vibration at zero, then
  // overtime until Done), shared by the voicing workbook and Learn a song by ear.
  async function startCountdown(cfg) {
    abort = false; clearTimers(); run = null;
    try { await Tone.start(); } catch (_) {}
    let target = cfg.minutes * 60000, rang = false;
    const startedAt = Date.now(), c = clockState(), mp = cfg.metKey ? metPanel(cfg.metKey, !!cfg.metOn, { chunks: cfg.chunks, every: cfg.every }) : null;
    root.innerHTML = `<div class="cal-stage jr">
        <div class="cal-top"><button class="cal-x" id="jr-x">✕</button><div style="flex:1"></div></div>
        <div class="cal-kicker">${cfg.icon} ${cfg.title}</div>
        ${KW() ? `<div class="kw-banner">🔑 ${KW().tonic} major${cfg.keyTip ? ` — ${cfg.keyTip}` : ""}</div>` : ""}
        ${cfg.top || ""}
        <div class="jr-clock" id="jr-clock">${cfg.minutes}:00</div>
        <div class="cal-hint" id="jr-sub">of <span id="jr-target">${cfg.minutes}</span> min</div>
        <div class="jr-bpm"><button data-m="-5">−5 min</button><button data-m="5">+5 min</button></div>
        ${mp ? mp.html : ""}
        ${cfg.bottom || ""}
        <div class="jr-ctl"><button class="cal-cta ghost-cta" id="jr-pause">⏸ Pause</button><button class="cal-cta" id="jr-done">✓ Done</button><button class="cal-cta ghost-cta" id="jr-skip">⏭ Skip</button></div>
        <textarea id="jr-note" class="jr-note" placeholder="${cfg.notePh}"></textarea>
      </div>`;
    if (mp) mp.wire();
    if (cfg.wire) cfg.wire();
    if (cfg.audio) cfg.audio.start();
    wakeOn();
    const knock = () => {                                           // soft and unpitched, like the metronome
      try { const ac = Tone.getContext().rawContext, out = ac.createGain(); out.gain.value = 0.9; out.connect(ac.destination); [0, 0.2, 0.4, 1.1, 1.3, 1.5].forEach((t) => metVoice(ac, out, ac.currentTime + 0.05 + t, t === 0 || t === 1.1, "boop")); } catch (_) {}
      try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (_) {}
    };
    const draw = () => {
      const left = target - elapsed(c), el = $("#jr-clock"); if (!el) return;
      el.textContent = left >= 0 ? fmt(left) : `+${fmt(-left)}`;
      el.classList.toggle("over", left < 0);
      if (left <= 0 && !rang) { rang = true; knock(); const sub = $("#jr-sub"); if (sub) sub.innerHTML = "⏰ Time! Keep going or tap ✓ Done"; }
    };
    practiceTimer = setInterval(draw, 250); draw();
    root.querySelectorAll("[data-m]").forEach((b) => (b.onclick = () => { target = Math.max(5 * 60000, target + +b.dataset.m * 60000); $("#jr-target").textContent = Math.round(target / 60000); if (target - elapsed(c) > 0) rang = false; draw(); }));
    $("#jr-pause").onclick = () => {
      if (c.running) { c.acc = elapsed(c); c.running = false; if (mp) mp.setRunning(false); if (cfg.audio) cfg.audio.stop(); $("#jr-pause").textContent = "▶ Resume"; }
      else { c.since = Date.now(); c.running = true; if (mp) mp.setRunning(true); if (cfg.audio) cfg.audio.start(); $("#jr-pause").textContent = "⏸ Pause"; }
    };
    let finishing = false;
    const finish = async (how) => {
      if (finishing) return; finishing = true;
      const sec = Math.round(elapsed(c) / 1000), note = ($("#jr-note") || {}).value || "", extra = cfg.logExtra ? cfg.logExtra() : {};
      if (cfg.audio) cfg.audio.stop(true);
      endPractice(); savingUI();
      try { await logJournal(cfg.item, { startedAt, activeSec: sec, targetSec: Math.round(target / 1000), ...(mp ? mp.info() : {}), ...extra,
        ...ended(how, sec >= 60), note: note.trim() || null }); } catch (_) {}
      return how === "exit" ? enter() : routineNext(cfg.item);
    };
    $("#jr-done").onclick = () => finish("done"); $("#jr-skip").onclick = () => finish("skip"); $("#jr-x").onclick = () => finish("exit");
  }

  // 🎻 Drone (Nov 14): the key of the week's tonic as a low drone (sines in octaves 1–2
  // + a soft triangle an octave up, low-passed). Its PP-MIDI tag plays once first, to
  // prime the ear. Sing a few bars over it, then play what you sang.
  function droneAudio(pc) {
    let nodes = null, primed = false, dead = false;
    const api = {
      async start() {
        if (dead) return;
        if (!primed) { primed = true; try { await ctx.ensureSampleBank(); } catch (_) {} await cueSample(pc); }
        if (nodes || dead) return;
        const f = Tone.Frequency(midiOf(pc, 2), "midi").toFrequency();
        const out = new Tone.Gain(0).toDestination(), lp = new Tone.Filter(900, "lowpass").connect(out), g3 = new Tone.Gain(0.15).connect(lp);
        const os = [new Tone.Oscillator(f, "sine").connect(lp), new Tone.Oscillator(f / 2, "sine").connect(lp), new Tone.Oscillator(f * 2, "triangle").connect(g3)];
        os.forEach((o) => o.start()); out.gain.rampTo(0.35, 2);
        nodes = { out, lp, g3, os };
      },
      stop(final = false) {
        if (final) dead = true;
        if (!nodes) return; const n = nodes; nodes = null;
        try { n.out.gain.rampTo(0, 0.5); } catch (_) {}
        setTimeout(() => { try { n.os.forEach((o) => { o.stop(); o.dispose(); }); n.g3.dispose(); n.lp.dispose(); n.out.dispose(); } catch (_) {} }, 700);
      },
    };
    return api;
  }
  function startDrone() {
    const kw = KW(), pc = kw ? kw.pc : 9;
    return startCountdown({ item: "drone", icon: "🎻", title: `Drone on ${PC[pc]}`, minutes: 5, audio: droneAudio(pc), keyTip: "the tonic, low",
      top: `<div class="cal-say">Sing a few bars over the drone — then play what you sang. Repeat.</div>`, logExtra: () => ({ dronePc: pc }), notePh: "Notes (optional) — what you sang, what was hard to find" });
  }
  // ⏱ Big beats (Nov 14): improvise while the click lands only on bar 1 of every
  // 1 → 2 → 4 → 8 → 16 bars (tap to double). Keeps time inside you, in bigger chunks.
  const startTimekeep = () => startCountdown({ item: "timekeep", icon: "⏱", title: "Big beats", minutes: 5, metKey: "pt.journal.bpm.timekeep", metOn: true, chunks: true, every: 1, keyTip: "improvise in this key",
    top: `<div class="cal-say">Improvise. The click only marks bar 1 — keep the beats in between yourself. When it feels solid, tap to double.</div>`, notePh: "Notes (optional) — tempo, how far you got" });
  // 🥁 Drums (Nov 14): 20 minutes, metronome + the same big-beats doubling.
  // 🔑 Open Studio 12 keys challenge (Dec 21): 10 fun minutes — the challenge's thing round
  // the cycle of 4ths from the key of the week; tap each key as you get it.
  const start12Keys = () => {
    const CYCLE = [0, 5, 10, 3, 8, 1, 6, 11, 4, 9, 2, 7], from = KW() ? KW().pc : 0, order = [...CYCLE.slice(CYCLE.indexOf(from)), ...CYCLE.slice(0, CYCLE.indexOf(from))];
    const got = new Set(), name = (() => { try { return localStorage.getItem("pt.12keys.name") || ""; } catch (_) { return ""; } })();
    return startCountdown({ item: "twelvekeys", icon: "🔑", title: "12 keys challenge", minutes: 10, metKey: "pt.journal.bpm.twelvekeys", keyTip: "start here, then round the cycle",
      top: `<input id="tk-name" class="es-in" placeholder="This week's Open Studio challenge — e.g. a lick, a voicing" value="${name.replace(/"/g, "&quot;")}">`,
      bottom: `<div class="tk-keys">${order.map((pc) => `<button data-tk="${pc}">${PC[pc]}</button>`).join("")}</div><div class="cal-hint" id="tk-n">Tap a key when you've got it there · 0/12</div>`,
      wire: () => {
        $("#tk-name").onchange = (e) => { try { localStorage.setItem("pt.12keys.name", e.target.value.trim()); } catch (_) {} };
        root.querySelectorAll("[data-tk]").forEach((b) => (b.onclick = () => { const pc = +b.dataset.tk; if (got.has(pc)) got.delete(pc); else got.add(pc); b.classList.toggle("on", got.has(pc)); $("#tk-n").textContent = got.size === 12 ? "🎉 All 12 keys!" : `Tap a key when you've got it there · ${got.size}/12`; }));
      },
      logExtra: () => ({ challenge: (($("#tk-name") || {}).value || "").trim() || null, keysDone: [...got], nKeys: got.size }),
      notePh: "Notes (optional) — which keys were hard" });
  };
  const startDrums = () => startCountdown({ item: "drums", icon: "🥁", title: "Drums", minutes: 20, metKey: "pt.journal.bpm.drums", metOn: true, chunks: true,
    top: `<div class="cal-hint">Groove with the click, then tap ⏱ to stretch it out to bar 1 only — then every 2, 4, 8 bars.</div>`, notePh: "Notes (optional) — grooves, tempos" });

  // Voicing workbook: 30 minutes, with the metronome (off by default).
  const startWorkbook = () => startCountdown({ item: "workbook", icon: "📘", title: "Voicing workbook", minutes: 30, metKey: "pt.journal.bpm.workbook", keyTip: "take today's voicings into this key", notePh: "Notes (optional) — pages, voicings, what clicked" });

  // 🎼 Alan scales: 15 minutes with the metronome on (its own remembered tempo).
  // From Alan Broadbent's "Jazz Scales for Chords": three of the nine a day, on I, ii
  // and V of the key of the week (or C), so all nine come round every three days.
  function startScales() {
    const kw = KW(), tonic = kw ? kw.tonic : "C", today = Math.floor(Date.now() / 86400000), list = PD.scalesForDay(tonic, today);
    return startCountdown({ item: "scales", icon: "🎼", title: "Alan scales", minutes: 15, metKey: "pt.journal.bpm.scales", metOn: true, notePh: "Notes (optional) — which scales, tempo, what was shaky",
      top: `<div class="es-rem sc-today"><div class="cal-hint">Today's three${kw ? "" : " (in C — or any key)"}:</div>${list.map((x, i) => `<label><input type="checkbox" id="sc-${i}"> <b>${x.label}</b> · ${x.name}</label>`).join("")}</div>`,
      logExtra: () => ({ scales: list.map((x) => x.label + " " + x.name), scalesDone: list.filter((_, i) => ($(`#sc-${i}`) || {}).checked).length, scaleKey: tonic }) });
  }

  // ⚪ Whole-tone families, the routine version (Nov 13: "learning, not testing"). One
  // family a day (alternating). 1) Listen: the scale up and down, slowly, each note
  // named with its PP-MIDI tag quietly alongside. 2) Sing back short phrases, eyes on
  // each note's colour. No grading. (The quiz version stays a drill in the hub.)
  async function startWholeTone() {
    abort = false; clearTimers(); run = null;
    try { await Tone.start(); } catch (_) {}
    try { await ctx.ensurePiano(); } catch (_) {}
    try { await ctx.ensureSampleBank(); } catch (_) {}
    const fam = Math.floor(Date.now() / 86400000) % 2, pcs = [0, 2, 4, 6, 8, 10].map((x) => x + fam);
    const startedAt = Date.now(), c = clockState();
    let over = false, loops = 0, phrases = 0, gen = 0;
    wakeOn();
    const finish = async (how) => {
      if (over) return; over = true; abort = true; flushWaits(); endPractice(); abort = false;
      await logJournal("wholetone", { startedAt, activeSec: Math.round(elapsed(c) / 1000), targetSec: 300, fam, family: WT_NAME[fam], listenLoops: loops, phrases,
        ...ended(how, loops + phrases > 0 || elapsed(c) >= 60000) });
      return how === "exit" ? enter() : routineNext("wholetone");
    };
    const screen = (say, body) => {
      root.innerHTML = `<div class="cal-stage jr">
          <div class="cal-top"><button class="cal-x" id="jr-x">✕</button><div style="flex:1"></div><div class="cal-step" id="wt-clock">0:00</div></div>
          <div class="cal-kicker">⚪ Whole-tone · today the ${WT_NAME[fam]}</div>
          <div class="mind-notes">${pcs.map((p) => `<span data-pc="${p}">${PC[p]}</span>`).join("")}</div>
          <div class="cal-say">${say}</div>
          <div id="wt-body">${body}</div>
          <div class="jr-ctl"><button class="cal-cta ghost-cta" id="wt-done">✓ Done</button><button class="cal-cta ghost-cta" id="jr-skip">⏭ Skip</button></div>
        </div>`;
      $("#jr-x").onclick = () => finish("exit"); $("#wt-done").onclick = () => finish("done"); $("#jr-skip").onclick = () => finish("skip");
    };
    practiceTimer = setInterval(() => { const el = $("#wt-clock"); if (el) el.textContent = fmt(elapsed(c)); }, 500);
    const lit = (pc) => root.querySelectorAll(".mind-notes span").forEach((s) => s.classList.toggle("on", +s.dataset.pc === pc));
    // play a list of midis slowly, lighting each name, tag quietly alongside
    const play = async (ms, step = 1300, my = gen) => {
      for (const m of ms) { if (over || my !== gen) return; lit(pcOf(m)); playMidi(m, 1.4); tagSoft(m); await sleep(step); }
      lit(-1);
    };
    const scale = () => { const up = [...pcs.map((p) => 48 + p), 60 + fam]; return [...up, ...up.slice(0, -1).reverse()]; };
    const listen = async () => {
      const my = ++gen;
      screen("Just listen. Let each note's colour sink in — the name and its tag together.", `<button class="cal-cta" id="wt-sing">🎤 Sing phrases →</button>`);
      $("#wt-sing").onclick = () => singBack();
      for (let i = 0; i < 4 && !over && my === gen; i++) { await play(scale(), 1300, my); if (my === gen && !over) { loops++; await sleep(900); } }
      if (my === gen && !over) singBack();
    };
    const singBack = async () => {
      const my = ++gen; phrases++;
      const ph = shuffle([...pcs]).slice(0, 3 + (phrases > 4 ? 1 : 0)).map((p) => 48 + p + (p < 4 && Math.random() < 0.5 ? 12 : 0));
      screen("Listen, then sing it back — feel the colour of each note as you sing it.",
        `<div class="jr-ctl"><button class="cal-cta ghost-cta" id="wt-again">↻ Again</button><button class="cal-cta" id="wt-next">Next phrase →</button></div>
         <button class="cal-cta ghost-cta" id="wt-listen">🎧 Back to listening</button>`);
      $("#wt-again").onclick = async () => { const g = ++gen; await play(ph, 1100, g); };
      $("#wt-next").onclick = () => singBack();
      $("#wt-listen").onclick = () => listen();
      await play(ph, 1100, my);
    };
    listen();
  }

  // 🧘 Practice in your mind (Nov 13; ~5 min, before the warmups). Three short cells a
  // day (enclosures, scale fragments, arpeggios), all in the key of the week: read the note names (no sound) → imagine them → sing them one at a time
  // (🎤, optional) → eyes closed, sing along as they play slowly → how close was it?
  async function startMind(round = 0) {
    abort = false; clearTimers(); run = null;
    try { await Tone.start(); } catch (_) {}
    try { await ctx.ensurePiano(); } catch (_) {}
    const kw = KW(), tonic = kw ? kw.tonic : "C", day = Math.floor(Date.now() / 86400000) + round * 7;
    const cells = PD.mindForDay(tonic, day).flatMap((p) => p.keys.map((k) => ({ ...p, key: k })));
    const startedAt = Date.now(), c = clockState(), log = [];
    let ix = 0, over = false;
    wakeOn();
    const finish = async (how) => {
      if (over) return; over = true; abort = true; flushWaits(); stopMic(); endPractice(); abort = false;
      await logJournal("mind", { startedAt, activeSec: Math.round(elapsed(c) / 1000), targetSec: 300, cells: log, nCells: log.length,
        ...ended(how, log.length || elapsed(c) >= 60000) });
      return how === "exit" ? enter() : routineNext("mind");
    };
    const cell = () => {
      const x = cells[ix], pc = PD.pcOfName(x.key), base = pc + 48 > 56 ? pc + 36 : pc + 48;
      return { ...x, names: x.st.map((s) => PD.spellIn(x.key, s)), midis: x.st.map((s) => base + s) };
    };
    const screen = (x, body) => {
      root.innerHTML = `<div class="cal-stage jr">
          <div class="cal-top"><button class="cal-x" id="jr-x">✕</button><div style="flex:1"></div><div class="cal-step">${ix + 1}/${cells.length}</div></div>
          <div class="cal-kicker">🧘 Practice in your mind</div>
          <div class="mind-key"><b>${x.key} major</b> · ${x.name} <span>(${x.deg})</span></div>
          <div class="mind-notes">${x.names.map((n, i) => `<span data-i="${i}">${n}</span>`).join("")}</div>
          <div id="mi-body">${body}</div>
          <div class="jr-ctl"><button class="cal-cta ghost-cta" id="mi-done">✓ Done for today</button><button class="cal-cta ghost-cta" id="jr-skip">⏭ Skip</button></div>
        </div>`;
      $("#jr-x").onclick = () => finish("exit"); $("#mi-done").onclick = () => finish("done"); $("#jr-skip").onclick = () => finish("skip");
    };
    const playAlong = async (x) => { for (const m of x.midis) { if (over) return; playMidi(m, 1.3); await sleep(1250); } };
    const show = () => {
      if (ix >= cells.length) {
        root.innerHTML = `<div class="cal-stage cal-finish"><div class="cal-big">🧘</div><div class="cal-title2">That's today's ${cells.length}</div>
            <div class="cal-say">${fmt(elapsed(c))} · ${log.filter((l) => l.rate === "yes").length} spot on</div>
            <button class="cal-cta" id="mi-fin">✓ Done</button><button class="cal-cta ghost-cta" id="mi-more">↻ A few more</button></div>`;
        $("#mi-fin").onclick = () => finish("done");
        $("#mi-more").onclick = () => { const more = PD.mindForDay(tonic, day + 1 + log.length).flatMap((p) => p.keys.map((k) => ({ ...p, key: k }))); cells.push(...more); show(); };
        return;
      }
      const x = cell();
      screen(x, `<div class="cal-say">Eyes closed. Hear each note in your head, slowly, in order — no piano.</div>
        <div class="jr-ctl"><button class="cal-cta" id="mi-sing">🎤 Sing it</button><button class="cal-cta ghost-cta" id="mi-skip">I've imagined it →</button></div>`);
      $("#mi-sing").onclick = () => sing(x);
      $("#mi-skip").onclick = () => along(x, null);
    };
    const sing = async (x) => {
      $("#mi-body").innerHTML = `<div class="cal-say" id="mi-say">Sing and hold each note…</div>`;
      const m = await ensureMic(); if (!m) { toast("No mic — just imagine it"); return along(x, null); }
      const sung = [];
      for (let i = 0; i < x.names.length && !over; i++) {
        root.querySelectorAll(".mind-notes span").forEach((s) => s.classList.toggle("on", +s.dataset.i === i));
        const say = $("#mi-say"); if (say) say.textContent = `Sing ${x.names[i]}…`;
        let r = null; for (let t = 0; t < 4 && !over && !(r && r.ok); t++) r = await captureSung(1300);
        if (over) return;
        const want = x.midis[i], d = r && r.ok ? ((((r.midi - want) % 12) + 18) % 12) - 6 : null;     // cents-ish distance, octave-free
        sung.push(r && r.ok ? { midi: r.midi, ok: Math.abs(d) < 0.5, off: Math.round(d * 100) } : { midi: null, ok: false });
      }
      return along(x, sung);
    };
    const along = async (x, sung) => {
      root.querySelectorAll(".mind-notes span").forEach((s) => s.classList.remove("on"));
      $("#mi-body").innerHTML = `<div class="cal-say">Close your eyes and sing along…</div>`;
      await sleep(1200); await playAlong(x); if (over) return;
      if (sung) root.querySelectorAll(".mind-notes span").forEach((s, i) => s.classList.add(sung[i].ok ? "ok" : "bad"));
      $("#mi-body").innerHTML = `${sung ? `<div class="cal-hint">You sang ${sung.filter((s) => s.ok).length}/${sung.length} right</div>` : ""}
        <div class="cal-say">How close was the version in your head?</div>
        <div class="jr-ctl mi-rate"><button class="cal-cta" data-r="yes">✓ Spot on</button><button class="cal-cta ghost-cta" data-r="close">≈ Close</button><button class="cal-cta ghost-cta" data-r="off">✗ Off</button></div>
        <button class="cal-cta ghost-cta" id="mi-again">↻ Hear it again</button>`;
      $("#mi-again").onclick = () => playAlong(x);
      root.querySelectorAll("[data-r]").forEach((b) => (b.onclick = () => {
        log.push({ pattern: x.name, key: x.key, notes: x.names, sung, nRight: sung ? sung.filter((s) => s.ok).length : null, rate: b.dataset.r });
        ix++; show();
      }));
    };
    show();
  }

  // ===========================================================================
  // 🗣️ LANGUAGE (Dec 20) — one classic line, taken in by ear with eyes closed, then
  // carried through the keys. A voice leads, you sing; the only taps are two answers.
  //
  // Why this order. His data (Nov–Dec): relative singing is accurate (sung intervals
  // 75 %, −9 ¢), absolute placement is not (imagined notes land within ±50 ¢ 45 % of the
  // time, typically ~60 ¢ flat); he sings in octaves 2–3. So the line's SHAPE and where
  // it LANDS are read separately, and every new key is attempted before it is heard:
  //   Arrive  eyes closed, a keyboard in mind. From day 2: "sing it — any key" first,
  //           which logs the key the line comes back in (absolute memory for it).
  //   Absorb  hear it → replay it inside → hear it again → over its bass. The key is
  //           not announced (and is never the key of the week).
  //   Echo    sing it back; the line again to hold yours against.
  //   Name    first note + key — the two taps — then the answer, with the note's tag.
  //   See     slowly, every note with its PP-MIDI tag, its key lit on the keyboard.
  //   Keys    a spoken key name and nothing else → sing it there. The tag comes only
  //           as a correction (then once more); then the slow tagged pass and the line
  //           over its bass. A cleanser before each key, so the last key is no
  //           reference (his relative pitch would otherwise do the work).
  //   Bass    the bass calls (its tag alongside), you answer in time, it answers back.
  // Three days per line (PD.languagePlan). Real recordings aren't used: the line is
  // played on the piano, swung.
  // ===========================================================================
  // A calm voice (Web Speech). It can't hang the flow: a line ends on a timer at the
  // latest, and flushWaits() ends it too. Keys are spoken as one sentence ("Now E-flat
  // minor."); only a bare A goes alone ("A."), so no engine reads it as the word "a".
  const SAY_NOTE = ["C", "D-flat", "D", "E-flat", "E", "F", "F-sharp", "G", "A-flat", "A", "B-flat", "B"];
  const noVoice = () => !!window.__calNoVoice || !("speechSynthesis" in window);
  let voiceSel = null;
  function voiceOf() {
    if (voiceSel) return voiceSel;
    try {
      const vs = speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang));
      // the richest voice the device has: an installed Premium/Enhanced one, else the usual good defaults
      voiceSel = vs.find((v) => /^en-US/i.test(v.lang.replace("_", "-")) && /premium|enhanced/i.test(v.name)) || vs.find((v) => /premium|enhanced/i.test(v.name))
        || ["Samantha", "Ava", "Allison", "Karen", "Daniel", "Google US English", "Google UK English Female"].map((n) => vs.find((v) => v.name.startsWith(n))).find(Boolean) || vs.find((v) => v.default) || vs[0] || null;
    } catch (_) {}
    return voiceSel;
  }
  // Call inside a tap: browsers only let a page speak after one.
  function voicePrime() { if (noVoice()) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); speechSynthesis.getVoices(); } catch (_) {} }
  function speak(text) {
    if (abort) return Promise.resolve();
    const est = 450 + text.length * 68;
    if (noVoice()) return sleep(window.__calNoVoice ? 20 : est);      // no voice here: the caption carries it
    return new Promise((res) => {
      let fin = false;
      const end = () => { if (fin) return; fin = true; clearTimeout(t); pending.delete(end); res(); };
      const t = setTimeout(end, est * 1.8 + 1500);
      pending.add(end);
      try {
        const u = new SpeechSynthesisUtterance(text), v = voiceOf();
        if (v) u.voice = v; u.lang = (v && v.lang) || "en-US"; u.rate = 0.9; u.pitch = 0.95; u.onend = end; u.onerror = end;
        speak.keep = u;                                              // Chrome drops the end event if the utterance is collected
        speechSynthesis.speak(u);
      } catch (_) { end(); }
    });
  }
  // A breath of band-passed noise sweeping up ("yes"). Unpitched, so never a reference.
  function airy(f0, f1, dur = 0.35, vol = 0.12) {
    try {
      const ac = Tone.getContext().rawContext, n = Math.round(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + 0.02;
      bp.type = "bandpass"; bp.Q.value = 0.9; bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.buffer = b; src.connect(bp); bp.connect(g); g.connect(ac.destination); src.start(t);
    } catch (_) {}
  }

  // 🎵 The record: his own clip of the line (a file he picks), kept on this device only —
  // its own small IndexedDB, never synced, never part of the deployed app.
  const CLIPS = (() => {
    let dbp = null;
    const db = () => dbp || (dbp = new Promise((res, rej) => {
      const r = indexedDB.open("pt-clips", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("clips", { keyPath: "id" });
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); setTimeout(() => rej(new Error("timeout")), 4000);
    }).catch((e) => { dbp = null; throw e; }));
    const tx = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction("clips", mode), q = fn(t.objectStore("clips")); t.oncomplete = () => res(q.result); t.onerror = () => rej(t.error); }); };
    return { get: (id) => tx("readonly", (st) => st.get(id)).catch(() => null), put: (c) => tx("readwrite", (st) => st.put(c)), del: (id) => tx("readwrite", (st) => st.delete(id)) };
  })();
  const secs = (x) => `${Math.floor(x / 60)}:${(x % 60).toFixed(1).padStart(4, "0")}`;
  async function clipBuffer(clip) { try { return await Tone.getContext().rawContext.decodeAudioData(await clip.blob.arrayBuffer()); } catch (_) { return null; } }
  function clipEditor(L, clip, back) {
    const esc = (t) => String(t).replace(/[<&"]/g, (c) => ({ "<": "&lt;", "&": "&amp;", '"': "&quot;" })[c]);
    let blob = clip ? clip.blob : null, name = clip ? clip.name : "", url = blob ? URL.createObjectURL(blob) : "";
    const q = encodeURIComponent(L.find || `${L.name} jazz lick`);
    root.innerHTML = `<div class="cal-stage jr">
        <div class="cal-top"><button class="cal-x" id="ce-x">‹</button><div style="flex:1"></div></div>
        <div class="cal-kicker">🎵 The record · ${esc(L.name)}</div>
        <div class="cal-say">A real recording of this line, cut to just the line. It plays after you've named it by ear.</div>
        <div class="cal-hint">Pick an audio file (mp3, m4a, wav…). It stays on this device only. <a href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener">Find examples ↗</a></div>
        <label class="cal-cta ghost-cta ce-file">📂 ${blob ? "Another file" : "Choose a file"}<input type="file" accept="audio/*,video/mp4" id="ce-in" hidden></label>
        <div id="ce-ed" ${blob ? "" : "hidden"}>
          <div class="cal-hint" id="ce-name">${esc(name)}</div>
          <audio id="ce-a" controls preload="auto" ${url ? `src="${url}"` : ""} style="width:100%"></audio>
          <div class="jr-ctl"><button class="cal-cta ghost-cta" id="ce-s">⇤ Start here</button><button class="cal-cta ghost-cta" id="ce-e">End here ⇥</button></div>
          <div class="cal-hint">Line: <input id="ce-st" type="number" step="0.1" min="0" value="${clip ? clip.start : 0}" style="width:5rem"> s → <input id="ce-en" type="number" step="0.1" min="0" value="${clip ? clip.end : 0}" style="width:5rem"> s</div>
          <div class="jr-ctl"><button class="cal-cta ghost-cta" id="ce-p">▶ Preview</button><button class="cal-cta" id="ce-save">✓ Save</button></div>
          ${clip ? `<button class="cal-cta ghost-cta" id="ce-del">🗑 Remove the clip</button>` : ""}
        </div>
      </div>`;
    const a = $("#ce-a"), st = $("#ce-st"), en = $("#ce-en");
    const leave = () => { try { a.pause(); } catch (_) {} if (url) URL.revokeObjectURL(url); back(); };
    $("#ce-x").onclick = leave;
    $("#ce-in").onchange = (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      if (url) URL.revokeObjectURL(url);
      blob = f; name = f.name; url = URL.createObjectURL(f); a.src = url; st.value = 0; en.value = 0;
      $("#ce-name").textContent = name; $("#ce-ed").hidden = false;
      a.onloadedmetadata = () => { if (!+en.value) en.value = Math.min(a.duration, 8).toFixed(1); };
    };
    $("#ce-s").onclick = () => { st.value = a.currentTime.toFixed(1); };
    $("#ce-e").onclick = () => { en.value = a.currentTime.toFixed(1); };
    let stopAt = 0; a.ontimeupdate = () => { if (stopAt && a.currentTime >= stopAt) { a.pause(); stopAt = 0; } };
    $("#ce-p").onclick = () => { a.currentTime = +st.value; stopAt = +en.value; a.play().catch(() => {}); };
    $("#ce-save").onclick = async () => {
      const s0 = Math.max(0, +st.value), s1 = +en.value;
      if (!(s1 > s0 + 0.3)) return toast("Set the end after the start");
      if (s1 - s0 > 30) return toast("Keep it to the line — 30 s at most");
      try { await CLIPS.put({ id: L.id, blob, name, start: s0, end: s1, savedAt: Date.now() }); } catch (_) { return toast("Couldn't save the clip on this device"); }
      leave();
    };
    const del = $("#ce-del"); if (del) del.onclick = async () => { await CLIPS.del(L.id).catch(() => {}); leave(); };
  }

  async function startLanguage() {
    abort = false; clearTimers(); run = null;
    const plan = PD.languagePlan((await D.allData()).sessions, D.localDate(Date.now()), KW()), L = plan.lick, again = plan.known.length > 0, clip = await CLIPS.get(L.id);
    root.innerHTML = `<div class="cal-stage jr">
        <div class="cal-top"><button class="cal-x" id="es-x">✕</button><div style="flex:1"></div></div>
        <div class="cal-kicker">🗣️ Language · line ${plan.index + 1} of ${PD.LICKS.length} · day ${plan.day} of ${PD.LANG_DAYS}</div>
        <div class="cal-big">🎧</div>
        <div class="cal-title2">${again ? L.name : "A new line"}</div>
        <div class="cal-say">${again ? "It starts from memory today, then goes to new keys." : "You'll learn it by ear, then take it through the keys."}</div>
        <div class="cal-hint">About 7 minutes, mostly eyes closed. A voice leads and you sing. Headphones on, so the mic hears only you. Stuck in a new key? Tap the screen (or press space) for the first note's tag.</div>
        <button class="cal-cta" id="lg-go">▶ Begin</button>
        <button class="cal-cta ghost-cta" id="es-skip">⏭ Skip today</button>
        <div class="cal-hint lg-rec">🎵 ${clip ? `The record: ${secs(clip.start)}–${secs(clip.end)} of your clip · <a href="#" id="lg-rec">change</a>` : `<a href="#" id="lg-rec">Add a real recording of this line</a> (optional)`}</div>
      </div>`;
    $("#es-x").onclick = () => enter(); $("#es-skip").onclick = () => skipStep("language");
    $("#lg-rec").onclick = (e) => { e.preventDefault(); clipEditor(L, clip, () => startLanguage()); };
    $("#lg-go").onclick = async () => {
      $("#lg-go").disabled = true;
      voicePrime();                                                  // the voice, the audio and the mic all unlock inside this tap
      if (!micCtx) { try { micCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) {} }
      try { await Tone.start(); } catch (_) {}
      try { await ctx.ensurePiano(); } catch (_) {}
      try { await ctx.ensureSampleBank(); } catch (_) {}
      const rec = clip ? await clipBuffer(clip) : null;
      runLanguage(plan, !!(await ensureMic()), rec && { buf: rec, start: clip.start, end: Math.min(clip.end, rec.duration) });
    };
  }

  async function runLanguage(plan, hasMic, rec = null) {
    const L = plan.lick, startedAt = Date.now(), c = clockState(), spd = +window.__calLangSpeed || 1;     // spd: tests run it fast
    const BEAT = 60 / 92 / spd, SWING = 0.14, STOP = {}, WHITE = [0, 2, 4, 5, 7, 9, 11];
    const STEPS = [["arrive", "Arrive"], ["absorb", "Absorb"], ["echo", "Echo"], ["name", "Name"], ["see", "See"], ["keys", "Keys"], ["bass", "Bass"]];
    const log = { recall: null, echo: null, named: null, keys: [], bass: [] };
    let over = false, tok = 0, paused = false, vis = [], stopAsk = null, ticks = null, w = 0, cut = false, help = null, recSrc = null;
    const clock = () => Tone.getContext().rawContext.currentTime;      // the audio clock itself (Tone.now() runs a lookahead in front of it)
    const kb = Array.from({ length: 36 }, (_, i) => 36 + i).map((m) => { const wh = WHITE.includes(m % 12), x = ((w / 21) * 100).toFixed(2); if (wh) w++; return `<i class="${wh ? "w" : "b"}" data-m="${m}" style="left:${x}%"></i>`; }).join("");
    root.innerHTML = `<div class="lang">
        <div class="lg-top"><button id="lg-x" aria-label="Close">✕</button><div class="lg-steps">${STEPS.map(([k]) => `<i data-k="${k}"></i>`).join("")}</div><span><button id="lg-pause" aria-label="Pause">⏸</button><button id="lg-skip" aria-label="Skip this part">⏭</button></span></div>
        <div class="lg-phase" id="lg-phase"></div>
        <div class="lg-orb-wrap"><div class="lg-orb" id="lg-orb" data-s="idle"></div></div>
        <div class="lg-cap" id="lg-cap"></div><div class="lg-sub" id="lg-sub">${hasMic ? "" : "no mic — sing or imagine; nothing is scored"}</div>
        <div class="lg-grid" id="lg-grid" hidden>${PC.map((n, i) => `<button data-v="${i}">${n}</button>`).join("")}</div>
        <div class="lg-kb" id="lg-kb">${kb}</div>
      </div>`;
    const orb = (s) => { const o = $("#lg-orb"); if (o) o.dataset.s = s; };
    const cap = (t, sub = "") => { const a = $("#lg-cap"), b = $("#lg-sub"); if (a) a.textContent = t; if (b) b.textContent = sub; };
    const later = (sec, fn) => vis.push(setTimeout(fn, sec * 1000));
    const pulse = () => { const o = $("#lg-orb"); if (!o) return; o.classList.add("hit"); later(0.13, () => o.classList.remove("hit")); };
    const light = (m) => { root.querySelectorAll(".lg-kb .now").forEach((k) => k.classList.remove("now")); const k = root.querySelector(`.lg-kb [data-m="${m}"]`); if (k) { k.classList.add("on", "now"); k.dataset.n = PC[pcOf(m)]; } };
    const dark = () => root.querySelectorAll(".lg-kb i").forEach((k) => { k.classList.remove("on", "now"); delete k.dataset.n; });
    const tickOut = () => { if (!ticks) { const ac = Tone.getContext().rawContext; ticks = ac.createGain(); ticks.gain.value = 0.3; ticks.connect(ac.destination); } return ticks; };
    // ⏭ / ✕: unwind whatever the current part is waiting on.
    const halt = () => { tok++; cut = true; vis.forEach(clearTimeout); vis = []; try { speechSynthesis.cancel(); } catch (_) {} try { ctx.getPiano().releaseAll(); } catch (_) {} if (stopAsk) stopAsk(); if (recSrc) { try { recSrc.stop(); } catch (_) {} recSrc = null; } if (ticks) { try { ticks.disconnect(); } catch (_) {} ticks = null; } help = null; flushWaits(); dark(); const g = $("#lg-grid"); if (g) g.hidden = true; };
    // One pass of the line on the audio clock from t0 (swung 8ths, the off-beats leaning
    // in), its bass roots (doubled an octave up so small speakers carry them), soft
    // ticks on 2 and 4, and — in the bass round — the first root's tag alongside it.
    const sw = (b) => b + (Math.abs((b % 1) - 0.5) < 0.01 ? SWING : 0);
    function sched(p, v, t0, { line = true, bass = false, tick = false, lights = false, tagBass = false } = {}) {
      const dt = t0 - clock();
      if (line) v.notes.forEach((n, i) => {
        const nx = v.notes[i + 1], len = (nx ? sw(nx.beat) : n.beat + n.len) - sw(n.beat);          // legato: until the next note starts
        try { p.triggerAttackRelease(midiName(n.midi), Math.max(0.12, len * BEAT * 0.98), t0 + sw(n.beat) * BEAT, n.off ? 0.8 : 0.66); } catch (_) {}
        later(dt + sw(n.beat) * BEAT, () => { pulse(); if (lights) light(n.midi); });
      });
      if (bass) v.bass.forEach((b, i) => {
        try { p.triggerAttackRelease(midiName(b.midi), b.len * BEAT, t0 + b.beat * BEAT, 0.85); p.triggerAttackRelease(midiName(b.midi + 12), b.len * BEAT, t0 + b.beat * BEAT, 0.3); } catch (_) {}
        if (tagBass && i === 0) later(dt + b.beat * BEAT, () => tagSoft(b.pc, -9));
      });
      if (tick) [1, 3, 5, 7].forEach((b) => metVoice(Tone.getContext().rawContext, tickOut(), t0 + b * BEAT, false, "click"));
    }
    // What a part of the session can do. Every wait ends in gate(): pause holds it
    // there, and after ⏭ / ✕ it throws, which unwinds the part cleanly.
    const H = (k) => {
      const ok = () => !over && k === tok;
      const gate = async () => { while (paused && ok()) await new Promise((r) => setTimeout(r, 120)); if (!ok()) throw STOP; };
      const wait = async (sec) => { await sleep(Math.max(0, sec) * 1000); await gate(); };          // musical time (already scaled)
      const rest = (sec) => wait(sec / spd);
      const say = async (text, shown = text) => { orb("speak"); cap(shown); await speak(text); await gate(); orb("idle"); };
      const sayPitch = async (pc, lead, { mode = true, shown } = {}) => {
        const tail = mode ? ` ${L.mode}` : "";
        orb("speak"); cap(shown || `${lead} ${PC[pc]}${tail}`.trim());
        if (pc === 9) { if (lead) await speak(lead); await speak("A."); if (mode) await speak(L.mode); }
        else await speak(`${lead} ${SAY_NOTE[pc]}${tail}.`.trim());
        await gate(); orb("idle");
      };
      const play = async (v, o) => { orb("play"); const p = await piano(); sched(p, v, Tone.now() + 0.08, o); await wait(0.08 + v.beats * BEAT); dark(); orb("idle"); };
      // Slow motion: each note with its PP-MIDI tag under it, its key lighting up.
      const slow = async (v) => { orb("play"); for (const n of v.notes) { light(n.midi); pulse(); playMidi(n.midi, 1.4); tagSoft(n.midi, -13, 1.25); await rest(1.3); } await rest(0.5); dark(); orb("idle"); };
      const anchor = async (m) => { orb("play"); light(m); pulse(); const t = performance.now(); playMidi(m, 1.6); await cueSample(m); await wait(1.5 / spd - (performance.now() - t) / 1000); dark(); orb("idle"); };
      const cleanse = async () => { orb("inner"); cap(""); await cleanser(); await gate(); };
      // Your turn. The mic follows the line from your first sound until you stop (or
      // for a fixed window, in time). No mic: the same quiet, to sing or imagine in.
      const hear = async (v, { waitSec = 10, fixedSec = 0, hint = false } = {}) => {
        orb("listen");
        let r = null, asked = 0, deaf = 0;
        if (hint) help = () => { asked++; deaf = performance.now() + 3200; tagSoft(v.notes[0].midi, -5, 3); pulse(); };   // tap / space: the first note's tag
        if (!hasMic) { await wait(fixedSec || v.end * BEAT * 1.4 + 2 / spd); if (asked) await rest(4); }
        else {
          const got = await captureLine({ maxMs: (fixedSec || waitSec / spd + v.beats * BEAT * 2.5) * 1000, onsetMs: fixedSec ? 0 : (waitSec / spd) * 1000, quietMs: fixedSec ? 0 : 900, minHz: 80, alive: ok, hold: () => performance.now() < deaf,     // deaf while the tag sounds, then the wait starts over
            onLevel: (lv) => { const o = $("#lg-orb"); if (o) o.style.setProperty("--lv", lv.toFixed(2)); } });
          await gate();
          r = got.ok ? PD.lineSung(got.frames, v.notes.map((n) => n.midi)) : null;
        }
        help = null; orb("idle");
        if (r && asked) r.hint = true;
        return r;
      };
      const ask12 = async () => {
        const g = $("#lg-grid"); g.hidden = false; g.querySelectorAll("button").forEach((b) => b.classList.remove("picked"));
        const v = await new Promise((res, rej) => { stopAsk = () => rej(STOP); g.querySelectorAll("button").forEach((b) => (b.onclick = () => res(+b.dataset.v))); });
        stopAsk = null;
        g.querySelectorAll("button").forEach((b) => { b.onclick = null; b.classList.toggle("picked", +b.dataset.v === v); });
        await rest(0.35);
        return v;
      };
      // The record, as cut (raw audio clock, so ⏭ / ✕ stop it).
      const record = async () => {
        if (!rec) return; orb("play");
        const ac = Tone.getContext().rawContext, src = ac.createBufferSource(), g = ac.createGain(), len = rec.end - rec.start;
        g.gain.value = 0.9; src.buffer = rec.buf; src.connect(g); g.connect(ac.destination); src.start(ac.currentTime + 0.05, rec.start, len); recSrc = src;
        await sleep((len + 0.3) * 1000); recSrc = null; await gate(); orb("idle");
      };
      return { wait, rest, say, sayPitch, play, slow, anchor, cleanse, hear, ask12, record };
    };

    const v0 = PD.lineIn(L, plan.mystery), firstPc = pcOf(v0.notes[0].midi), lineSec = v0.end * BEAT;
    const good = (r) => !!r && Math.abs(r.keyCents) <= 50, yes = () => airy(900, 4200);
    const got = (rec, r) => { if (r) Object.assign(rec, { cents: r.keyCents, shapeCents: r.shapeCents, n: r.n }, r.hint ? { hint: true } : {}); };
    const PHASES = {
      arrive: async (h) => {
        await h.rest(0.6);
        await h.say("Close your eyes. Picture a keyboard in front of you.");
        await h.rest(2.2);
        if (!plan.known.length) return;
        await h.say("First, from memory. Find the line in your head.");
        orb("inner"); await h.rest(6);
        await h.say("Sing it. Any key.");
        const r = await h.hear(PD.lineIn(L, 0), { waitSec: 9 });       // read against C, so `semis` is the key it came back in
        if (!r) { log.recall = { sung: false }; return; }
        const pc = ((r.semis % 12) + 12) % 12;
        log.recall = { sung: true, tonicPc: pc, cents: r.keyCents - r.semis * 100, shapeCents: r.shapeCents, n: r.n, known: plan.known.includes(pc) };
        await h.sayPitch(pc, "That was in");
      },
      absorb: async (h) => {
        await h.say(plan.known.length ? "Now listen. A new key." : "Listen.");
        await h.play(v0);
        await h.say("Hear it again, inside.");
        orb("inner"); await h.wait(lineSec * 1.1);
        if (!plan.known.length) {                                      // a new line gets one more pass and one more silence
          await h.play(v0);
          orb("inner"); cap(""); await h.wait(lineSec);
        }
        await h.say("Once more, over the bass.");
        await h.play(v0, { bass: true });
      },
      echo: async (h) => {
        await h.say("Sing it back.");
        const r = await h.hear(v0);
        log.echo = { sung: !!r }; got(log.echo, r);
        if (good(r)) yes();
        await h.rest(0.3);
        await h.play(v0);                                              // the line again, to hold yours against
        if (!r || good(r)) return;
        await h.say("Once more. Match where it sits.");
        const r2 = await h.hear(v0); log.echo.retry = r2 ? r2.keyCents : null;
        if (good(r2)) yes();
        await h.play(v0);
      },
      name: async (h) => {
        await h.say("Open your eyes. Which note does it start on?");
        const a = await h.ask12();
        await h.say(L.mode === "major" ? "And the key?" : L.mode === "minor" ? "And which minor key?" : "And which key is this blues in?");
        const b = await h.ask12();
        log.named = { firstPc, firstResp: a, firstOk: a === firstPc, keyPc: plan.mystery, keyResp: b, keyOk: b === plan.mystery };
        $("#lg-grid").hidden = true;
        await h.sayPitch(firstPc, "It starts on", { mode: false, shown: `It starts on ${PC[firstPc]} ${a === firstPc ? "✓" : `— you said ${PC[a]}`}` });
        await h.anchor(v0.notes[0].midi);
        await h.sayPitch(plan.mystery, "In", { shown: `In ${PC[plan.mystery]} ${L.mode} ${b === plan.mystery ? "✓" : `— you said ${PC[b]}`}` });
      },
      see: async (h) => {
        if (rec) { await h.say("Here it is on the record."); await h.record(); await h.rest(0.8); }
        await h.say("Watch it slowly. Each note with its tag.");
        await h.slow(v0);
        await h.say("Now close your eyes. Play it in your mind. See the keys.");
        orb("inner"); await h.wait(lineSec * 1.2);
        await h.play(v0, { lights: true });
      },
      keys: async (h) => {
        for (const [i, pc] of plan.keys.entries()) {
          const v = PD.lineIn(L, pc), rec = { pc, cents: null }, title = `${PC[pc]} ${L.mode}`;
          log.keys.push(rec);
          await h.cleanse();
          if (i === 0) await h.say(plan.known.length ? "Same shape, new keys. Tap if you need the tag." : "Same shape, new key. See it, hear it, then sing. If you need the tag, tap.");
          await h.sayPitch(pc, i ? "Now" : "");
          let r = await h.hear(v, { waitSec: 12, hint: true });
          got(rec, r);
          if (r && !good(r)) {                                          // the tag only now, as the correction
            if (Math.abs(r.keyCents) <= 150) await h.say(`Close. A little ${r.keyCents < 0 ? "low" : "high"}.`);
            else await h.sayPitch((pc + r.semis + 12) % 12, "That landed in");
            await h.say("It starts here."); await h.anchor(v.notes[0].midi);
            await h.say("Again.");
            r = await h.hear(v, { waitSec: 9, hint: true }); rec.retry = r ? r.keyCents : null;
          }
          if (good(r)) yes();
          await h.rest(0.4);
          cap(title, "each note with its tag"); await h.slow(v);
          cap(title, "sing along"); await h.play(v, { bass: true, lights: true });
        }
      },
      bass: async (h) => {
        await h.say("Last part. The bass calls. You answer with the line.");
        const p = await piano(), two = v0.beats * BEAT;
        let t0 = Tone.now() + 0.1;
        [0, 1, 2, 3].forEach((b) => metVoice(Tone.getContext().rawContext, tickOut(), t0 + b * BEAT, b === 0, "click"));   // one bar in
        t0 += 4 * BEAT;
        for (const pc of shuffle([plan.mystery, ...plan.keys])) {       // three passes per key, in time: call · you · together
          const v = PD.lineIn(L, pc), rec = { pc, cents: null };
          log.bass.push(rec); $(".lang").dataset.key = pc;
          if (t0 < Tone.now() + 0.05) t0 = Tone.now() + 0.1;            // back from a pause
          sched(p, v, t0, { line: false, bass: true, tick: true, tagBass: true });
          sched(p, v, t0 + two, { line: false, bass: true, tick: true });
          sched(p, v, t0 + 2 * two, { bass: true, tick: true, lights: true });
          orb("play"); cap("The bass calls", "listen");
          await h.wait(t0 + two - 0.1 - clock());
          cap("You", "the line, over the bass");
          got(rec, await h.hear(v, { fixedSec: two }));
          orb("play"); cap("Together", "sing along");
          await h.wait(t0 + 3 * two - clock());
          dark(); t0 += 3 * two;
        }
        await h.rest(0.5);
        await h.say(plan.day >= PD.LANG_DAYS ? "That line is yours now." : "That's today's line. Next time, it starts from memory.");
      },
    };

    const onKey = (e) => { if (e.code !== "Space") return; e.preventDefault(); if (e.type === "keydown" && !e.repeat && help) help(); };
    document.addEventListener("keydown", onKey, true); document.addEventListener("keyup", onKey, true);
    $(".lg-orb-wrap").onclick = () => { if (help) help(); };
    $("#lg-x").onclick = () => { over = true; halt(); };
    $("#lg-skip").onclick = () => halt();
    $("#lg-pause").onclick = () => {
      paused = !paused; $("#lg-pause").textContent = paused ? "▶" : "⏸"; $(".lang").classList.toggle("paused", paused);
      if (paused) { c.acc = elapsed(c); c.running = false; } else { c.since = Date.now(); c.running = true; }
    };
    wakeOn();
    for (const [k, label] of STEPS) {
      if (over) break;
      if (cut) { cut = false; await new Promise((r) => setTimeout(r, 220)); if (over) break; }   // let a cancelled sentence clear before the next one
      const my = ++tok;
      root.querySelectorAll(".lg-steps i").forEach((el, i) => { const j = STEPS.findIndex((s) => s[0] === k); el.className = i < j ? "done" : i === j ? "on" : ""; });
      $("#lg-phase").textContent = label;
      try { await PHASES[k](H(my)); } catch (e) { if (e !== STOP) console.error(e); }
    }
    const exited = over;
    over = true; halt(); stopMic(); wakeOff(); document.removeEventListener("keydown", onKey, true); document.removeEventListener("keyup", onKey, true);
    const scored = [...log.keys, ...log.bass].filter((x) => x.cents != null);
    await logJournal("language", { startedAt, activeSec: Math.round(elapsed(c) / 1000), targetSec: 420, lick: L.name, lickId: L.id, lickCycle: plan.cycle, lickDay: plan.day, lickMode: L.mode, record: !!rec, mysteryPc: plan.mystery,
      keyPcs: log.keys.map((x) => x.pc), mic: hasMic, recall: log.recall, echo: log.echo, named: log.named, through: log.keys, bassRound: log.bass,
      n: scored.length || undefined, k: scored.filter((x) => !x.hint && Math.abs(x.cents) <= 50).length, completed: !exited, exited });
    if (exited) return enter();
    const mark = (x) => (x == null ? "–" : Math.abs(x) <= 50 ? "✓" : `${x > 0 ? "+" : "−"}${Math.abs(x)}¢`), tagged = (x) => (x.hint ? " (tag)" : "");
    const row = (a, b) => `<div><b>${a}</b><span>${b}</span></div>`;
    root.innerHTML = `<div class="cal-stage cal-finish">
        <div class="cal-big">🗣️</div>
        <div class="cal-title2">${L.name}</div>
        <div class="cal-say">${L.about}</div>
        <div class="es-lib lg-sum">
          ${log.recall && log.recall.sung ? row("From memory", `it came back in ${PC[log.recall.tonicPc]} ${L.mode}${log.recall.known ? " — a key you've had it in" : ""}`) : ""}
          ${row("Heard in", `${PC[plan.mystery]} ${L.mode}${log.named ? ` · first note ${log.named.firstOk ? "✓" : `✗ (${PC[log.named.firstResp]})`} · key ${log.named.keyOk ? "✓" : `✗ (${PC[log.named.keyResp]})`}` : ""}`)}
          ${log.keys.length ? row("Through the keys", log.keys.map((x) => (hasMic ? `${PC[x.pc]} ${mark(x.cents)}${tagged(x)}${x.retry !== undefined ? ` → ${mark(x.retry)}` : ""}` : PC[x.pc])).join(" · ")) : ""}
          ${log.bass.some((x) => x.cents != null) ? row("Answering the bass", log.bass.map((x) => `${PC[x.pc]} ${mark(x.cents)}`).join(" · ")) : ""}
        </div>
        <div class="cal-hint">${hasMic ? "✓ = your first note landed within a quarter-tone of the key; a number = how far off it started." : "No mic this time, so nothing was scored."} Day ${plan.day} of ${PD.LANG_DAYS} — ${plan.day < PD.LANG_DAYS ? "next time it starts from memory." : "a new line next time."}</div>
        <button class="cal-cta" id="lg-next">▶ Next</button>
      </div>`;
    $("#lg-next").onclick = () => routineNext("language");
  }

  // ===========================================================================
  // 📼 SOLO, BAR BY BAR (Dec 21) — one recorded solo, 1–2 bars a day, at the piano.
  // No tags here: it's time feel. Loop it and play along, slow it down, "your turn" (it
  // plays the bars, then leaves the same space for you), "from the top" to join today's
  // bars onto everything learned so far, and — for files — the left-hand focus (a
  // low-pass, so the comping and its timing come forward). The solo is either his own
  // file (kept on this device only) or a YouTube link, played in YouTube's own embedded
  // player (nothing is downloaded). Where he's got to lives with it (pt-clips, id "solo").
  // ===========================================================================
  let ytApi = null;
  function ytReady() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    return ytApi || (ytApi = new Promise((res, rej) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (prev) { try { prev(); } catch (_) {} } res(window.YT); };
      const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.onerror = () => { ytApi = null; rej(new Error("yt")); };
      document.head.appendChild(s);
      setTimeout(() => { if (!(window.YT && window.YT.Player)) { ytApi = null; rej(new Error("timeout")); } }, 12000);
    }));
  }
  // youtu.be/ID, watch?v=ID, shorts/ID, embed/ID, live/ID (and a t= / start= time)
  function ytLink(s) {
    s = String(s || "").trim();
    const m = s.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/|v\/))([\w-]{11})/) || s.match(/^([\w-]{11})$/);
    if (!m) return null;
    const t = s.match(/[?&#](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(\d+)s?(?:&|$)/);
    return { id: m[1], t: t ? +(t[1] || 0) * 3600 + +(t[2] || 0) * 60 + +t[3] : 0 };
  }
  // One interface over a file (<audio>: pitch kept when slowed, filterable) or a YouTube
  // video (its speeds; its sound can't be filtered). time() is smoothed for YouTube,
  // whose clock only ticks a few times a second.
  async function soloPlayer(src, host) {
    if (src.yt) {
      const YT = await ytReady();
      host.innerHTML = `<div class="so-ytbox"><div id="so-yt"></div></div>`; host.hidden = false;
      let p, onErr = null, lt = -1, lat = 0;
      await new Promise((res, rej) => {
        p = new YT.Player("so-yt", { videoId: src.yt, width: "100%", height: "100%", playerVars: { playsinline: 1, rel: 0, start: Math.floor(src.start || 0) },
          events: { onReady: () => res(), onError: (e) => { if (onErr) onErr(e.data); else rej(new Error("yt" + e.data)); } } });
        setTimeout(() => rej(new Error("timeout")), 15000);
      });
      const playing = () => { try { return p.getPlayerState() === 1; } catch (_) { return false; } };
      return { yt: true, lowpass: null,
        play: () => { p.playVideo(); return Promise.resolve(); }, pause: () => p.pauseVideo(), seek: (t) => { p.seekTo(t, true); lt = t; lat = performance.now(); },
        time: () => { const t = p.getCurrentTime() || 0, now = performance.now(); if (t !== lt) { lt = t; lat = now; } return playing() ? lt + ((now - lat) / 1000) * (p.getPlaybackRate() || 1) : lt; },
        paused: () => !playing(), setRate: (r) => p.setPlaybackRate(r), duration: () => p.getDuration() || 0, title: () => { try { return p.getVideoData().title || ""; } catch (_) { return ""; } },
        rates: () => { try { return (p.getAvailablePlaybackRates() || [1]).filter((r) => r >= 0.25 && r <= 1); } catch (_) { return [0.5, 0.75, 1]; } },
        set onError(f) { onErr = f; }, destroy: () => { try { p.destroy(); } catch (_) {} host.innerHTML = ""; } };
    }
    const url = URL.createObjectURL(src.blob), a = new Audio(url);
    a.preload = "auto"; a.preservesPitch = a.mozPreservesPitch = a.webkitPreservesPitch = true;
    let lp = null;
    try { await Tone.start(); } catch (_) {}
    try { const ac = Tone.getContext().rawContext, n = ac.createMediaElementSource(a); lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 20000; lp.Q.value = 0.5; n.connect(lp); lp.connect(ac.destination); } catch (_) {}
    return { yt: false, lowpass: lp, play: () => a.play(), pause: () => a.pause(), seek: (t) => { a.currentTime = t; }, time: () => a.currentTime, paused: () => a.paused,
      setRate: (r) => { a.playbackRate = r; }, duration: () => a.duration || 0, title: () => "", rates: () => [0.5, 0.6, 0.7, 0.8, 0.9, 1], set onError(f) {},
      destroy: () => { try { a.pause(); } catch (_) {} URL.revokeObjectURL(url); } };
  }

  // ---- listening to a file: beat, bar lines, the note at the playhead (files only;
  // a YouTube player's sound is out of reach, so there he taps the beat instead) ----
  function fftIn(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang), h = len >> 1;
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let k = 0; k < h; k++) {
          const p = i + k, q = p + h, vr = re[q] * cr - im[q] * ci, vi = re[q] * ci + im[q] * cr;
          re[q] = re[p] - vr; im[q] = im[p] - vi; re[p] += vr; im[p] += vi;
          const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
        }
      }
    }
  }
  // Onset strength every 10 ms (rise in high-passed energy) from t0 to t1.
  function onsetEnv(buf, t0, t1) {
    const sr = buf.sampleRate, hop = Math.round(sr * 0.01), ch = Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i));
    const i0 = Math.max(1, Math.floor(t0 * sr)), i1 = Math.min(buf.length, Math.floor(t1 * sr)), n = Math.max(0, Math.floor((i1 - i0) / hop));
    const e = new Float32Array(n), o = new Float32Array(n);
    for (let f = 0; f < n; f++) { let s = 0; for (let i = i0 + f * hop, end = i + hop; i < end; i++) { let d = 0; for (const c of ch) d += c[i] - c[i - 1]; s += d * d; } e[f] = Math.log(1e-9 + s); }
    for (let f = 1; f < n; f++) o[f] = Math.max(0, e[f] - e[f - 1]);
    const m = o.reduce((a, b) => a + b, 0) / (n || 1), sd = Math.sqrt(o.reduce((a, b) => a + (b - m) ** 2, 0) / (n || 1));
    return { t0: i0 / sr, hop: hop / sr, o, mean: m, thr: m + 2 * sd };
  }
  // The beat period: autocorrelation of the onsets (60–300 bpm, leaning to ~150), then
  // refined over 16 beats so the bar grid doesn't drift.
  function beatOf(env) {
    const o = env.o, n = Math.min(o.length, Math.round(60 / env.hop)), x = Float32Array.from(o.subarray(0, n), (v) => v - env.mean);
    const ac = (L) => { let r = 0; for (let i = 0; i + L < n; i++) r += x[i] * x[i + L]; return r / (n - L); };
    let bl = 0, best = -Infinity;
    for (let L = Math.round(0.2 / env.hop); L <= Math.round(1 / env.hop); L++) { const w = Math.exp(-0.5 * (Math.log2((L * env.hop) / 0.4) / 0.8) ** 2), v = ac(L) * w; if (v > best) { best = v; bl = L; } }
    if (!bl) return 0;
    let fine = bl * 16, fb = -Infinity;
    if (fine * 1.5 < n) for (let L = fine - 16; L <= fine + 16; L++) { const v = ac(L); if (v > fb) { fb = v; fine = L; } } else fine = bl * 16;
    return (fine / 16) * env.hop;
  }
  // A bar line onto the strongest onset within ±70 ms (only a clear one).
  function snapT(env, t, w = 0.07) {
    if (!env) return t;
    const f = Math.round((t - env.t0) / env.hop), W = Math.round(w / env.hop);
    let bi = -1, bv = env.thr;
    for (let i = Math.max(1, f - W); i <= Math.min(env.o.length - 1, f + W); i++) if (env.o[i] > bv) { bv = env.o[i]; bi = i; }
    return bi >= 0 ? env.t0 + bi * env.hop : t;
  }
  // The likeliest melody notes (C4–E6) at time t: harmonic sum over an 8192-point spectrum.
  function noteGuess(buf, t) {
    const N = 8192, sr = buf.sampleRate, i0 = Math.max(0, Math.min(buf.length - N, Math.floor(t * sr))), re = new Float64Array(N), im = new Float64Array(N);
    for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < N; i++) re[i] += (d[i0 + i] || 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)); }
    fftIn(re, im);
    const mag = (hz) => { const k = Math.round((hz * N) / sr); let m = 0; for (let j = k - 1; j <= k + 1; j++) if (j > 0 && j < N / 2) m = Math.max(m, Math.hypot(re[j], im[j])); return m; };
    const pcs = new Array(12).fill(0);
    for (let m = 60; m <= 88; m++) { const f = 440 * 2 ** ((m - 69) / 12); const s = Math.log(1 + mag(f)) + 0.6 * Math.log(1 + mag(2 * f)) + 0.4 * Math.log(1 + mag(3 * f)) - 0.5 * Math.log(1 + mag(f / 2)); pcs[m % 12] = Math.max(pcs[m % 12], s); }
    const r = pcs.map((s, pc) => ({ pc, s })).sort((a, b) => b.s - a.s);
    return r[0].s > 0 ? r.slice(0, 2) : [];
  }
  const KEY_OPTS = (sel) => `<option value="">Key: not sure</option>${[0, 1].map((mi) => PC.map((n, pc) => `<option value="${pc}:${mi}"${sel && sel.pc === pc && !!sel.minor === !!mi ? " selected" : ""}>${n} ${mi ? "minor" : "major"}</option>`).join("")).join("")}`;
  const keyOf = (v) => (v ? { pc: +v.split(":")[0], minor: v.split(":")[1] === "1" } : null);

  async function soloSetup(rec) {
    const esc = (t) => String(t).replace(/[<&"]/g, (c) => ({ "<": "&lt;", "&": "&amp;", '"': "&quot;" })[c]);
    let src = rec ? (rec.yt ? { yt: rec.yt, url: rec.url, start: rec.start } : { blob: rec.blob, start: rec.start }) : null, pl = null, busy = 0;
    root.innerHTML = `<div class="cal-stage jr so">
        <div class="cal-top"><button class="cal-x" id="so-x">✕</button><div style="flex:1"></div></div>
        <div class="cal-kicker">📼 Solo, bar by bar</div>
        <div class="cal-say">${rec ? "Change the solo" : "Pick a solo to learn — one or two bars a day, until it's in your hands."}</div>
        <input id="so-url" class="jr-note" style="min-height:0" placeholder="Paste a YouTube link" value="${rec && rec.yt ? esc(rec.url || `https://youtu.be/${rec.yt}`) : ""}">
        <div class="cal-hint">— or —</div>
        <label class="cal-cta ghost-cta ce-file">📂 An audio file<input type="file" accept="audio/*,video/mp4" id="so-in" hidden></label>
        <div class="cal-hint">A file stays on this device only; with a file the app can find the beat and guess notes, and use the left-hand focus. A YouTube link plays in YouTube's own player.</div>
        <div id="so-ed" hidden>
          <div id="so-vid" hidden></div>
          <audio id="so-a" controls preload="auto" hidden style="width:100%"></audio>
          <input id="so-name" class="jr-note" style="min-height:0" placeholder="Which solo? e.g. Wynton Kelly — Freddie Freeloader" value="${rec ? esc(rec.name) : ""}">
          <select id="so-key" class="so-sel">${KEY_OPTS(rec && rec.key)}</select>
          <div class="cal-hint">Play it and tap where the solo starts (bar 1, beat 1).</div>
          <div class="jr-ctl"><button class="cal-cta ghost-cta" id="so-s">⇤ Solo starts here</button><input id="so-st" type="number" step="0.05" min="0" value="${rec ? rec.start : 0}" style="width:5.5rem"></div>
          <button class="cal-cta" id="so-save">✓ ${rec ? "Save" : "Start learning it"}</button>
        </div>
      </div>`;
    const a = $("#so-a"), st = $("#so-st"), nm = $("#so-name");
    const show = async () => {
      const my = ++busy;
      if (pl) { pl.destroy(); pl = null; }
      $("#so-ed").hidden = false;
      if (src.blob) { $("#so-vid").hidden = true; a.hidden = false; if (a.dataset.u) URL.revokeObjectURL(a.dataset.u); a.dataset.u = URL.createObjectURL(src.blob); a.src = a.dataset.u; return; }
      a.hidden = true; try { a.pause(); } catch (_) {}
      try {
        const p = await soloPlayer(src, $("#so-vid")); if (my !== busy) return p.destroy();
        pl = p; pl.onError = () => toast("This video won't play outside YouTube — try another upload of it");
        setTimeout(() => { if (pl === p && !nm.value.trim()) nm.value = p.title(); }, 1500);
      } catch (_) { toast("Couldn't load YouTube — check the link or the connection"); }
    };
    const leave = (fn) => { busy++; if (pl) pl.destroy(); try { a.pause(); } catch (_) {} if (a.dataset.u) URL.revokeObjectURL(a.dataset.u); fn(); };
    $("#so-x").onclick = () => leave(() => (rec ? startSolo() : enter()));
    const fromUrl = () => {
      const y = ytLink($("#so-url").value); if (!y) { if ($("#so-url").value.trim()) toast("That doesn't look like a YouTube link"); return; }
      if (src && src.yt === y.id) return;
      src = { yt: y.id, url: $("#so-url").value.trim(), start: y.t }; st.value = y.t; nm.value = ""; show();
    };
    $("#so-url").onchange = fromUrl; $("#so-url").onpaste = () => setTimeout(fromUrl, 0);
    $("#so-in").onchange = (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      src = { blob: f, start: 0 }; st.value = 0; $("#so-url").value = ""; nm.value = f.name.replace(/\.[^.]+$/, ""); show();
    };
    $("#so-s").onclick = () => { st.value = (src && src.yt ? (pl ? pl.time() : 0) : a.currentTime).toFixed(2); };
    $("#so-save").onclick = async () => {
      if (!src) return toast("Paste a link or pick a file first");
      const name = nm.value.trim() || "My solo", start = Math.max(0, +st.value || 0), key = keyOf($("#so-key").value);
      const same = rec && (src.yt ? rec.yt === src.yt : rec.blob === src.blob);
      const next = same ? { ...rec, name, key, url: src.url || rec.url, ...(Math.abs(start - rec.start) > 0.01 ? { start, syncs: [] } : {}) }
        : { id: "solo", ...(src.yt ? { yt: src.yt, url: src.url } : { blob: src.blob, fileName: src.blob.name || "" }), name, key, start, posBar: 0, days: 0, savedAt: Date.now() };
      try { await CLIPS.put(next); } catch (_) { return toast("Couldn't save it on this device"); }
      leave(() => startSolo());
    };
    if (src) show();
  }

  async function startSolo() {
    abort = false; clearTimers(); run = null;
    const rec = await CLIPS.get("solo");
    if (!rec || !(rec.yt || rec.blob)) return soloSetup(null);
    const today = D.localDate(Date.now()), startedAt = Date.now(), c = clockState(), used = new Set(), keysLog = [];
    let pl = null, buf = null, env = null, over = false, playing = false, stage = "practice", mode = "loop", range = "today", rate = 1, minRate = 1, lh = false, lhOn = false, clickOn = false;
    let loops = 0, gapUntil = 0, gapAt = 0, gapT = 0, seekAt = 0, raf = 0, lastBeat = "", clickG = null, taps = [];
    let a = 0, b = 2;
    root.innerHTML = `<div class="cal-stage jr so"><div id="so-head"></div><div id="so-vid" hidden></div><div id="so-ui"><div class="cal-hint">Loading…</div></div></div>`;
    const save = () => CLIPS.put(rec).catch(() => {});
    const quit = () => { over = true; stop(); endPractice(); stopMic(); document.removeEventListener("keydown", onKey, true); if (pl) pl.destroy(); if (clickG) { try { clickG.disconnect(); } catch (_) {} } };
    // The bar grid: bar 0 = the solo's start, one bar = beat × beats-per-bar; nudges leave
    // "syncs" (bar → time) and the grid runs straight between them, then on from the last.
    const bpb = () => rec.bpb || 4, barLen = () => rec.beat * bpb();
    const syncs = () => [[0, rec.start], ...(rec.syncs || []).filter((s) => s[0] > 0)].sort((x, y) => x[0] - y[0]);
    const barT = (k) => { const S = syncs(); let i = S.length - 1; while (i > 0 && S[i][0] > k) i--; const [k0, t0] = S[i], nx = S[i + 1]; return nx ? t0 + ((k - k0) * (nx[1] - t0)) / (nx[0] - k0) : t0 + (k - k0) * barLen(); };
    const T = (k) => (syncs().some((s) => s[0] === k) ? barT(k) : snapT(env, barT(k)));
    const setSync = (k, t) => { if (k === 0) rec.start = t; else rec.syncs = [...(rec.syncs || []).filter((s) => s[0] !== k), [k, t]].sort((x, y) => x[0] - y[0]); save(); };
    const seg = () => [range === "top" ? T(0) : T(a), T(b)];
    const seek = (t) => { pl.seek(t); seekAt = performance.now(); };
    const head = () => {
      $("#so-head").innerHTML = `<div class="cal-top"><button class="cal-x" id="jr-x">✕</button><div style="flex:1"></div><div class="cal-step" id="jr-clock">${fmt(elapsed(c))}</div></div>
        <div class="cal-kicker">📼 Solo, bar by bar · day ${(rec.days || 0) + 1}</div>
        <div class="cal-title2">${String(rec.name).replace(/</g, "&lt;")}</div>
        <div class="cal-hint">${rec.beat && rec.posBar ? `${rec.posBar} bar${rec.posBar === 1 ? "" : "s"} learned` : "Starting at bar 1"}${rec.key ? ` · ${PC[rec.key.pc]} ${rec.key.minor ? "minor" : "major"}` : ""} · <a href="#" id="so-edit">change solo</a></div>`;
      $("#jr-x").onclick = () => finish("exit");
      $("#so-edit").onclick = (e) => { e.preventDefault(); quit(); soloSetup(rec); };
    };
    head();
    try { pl = await soloPlayer(rec, $("#so-vid")); }
    catch (_) { $("#so-ui").innerHTML = `<div class="cal-say">Couldn't load ${rec.yt ? "the YouTube video" : "the file"}.</div><div class="cal-hint">${rec.yt ? "Check the connection, or " : ""}<a href="#" id="so-ch">change the solo</a>.</div><div class="jr-ctl"><button class="cal-cta ghost-cta" id="jr-skip">⏭ Skip</button></div>`; $("#so-ch").onclick = (e) => { e.preventDefault(); quit(); soloSetup(rec); }; $("#jr-skip").onclick = () => finish("skip"); return; }
    pl.onError = () => toast("This video won't play outside YouTube — change the solo to another upload");
    if (rec.blob) { $("#so-ui").innerHTML = `<div class="cal-hint">Listening to the recording…</div>`; buf = await clipBuffer(rec); if (buf) env = onsetEnv(buf, rec.start, Math.min(buf.duration, rec.start + 900)); }
    const RATES = pl.rates(); if (!RATES.includes(1)) RATES.push(1);
    wakeOn();

    // A soft click on the bar grid (accent on 1), from the media clock — in the your-turn
    // gap it keeps counting, so the space is in time.
    const clickAt = (t, now) => {
      if (!rec.beat || t < rec.start - 0.02) return;
      let k = Math.max(0, Math.floor((t - rec.start) / barLen()));
      while (k > 0 && barT(k) > t) k--; while (barT(k + 1) <= t) k++;
      const id = `${k}:${Math.floor((t - barT(k)) / ((barT(k + 1) - barT(k)) / bpb()))}`;
      if (id === lastBeat) return; lastBeat = id;
      if (now - seekAt < 120) return;
      const ac = Tone.getContext().rawContext; if (!clickG) { clickG = ac.createGain(); clickG.gain.value = 0.55; clickG.connect(ac.destination); }
      metVoice(ac, clickG, ac.currentTime + 0.005, id.endsWith(":0"), "click");
    };
    function stop() { playing = false; gapUntil = 0; cancelAnimationFrame(raf); try { pl && pl.pause(); } catch (_) {} const p = $("#so-play"), y = $("#so-turn"), g = $("#so-chk"), o = $("#so-orig"); if (p) p.textContent = "▶ Play"; if (y) y.hidden = true; if (g) g.textContent = "▶ Play from bar 1"; if (o) o.textContent = "▶ The original again"; }
    const tick = () => {
      if (!playing) return;
      const now = performance.now();
      if (gapUntil && now >= gapUntil) { gapUntil = 0; const y = $("#so-turn"); if (y) y.hidden = true; seek(seg()[0]); pl.play().catch(() => {}); }
      const t = gapUntil ? gapT + ((now - gapAt) / 1000) * rate : pl.time();
      if (stage !== "grid" && !gapUntil && now - seekAt > 400) {
        const [s0, s1] = seg();
        if (t >= s1 - 0.012 || t < s0 - 0.25) {
          loops++; const n = $("#so-n"); if (n) n.textContent = `${loops} time${loops === 1 ? "" : "s"} through`;
          if (mode === "answer" && stage === "practice") { pl.pause(); gapAt = now; gapT = s1; gapUntil = now + ((s1 - s0) / rate) * 1000; const y = $("#so-turn"); if (y) y.hidden = false; }
          else seek(s0);
        }
      }
      if (stage === "grid" || (clickOn && stage === "practice")) clickAt(t, now);
      raf = requestAnimationFrame(tick);
    };
    const go = (t0, btn, label) => {
      pl.setRate(stage === "grid" ? 1 : rate); seek(t0); playing = true; lastBeat = "";
      pl.play().then(() => { const el = $(btn); if (el) el.textContent = label; tick(); }).catch(() => { playing = false; toast("Couldn't play it"); });
    };
    const play = () => { if (playing) return stop(); used.add(`${mode}@${Math.round(rate * 100)}`); go(seg()[0], "#so-play", "⏸ Stop"); };

    // ---- 1. the bars: found (file) or tapped (YouTube), checked against a click ----
    const grid = () => {
      stage = "grid"; stop(); taps = [];
      const before = rec.beat;
      if (!rec.beat && env) rec.beat = beatOf(env) || 0;
      const draw = () => {
        $("#so-ui").innerHTML = `<div class="cal-say">Line up the bars</div>
          <div class="cal-hint">${env ? "I found the beat in the recording. " : ""}Play it from bar 1${env ? "" : " and tap along on the beat — 8 taps or more (the button or space)"}. Does the click sit on the beat, and the loud one on beat 1?</div>
          <div class="so-bpm" id="so-bpm">${rec.beat ? `${Math.round(60 / rec.beat)} bpm · ${bpb()}/4` : "— bpm"}</div>
          <div class="jr-ctl"><button class="cal-cta" id="so-chk">${playing ? "⏸ Stop" : "▶ Play from bar 1"}</button><button class="cal-cta ghost-cta" id="so-tap">👆 Tap the beat</button></div>
          <div class="so-row"><span>Fix</span><button data-x="0.5">2× faster</button><button data-x="2">2× slower</button><button data-bpb="4" class="${bpb() === 4 ? "on" : ""}">4/4</button><button data-bpb="3" class="${bpb() === 3 ? "on" : ""}">3/4</button></div>
          <div class="cal-hint">Beat 1 is off? Change where the solo starts (change solo → ⇤).</div>
          <button class="cal-cta" id="so-gok"${rec.beat ? "" : " disabled"}>✓ The bars line up</button>`;
        $("#so-chk").onclick = () => (playing ? stop() : go(rec.start, "#so-chk", "⏸ Stop"));
        $("#so-tap").onclick = tap;
        root.querySelectorAll("[data-x]").forEach((x) => (x.onclick = () => { if (rec.beat) { rec.beat *= +x.dataset.x; draw(); } }));
        root.querySelectorAll("[data-bpb]").forEach((x) => (x.onclick = () => { rec.bpb = +x.dataset.bpb; draw(); }));
        $("#so-gok").onclick = () => {
          if (Math.abs((before || 0) - rec.beat) > 1e-6) rec.syncs = [];
          if (rec.posBar == null) rec.posBar = rec.pos != null ? Math.max(0, Math.round((rec.pos - rec.start) / barLen())) : 0;
          save(); stop(); a = rec.posBar; b = a + (rec.lastLen || 2); practice();
        };
      };
      const tap = () => {
        if (!playing) go(rec.start, "#so-chk", "⏸ Stop");
        else {
          taps.push(pl.time()); const d = taps.slice(1).map((t, i) => t - taps[i]).filter((x) => x > 0.15 && x < 2).slice(-12);
          if (d.length >= 3) { const m = [...d].sort((x, y) => x - y)[d.length >> 1]; rec.beat = m; const el = $("#so-bpm"); if (el) el.textContent = `${Math.round(60 / m)} bpm · ${bpb()}/4`; $("#so-gok").disabled = false; }
        }
      };
      grid.tap = tap;
      draw();
    };

    // ---- 2. today's bars: loop / your turn, speed, from the top, click, crutches ----
    const practice = () => {
      stage = "practice"; head();
      const keep = () => { rec.today = { date: today, a, b }; save(); };
      const n = b - a, len = T(b) - T(a);
      $("#so-ui").innerHTML = `<div class="cal-say">Bar${n > 1 ? "s" : ""} ${a + 1}${n > 1 ? `–${b}` : ""} <span class="so-len">${secs(T(a))} → ${secs(T(b))} · ${len.toFixed(1)} s</span></div>
          <div class="so-row so-bars"><button id="so-prev"${a ? "" : " disabled"}>⇠ back</button><button id="so-less"${n > 1 ? "" : " disabled"}>− bar</button><button id="so-more">＋ bar</button><button id="so-next">next ⇢</button></div>
          <div class="so-nudge"><span>bar ${a + 1}</span><button data-n="a,-0.03">◀</button><button data-n="a,0.03">▶</button><span>bar ${b + 1}</span><button data-n="b,-0.03">◀</button><button data-n="b,0.03">▶</button><button id="so-grid">beat…</button></div>
          <button class="cal-cta so-play" id="so-play">${playing ? "⏸ Stop" : "▶ Play"}</button>
          <div class="so-turn" id="so-turn" hidden>🎹 Your turn</div>
          <div class="cal-hint" id="so-n">${loops ? `${loops} times through` : "space = play / stop"}</div>
          <div class="so-row"><span>Mode</span>${[["loop", "🔁 Loop · play along"], ["answer", "↔ Your turn"]].map(([k, t]) => `<button data-mode="${k}" class="${mode === k ? "on" : ""}">${t}</button>`).join("")}</div>
          <div class="so-row"><span>Speed %</span>${RATES.map((r) => `<button data-rate="${r}" class="${rate === r ? "on" : ""}">${Math.round(r * 100)}</button>`).join("")}</div>
          <div class="so-row"><span>Play</span>${[["today", "These bars"], ["top", "From the top"]].map(([k, t]) => `<button data-range="${k}" class="${range === k ? "on" : ""}"${k === "top" && !a ? " disabled" : ""}>${t}</button>`).join("")}<button id="so-clk" class="${clickOn ? "on" : ""}">🥁 Click</button>${pl.lowpass ? `<button id="so-lh" class="${lhOn ? "on" : ""}">🎚 Left hand</button>` : ""}</div>
          <div class="so-row"><span>Stuck?</span><button id="so-hum">🎤 What note is that?</button>${buf ? `<button id="so-guess">🎯 Guess the note here</button>` : ""}</div>
          <div class="cal-hint so-crutch" id="so-crutch"></div>
          <div class="cal-hint so-tips">Slow first, until every note sits; then up the speed. Copy where each note lands, how long it rings, how hard. Left hand: where the comping lands and how long each chord lasts, against the line. Then stop it and play the bars with no recording.</div>
          <div class="jr-ctl"><button class="cal-cta" id="so-got">✓ Got these bars</button><button class="cal-cta ghost-cta" id="so-again">↻ Again tomorrow</button></div>
          <div class="cal-hint">Got them = take them into two other keys; the next bars are tomorrow</div>
          <div class="jr-ctl"><button class="cal-cta ghost-cta" id="jr-skip">⏭ Skip</button></div>`;
      const re = () => { const was = playing; stop(); keep(); practice(); if (was) play(); };
      $("#jr-skip").onclick = () => finish("skip");
      $("#so-prev").onclick = () => { const m = b - a; a = Math.max(0, a - m); b = a + m; re(); };
      $("#so-next").onclick = () => { const m = b - a; a = b; b = a + m; re(); };
      $("#so-more").onclick = () => { b++; re(); };
      $("#so-less").onclick = () => { if (b - a > 1) b--; re(); };
      root.querySelectorAll("[data-n]").forEach((x) => (x.onclick = () => { const [k, d] = x.dataset.n.split(","), bar = k === "a" ? a : b; setSync(bar, T(bar) + +d); re(); }));
      $("#so-grid").onclick = () => grid();
      $("#so-play").onclick = play;
      root.querySelectorAll("[data-mode]").forEach((x) => (x.onclick = () => { mode = x.dataset.mode; re(); }));
      root.querySelectorAll("[data-rate]").forEach((x) => (x.onclick = () => { rate = +x.dataset.rate; minRate = Math.min(minRate, rate); pl.setRate(rate); if (playing) used.add(`${mode}@${Math.round(rate * 100)}`); root.querySelectorAll("[data-rate]").forEach((y) => y.classList.toggle("on", y === x)); }));
      root.querySelectorAll("[data-range]").forEach((x) => (x.onclick = () => { range = x.dataset.range; re(); }));
      $("#so-clk").onclick = () => { clickOn = !clickOn; $("#so-clk").classList.toggle("on", clickOn); };
      const lhb = $("#so-lh"); if (lhb) lhb.onclick = () => { lhOn = !lhOn; if (lhOn) lh = true; pl.lowpass.frequency.value = lhOn ? 650 : 20000; lhb.classList.toggle("on", lhOn); };
      // the crutch: name a note, with its PP-MIDI tag
      const tagBtns = (pcs) => pcs.map((pc) => `<button data-tag="${pc}">🎧 ${PC[pc]}</button>`).join(" ");
      const wireTags = () => root.querySelectorAll("[data-tag]").forEach((x) => (x.onclick = async () => { try { await ctx.ensureSampleBank(); } catch (_) {} playMidi(60 + +x.dataset.tag, 1.2); await cueSample(+x.dataset.tag); }));
      $("#so-hum").onclick = async () => {
        stop(); const box = $("#so-crutch"); box.textContent = "🎤 Sing or hum the note you hear…";
        const r = await captureSung(1800); if (over) return;
        if (!r.ok) { box.textContent = r.reason === "no-mic" ? "No mic here." : "Didn't catch it — again, a bit louder."; return; }
        const pc = pcOf(Math.round(r.midi)); box.innerHTML = `You sang <b>${PC[pc]}</b> ${tagBtns([pc])}`; wireTags(); root.querySelector("[data-tag]").click();
      };
      if (buf) $("#so-guess").onclick = () => {
        const t = pl.time(); stop(); const g = noteGuess(buf, t + 0.03), box = $("#so-crutch");
        if (!g.length) { box.textContent = "Nothing clear there — move a little and try again."; return; }
        box.innerHTML = `At ${secs(t)}: probably <b>${PC[g[0].pc]}</b>${g[1] ? ` (or ${PC[g[1].pc]})` : ""} ${tagBtns(g.map((x) => x.pc))}`; wireTags();
      };
      $("#so-got").onclick = () => keys();
      $("#so-again").onclick = () => finish("again");
    };

    // ---- 3. the same bars in two other keys (the week's key first), away from the recording ----
    const KEY_HOPS = [6, 3, 9, 1];
    const keys = () => {
      stage = "keys"; stop();
      const k = rec.key, kw = KW(), home = k && kw ? (k.minor ? kw.minorPc : kw.pc) : null;
      const tg = k ? [...new Set([home, ...KEY_HOPS.map((h) => (k.pc + h) % 12)])].filter((x) => x != null && x !== k.pc).slice(0, 2) : null;
      const row = (id, label, tag) => `<div class="so-key"><b>${label}</b>${tag != null ? `<button data-tag="${tag}">🎧 ${PC[tag]}'s tag</button>` : ""}<label><input type="checkbox" data-kd="${id}"> played it</label></div>`;
      $("#so-ui").innerHTML = `<div class="cal-say">Now bar${b - a > 1 ? `s ${a + 1}–${b}` : ` ${a + 1}`} in other keys</div>
          <div class="cal-hint">Away from the recording: hear it in your head in the new key first, then play it — same feel, same left hand. Stuck? The tag gives you the new home note.</div>
          ${tg ? tg.map((pc) => row(pc, `${PC[pc]} ${k.minor ? "minor" : "major"}${pc === home ? " · key of the week" : ""}`, pc)).join("")
            : `${row("m3", "Up a minor 3rd")}${row("tt", "A tritone away")}<div class="cal-hint">Set the solo's key to get named keys and their tags: <select id="so-kset" class="so-sel">${KEY_OPTS(null)}</select></div>`}
          <div class="jr-ctl"><button class="cal-cta ghost-cta" id="so-orig">▶ The original again</button></div>
          <div class="jr-ctl"><button class="cal-cta" id="so-kdone">✓ Done</button><button class="cal-cta ghost-cta" id="so-kskip">Not today</button></div>`;
      root.querySelectorAll("[data-tag]").forEach((x) => (x.onclick = async () => { try { await ctx.ensureSampleBank(); } catch (_) {} await cueSample(+x.dataset.tag); }));
      const ks = $("#so-kset"); if (ks) ks.onchange = () => { rec.key = keyOf(ks.value); save(); head(); keys(); };
      $("#so-orig").onclick = () => (playing ? stop() : go(T(a), "#so-orig", "⏸ Stop"));
      const fin = (did) => { root.querySelectorAll("[data-kd]").forEach((x) => keysLog.push({ key: isNaN(+x.dataset.kd) ? x.dataset.kd : +x.dataset.kd, played: x.checked })); finish("got", did); };
      $("#so-kdone").onclick = () => fin(true); $("#so-kskip").onclick = () => fin(false);
    };

    async function finish(how, keysDone = false) {
      if (over) return; quit(); savingUI();
      const sec = Math.round(elapsed(c) / 1000), got = how === "got" && !!rec.beat;
      const next = { ...rec, today: null };
      if (got) { next.posBar = b; next.lastLen = b - a; next.days = (rec.days || 0) + 1; }
      else if (rec.beat) next.today = { date: today, a, b };
      try { await CLIPS.put(next); } catch (_) {}
      try { await logJournal("solo", { startedAt, activeSec: sec, targetSec: 600, solo: rec.name, source: rec.yt ? "youtube" : "file", ...(rec.yt ? { yt: rec.yt } : {}),
        bars: rec.beat ? [a + 1, b] : null, fromSec: rec.beat ? Math.round(T(a) * 100) / 100 : null, toSec: rec.beat ? Math.round(T(b) * 100) / 100 : null, bpm: rec.beat ? Math.round(60 / rec.beat) : null,
        barsLearned: got ? b : rec.posBar || 0, got, loops, minRate, ways: [...used], lh, click: clickOn, keysDone, keys: keysLog,
        ...(how === "got" || how === "again" ? { completed: true, skipped: false, exited: false } : ended(how, sec >= 60)) }); } catch (_) {}
      return how === "exit" ? enter() : routineNext("solo");
    }
    const onKey = (e) => {
      if (e.code !== "Space" || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || "")) return;
      e.preventDefault(); if (stage === "grid") grid.tap(); else if (stage === "practice") play();
    };
    document.addEventListener("keydown", onKey, true);
    if (rec.today && rec.today.date === today && rec.today.b != null) { a = rec.today.a; b = rec.today.b; }
    else if (rec.beat) { a = rec.posBar || 0; b = a + (rec.lastLen || 2); }
    if (!rec.beat) grid(); else practice();
    practiceTimer = setInterval(() => { const el = $("#jr-clock"); if (el) el.textContent = fmt(elapsed(c)); }, 1000);
  }

  // Libraries of things practised over several sessions (songs, jazz tunes, misc
  // tasks): name, sessions, minutes, last date, ⭐ mastered. `field` is the name's
  // key in the journal entry (song / tune / task), with `<field>Key` normalized.
  const songKey = (t) => (t || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  function practiceLibrary(sessions, item, field) {
    const m = new Map();
    sessions.filter((x) => D.kindOf(x) === "journal" && x.item === item && x[field] && !x.skipped).sort((a, b) => a.startedAt - b.startedAt).forEach((x) => {
      const k = x[`${field}Key`] || songKey(x[field]), e = m.get(k) || { key: k, name: x[field], sessions: 0, sec: 0, mastered: false, last: 0, minutes: null };
      e.name = x[field]; e.sessions++; e.sec += practSec(x); e.last = Math.max(e.last, x.startedAt); if (x.targetSec) e.minutes = Math.round(x.targetSec / 60);
      if (x.mastered) e.mastered = true; else if (x.mastered === false && x.unmastered) e.mastered = false;
      m.set(k, e);
    });
    return [...m.values()].sort((a, b) => b.last - a.last);
  }
  const songLibrary = (sessions) => practiceLibrary(sessions, "earsong", "song").map((e) => ({ ...e, song: e.name }));
  // One picker for all three: type a name or pick a past one (with its sessions),
  // optional idea chips / option chips / duration chips, then the countdown.
  async function startPicker(cfg) {
    abort = false; clearTimers(); run = null;
    const lib = practiceLibrary((await D.allData()).sessions, cfg.item, cfg.field), open = lib.filter((x) => !x.mastered), done = lib.filter((x) => x.mastered);
    if (cfg.suggest) { const have = new Set(lib.map((x) => x.key)); cfg.suggest = cfg.suggest.filter((x) => !have.has(songKey(x))).slice(0, cfg.suggestMax || 99); }
    const when = (t) => new Date(t).toLocaleDateString([], { month: "short", day: "numeric" });
    const esc = (t) => t.replace(/</g, "&lt;"), q = (t) => t.replace(/"/g, "&quot;");
    let minutes = cfg.minutes, opt = null;
    const row = (x) => `<button class="es-song${x.mastered ? " mastered" : ""}" data-song="${q(x.name)}" data-min="${x.minutes || ""}"><b>${esc(x.name)}</b><span>${x.mastered ? "⭐ mastered · " : ""}${x.sessions} ${cfg.goal ? (x.sessions === 1 ? "session" : "sessions") : x.sessions === 1 ? "time" : "times"}${cfg.goal && !x.mastered ? (x.sessions >= 3 ? " · ready to call it?" : ` ${cfg.goal}`) : ""}${x.minutes && cfg.durations ? ` · ${x.minutes} min` : ""} · last ${when(x.last)}</span></button>`;
    root.innerHTML = `<div class="cal-stage jr">
        <div class="cal-top"><button class="cal-x" id="es-x">✕</button><div style="flex:1"></div></div>
        <div class="cal-kicker">${cfg.icon} ${cfg.title}</div>
        <div class="cal-say">${cfg.say}</div>
        <input id="es-in" class="es-in" type="text" autocomplete="off" placeholder="${cfg.placeholder}">
        ${KW() ? `<div class="kw-banner">🔑 ${KW().tonic} major${cfg.keyTip ? ` — ${cfg.keyTip}` : ""}</div>` : ""}
        ${cfg.suggest && cfg.suggest.length ? `<div class="es-ideas es-sug">${cfg.suggestLabel || "Suggestions"}: ${cfg.suggest.map((x) => `<button data-fill="${x.replace(/"/g, "&quot;")}">${x}</button>`).join("")}</div>` : ""}
        ${cfg.ideas ? `<div class="es-ideas">Ideas: ${cfg.ideas.map((a) => `<button data-artist="${a}">${a}</button>`).join("")}</div>` : ""}
        ${cfg.options ? `<div class="es-ideas es-opts">${cfg.options.label}: ${cfg.options.list.map((o) => `<button data-opt="${o}">${o}</button>`).join("")}</div>` : ""}
        ${cfg.durations ? `<div class="es-ideas es-dur">Time: ${cfg.durations.map((m) => `<button data-dur="${m}"${m === minutes ? ' class="on"' : ""}>${m} min</button>`).join("")}</div>` : ""}
        ${open.length ? `<div class="cal-sec" style="margin:1rem 0 0.4rem">${cfg.libLabel}</div>${open.map(row).join("")}` : ""}
        ${done.length ? `<details class="es-done"><summary>⭐ Mastered (${done.length})</summary>${done.map(row).join("")}</details>` : ""}
        <button class="cal-cta" id="es-go" disabled>▶ Start ${minutes} min</button>
        <button class="cal-cta ghost-cta" id="es-skip">⏭ Skip today</button>
      </div>`;
    const inp = $("#es-in"), go = $("#es-go");
    const sync = () => { go.disabled = !inp.value.trim(); go.textContent = `▶ Start ${minutes} min`; root.querySelectorAll(".es-song").forEach((b) => b.classList.toggle("sel", songKey(b.dataset.song) === songKey(inp.value))); root.querySelectorAll("[data-dur]").forEach((b) => b.classList.toggle("on", +b.dataset.dur === minutes)); };
    inp.oninput = sync;
    root.querySelectorAll("[data-artist]").forEach((b) => (b.onclick = () => { if (cfg.ideaFill) inp.value = b.dataset.artist; else { inp.value = ` — ${b.dataset.artist}`; inp.focus(); try { inp.setSelectionRange(0, 0); } catch (_) {} } sync(); }));
    root.querySelectorAll("[data-fill]").forEach((b) => (b.onclick = () => { inp.value = b.dataset.fill; sync(); }));
    root.querySelectorAll("[data-opt]").forEach((b) => (b.onclick = () => { opt = b.dataset.opt; root.querySelectorAll("[data-opt]").forEach((x) => x.classList.toggle("on", x === b)); }));
    root.querySelectorAll("[data-dur]").forEach((b) => (b.onclick = () => { minutes = +b.dataset.dur; sync(); }));
    root.querySelectorAll(".es-song").forEach((b) => (b.onclick = () => { inp.value = b.dataset.song; if (cfg.durations && +b.dataset.min) minutes = +b.dataset.min; sync(); }));
    $("#es-x").onclick = () => enter();
    $("#es-skip").onclick = () => skipStep(cfg.item);
    go.onclick = () => {
      const name = inp.value.trim().replace(/^—\s*/, ""); if (!name) return;
      const prev = lib.find((x) => x.key === songKey(name)), n = (prev ? prev.sessions : 0) + 1, F = cfg.field;
      startCountdown({ item: cfg.item, icon: cfg.icon, title: cfg.title, minutes, metKey: cfg.metKey, metOn: cfg.metOn, notePh: cfg.notePh, keyTip: cfg.keyTip,
        top: `<div class="es-now"><b>${esc(name)}</b><span>${cfg.goal ? `session ${n}${prev && prev.mastered ? " · ⭐ already mastered" : ` ${cfg.goal}`}` : `time #${n}`}${opt ? ` · ${opt}` : ""}</span></div>${cfg.reminders ? `<div class="es-rem">${cfg.reminders.map(([id, t]) => `<label><input type="checkbox" id="${id}"> ${t}</label>`).join("")}</div>` : ""}`,
        bottom: cfg.masterable ? `<label class="es-mast"><input type="checkbox" id="es-mast" ${prev && prev.mastered ? "checked" : ""}> ⭐ I've got it — mark mastered</label>` : "",
        logExtra: () => {
          const m = !!($("#es-mast") || {}).checked, out = { [F]: name, [`${F}Key`]: songKey(name), [`${F}Session`]: n };
          if (cfg.masterable) Object.assign(out, { mastered: m, unmastered: !!(prev && prev.mastered && !m) });
          if (cfg.options) out[cfg.options.field] = opt;
          (cfg.reminders || []).forEach(([id, , field]) => { out[field] = !!($(`#${id}`) || {}).checked; });
          return out;
        } });
    };
  }
  // 🎧 Learn a song by ear (non-jazz), 20 minutes; aim 2–3 sessions per song or ⭐ mastered.
  const SONG_IDEAS = ["Elton John", "Stevie Wonder", "Tame Impala", "Mac DeMarco", "Pink Floyd"];
  const startEarSong = () => { const kw = KW(), sug = kw ? PD.popInKey(kw) : []; return startPicker({ item: "earsong", field: "song", icon: "🎧", title: "Learn a pop song by ear", say: "Non-jazz. 20 minutes. What are you learning?",
    placeholder: "Song — Artist", ideas: SONG_IDEAS, libLabel: "Keep working on", goal: "of ~2–3", masterable: true, minutes: 20,
    suggest: sug.map((x) => `${x.title} — ${x.artist}`), suggestLabel: kw ? `In ${kw.tonic} major / ${kw.minor} (keys from memory — check)` : "",
    keyTip: kw && !sug.length ? `no song on the list is in ${kw.tonic} — learn any song, then play it in ${kw.tonic}` : "",
    notePh: "Notes (optional) — sections, key, chords, what you figured out" }); };
  // 🎷 Learn a jazz tune — from a transcription and/or by ear — with guide tones and
  // the right Alan scales through the whole tune (both ticked off and logged).
  const startJazzTune = () => startPicker({ item: "jazztune", field: "tune", icon: "🎷", title: "Learn a jazz tune", keyTip: "learn it, then play it in this key too", say: "Which tune? From a transcription, by ear, or both.",
    placeholder: "Tune (e.g. Stella by Starlight)", suggest: [...PD.TUNES_LEARN, ...PD.TUNES_KINDA], suggestMax: 6, suggestLabel: "From your list (need to learn → kinda know)", options: { label: "How", field: "method", list: ["Transcription", "By ear", "Both"] }, libLabel: "Keep working on", goal: "of ~2–3", masterable: true, minutes: 20,
    reminders: [["jt-gt", "🎯 Guide tones (3rds &amp; 7ths) through the whole tune", "guideTones"], ["jt-as", "🎼 The right Alan scales through every chord", "alanScales"]],
    notePh: "Notes (optional) — sections, changes, licks, what's still shaky" });
  // 🧩 Misc: anything, your time (5–45 min), metronome available; past tasks pop up with how often.
  // ✍️ Transcribe language over rhythm changes or blues (you pick each day), 30 min.
  const startTranscribe = () => startPicker({ item: "transcribe", field: "source", icon: "✍️", title: "Transcribe language", keyTip: "play one lick you take in this key too", say: "Over rhythm changes or blues — whose solo?",
    placeholder: "e.g. Sonny Stitt — The Eternal Triangle", options: { label: "Over", field: "form", list: ["Rhythm changes", "Blues"] }, libLabel: "Before", minutes: 30,
    notePh: "Notes (optional) — licks, bars, where they sit" });
  // 📗 Bill Evans Omnibook: try it by ear first, then check with the book.
  const startEvans = () => startPicker({ item: "evans", field: "tune", icon: "📗", title: "Bill Evans Omnibook", keyTip: "then play a chorus of it in this key", say: "Which tune? By ear first, then check with the book.",
    placeholder: "e.g. Waltz for Debby", libLabel: "Keep working on", goal: "of ~2–3", masterable: true, minutes: 20,
    reminders: [["ev-ear", "👂 By ear first — no book", "byEar"], ["ev-chk", "📗 Then check it against the Omnibook", "checked"]],
    notePh: "Notes (optional) — what you heard right, what the book showed" });
  // 🖋️ Write a tune: a blues or anything — just dedicated time.
  const startCompose = () => startPicker({ item: "compose", field: "piece", icon: "🖋️", title: "Write a tune", say: "A blues, a contrafact, anything. Name it (a working title is fine).",
    placeholder: KW() ? `e.g. Blues in ${KW().tonic}` : "e.g. Blues in F", ideas: ["Blues", "Rhythm changes contrafact", "Ballad", "Waltz", "Pop song"], ideaFill: true, libLabel: "Keep writing", goal: "of ~2–3", masterable: true, minutes: 20,
    keyTip: "write it in this key", notePh: "Notes (optional) — form, idea, what's next" });
  // 📖 Open Studio etude (Dec 21): one of his Open Studio piano etudes, kept in a library until mastered.
  const startEtude = () => startPicker({ item: "etude", field: "etude", icon: "📖", title: "Open Studio etude",
    say: `An etude from your <a href="https://www.openstudiojazz.com/" target="_blank" rel="noopener">Open Studio</a> courses. Name it — course and etude — or carry on with one below.`,
    placeholder: "e.g. course · etude name", libLabel: "Keep going", goal: "until it's clean at tempo", masterable: true, minutes: 15,
    keyTip: "once it's solid, take a phrase of it into this key", notePh: "Notes (optional) — bars, tempo, what's hard" });
  // 🔁 Revisit something old: a childhood classical piece, an old transcription into a new key…
  const startRevisit = () => startPicker({ item: "revisit", field: "piece", icon: "🔁", title: "Revisit something old", say: "Relearn something you used to play, or take an old transcription to a new key.",
    placeholder: "e.g. Bach Invention 8 · my Kelly transcription", ideas: ["Classical piece I played as a kid", "Old transcription → new key", "A song I learned by ear"], ideaFill: true, libLabel: "Before", minutes: 30,
    keyTip: "take it into this key", notePh: "Notes (optional)" });
  // ⛪ Bach chorale (bach-chorales.com): the next one in the key of the week (major, then
  // relative minor; Riemenschneider order), "↻ another", or redo one from before.
  async function startChorale() {
    abort = false; clearTimers(); run = null;
    const S = (await D.allData()).sessions, lib = practiceLibrary(S, "chorale", "chorale"), done = new Set(lib.map((x) => x.key));
    const kw = KW(); let skip = 0, cur = null;
    const pick2 = () => { cur = PD.nextChorale(new Set(S.filter((x) => x.item === "chorale" && x.bwv).map((x) => x.bwv)), kw, skip); };
    pick2();
    // Two days per chorale: yesterday's (if not marked learned and only one day in) comes back as day 2.
    const CH = S.filter((x) => x.item === "chorale" && x.bwv && !x.skipped).sort((a, b) => a.startedAt - b.startedAt), last = CH.at(-1);
    const lastDays = last ? new Set(CH.filter((x) => x.bwv === last.bwv).map(dayOf)).size : 0;
    let day2 = last && !last.mastered && lastDays < 2 && dayOf(last) !== D.localDate(Date.now()) ? PD.CHORALES.find((c) => c.bwv === last.bwv) : null;
    if (day2) cur = day2;
    const draw = () => {
      root.innerHTML = `<div class="cal-stage jr">
          <div class="cal-top"><button class="cal-x" id="es-x">✕</button><div style="flex:1"></div></div>
          <div class="cal-kicker">⛪ Bach chorale${day2 && cur === day2 ? " · day 2 of 2" : ""}</div>
          ${kw ? `<div class="kw-banner">🔑 ${kw.label}</div>` : ""}
          ${cur ? `<div class="ch-card"><b>BWV ${cur.bwv}</b><span>${cur.title}</span><i>${cur.key} ${cur.minor ? "minor" : "major"}${cur.r ? ` · Riemenschneider ${cur.r}` : ""}</i>
            <a href="${cur.href}" target="_blank" rel="noopener" id="ch-open">Open the score ↗</a></div>
            ${kw && !(cur.minor ? cur.pc === kw.minorPc : cur.pc === kw.pc) ? `<div class="cal-hint">No more chorales in ${kw.tonic} major / ${kw.minor} — this one's in another key: learn it, then play it in ${kw.tonic}.</div>` : ""}` : `<div class="cal-hint">You've done them all!</div>`}
          <button class="cal-cta" id="ch-go"${cur ? "" : " disabled"}>▶ Start 20 min</button>
          <button class="cal-cta ghost-cta" id="ch-next">↻ Another one</button>
          ${lib.length ? `<div class="cal-sec" style="margin:1rem 0 0.4rem">Redo one from before</div>${lib.map((x) => `<button class="es-song" data-redo="${x.key}"><b>${x.name.replace(/</g, "&lt;")}</b><span>${x.mastered ? "⭐ mastered · " : ""}${x.sessions} session${x.sessions === 1 ? "" : "s"}</span></button>`).join("")}` : ""}
          <button class="cal-cta ghost-cta" id="es-skip">⏭ Skip today</button>
        </div>`;
      $("#es-x").onclick = () => enter(); $("#es-skip").onclick = () => skipStep("chorale");
      $("#ch-next").onclick = () => { if (day2 && cur === day2) day2 = null; else skip++; pick2(); draw(); };
      root.querySelectorAll("[data-redo]").forEach((b) => (b.onclick = () => { const e = S.filter((x) => x.item === "chorale" && (x.choraleKey || songKey(x.chorale)) === b.dataset.redo).pop(); cur = e && PD.CHORALES.find((c) => c.bwv === e.bwv) || cur; skip = 0; draw(); }));
      $("#ch-go").onclick = () => {
        if (!cur) return;
        const c = cur, prev = lib.find((x) => x.key === songKey(c.label)), n = (prev ? prev.sessions : 0) + 1;
        startCountdown({ item: "chorale", icon: "⛪", title: "Bach chorale", minutes: 20, notePh: "Notes (optional) — voices learned, bars, what's hard",
          top: `<div class="es-now"><b>BWV ${c.bwv} · ${c.title}</b><span>${c.key} ${c.minor ? "minor" : "major"} · session ${n} · <a href="${c.href}" target="_blank" rel="noopener">score ↗</a></span></div>`,
          bottom: `<label class="es-mast"><input type="checkbox" id="es-mast" ${prev && prev.mastered ? "checked" : ""}> ⭐ I can play it — mark learned</label>`,
          logExtra: () => { const m = !!($("#es-mast") || {}).checked; return { chorale: c.label, choraleKey: songKey(c.label), choraleSession: n, bwv: c.bwv, href: c.href, choraleTonic: c.key, choraleMinor: c.minor, mastered: m, unmastered: !!(prev && prev.mastered && !m) }; } });
      };
    };
    draw();
  }
  const startMisc = () => startPicker({ item: "misc", field: "task", icon: "🧩", title: "Misc practice", keyTip: "do it in this key", say: "What do you want to practise?",
    placeholder: "e.g. Comping in 12 keys", libLabel: "Done before", durations: [5, 10, 15, 20, 30, 45], minutes: 15, metKey: "pt.journal.bpm.misc", metOn: false,
    notePh: "Notes (optional)" });

  // 📓 Practice journal: the routine day by day (no AP-test scores, by request).
  async function renderJournal() {
    clearTimers();
    const data = await D.allData(), S = data.sessions, cfg = routineCfg();
    const days = [...new Set(S.map(dayOf))].sort().reverse().slice(0, 21);
    const wk = Date.now() - 7 * 86400000, J = S.filter((x) => D.kindOf(x) === "journal");
    const mins = (arr) => Math.round(arr.reduce((a, x) => a + practSec(x), 0) / 60);
    const drillMin = (arr) => Math.round(arr.reduce((a, x) => a + (x.durSec || 0), 0) / 60);
    const esc = (t) => String(t).replace(/</g, "&lt;");
    let streak = 0; for (const d of [...new Set(S.map(dayOf))].sort().reverse()) { const st = routineStatus(S, d); if (routine(d).every((r) => r.optional || r.trying || st[r.key] === "done")) streak++; else if (d !== D.localDate(Date.now())) break; }
    const row = (d) => {
      const st = routineStatus(S, d), td = S.filter((x) => dayOf(x) === d), dr = td.filter((x) => D.kindOf(x) === "drill");
      const chip = (k, label) => `<span class="jr-chip ${st[k] || "todo"}">${st[k] === "done" ? "✓" : st[k] === "skipped" ? "⏭" : "○"} ${label}</span>`;
      // One chip per module that's in the routine (or was done that day): names, time, details.
      const modChip = (k) => {
        const m = MODULES[k], xs = td.filter((x) => x.item === k && !x.skipped);
        if (!xs.length) return cfg.off.has(k) || m.optional ? (st[k] ? chip(k, m.title) : "") : chip(k, m.title);
        const f = m.field, t = fmt(xs.reduce((a, x) => a + practSec(x), 0) * 1000);
        const names = f ? [...new Map(xs.filter((x) => x[f]).map((x) => [x[`${f}Key`] || songKey(x[f]), x])).values()].map((x) => { const same = xs.filter((y) => y[f] && (y[`${f}Key`] || songKey(y[f])) === (x[`${f}Key`] || songKey(x[f]))); return `${esc(x[f])}${same.length > 1 ? ` ×${same.length}` : ""}${same.some((y) => y.mastered) ? " ⭐" : ""}`; }).join(", ") : "";
        const last = xs.at(-1), extra = last.bpm && last.metronome !== false && (k === "warmup" || last.metronome) ? ` @${last.bpm}` : last.n ? ` · ${last.k}/${last.n}` : "";
        return chip(k, `${m.icon} ${names || m.title} ${m.ear ? "" : t}${extra}`);
      };
      const notes = td.filter((x) => D.kindOf(x) === "journal" && x.note).map((x) => `<div class="jr-n">${(MODULES[x.item] || {}).icon || "📝"} ${esc(x.note)}</div>`).join("");
      return `<div class="jr-day"><div class="jr-d">${new Date(d + "T12:00:00").toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}${td.find((x) => x.key) ? ` <span class="jr-kw">🔑 ${td.find((x) => x.key).key}</span>` : ""}</div>
          <div class="jr-chips">${chip("aptest", "AP test")}${chip("calibration", "Calibration")}${cfg.order.map(modChip).join("")}${dr.length ? `<span class="jr-chip extra">🏋️ ${dr.length} drill${dr.length > 1 ? "s" : ""} · ${drillMin(dr)}m</span>` : ""}</div>${notes}</div>`;
    };
    const weekTot = cfg.order.map((k) => [MODULES[k], mins(J.filter((x) => x.item === k && x.startedAt >= wk))]).filter(([, n]) => n).map(([m, n]) => `${n}m ${m.title.toLowerCase()}`);
    const libs = cfg.order.filter((k) => MODULES[k].field).map((k) => [MODULES[k], practiceLibrary(S, k, MODULES[k].field)]).filter(([, L]) => L.length);
    root.innerHTML = `<div class="cal-ins">
        <div class="cal-top"><button class="cal-x" id="jr-back">‹</button><div class="cal-ins-h">Practice journal</div><div style="width:2rem"></div></div>
        <div class="cal-ins-sum">This week: ${[...weekTot, `${drillMin(S.filter((x) => D.kindOf(x) === "drill" && x.startedAt >= wk))}m drills`].join(" · ")} · 🔥 full routine ${streak} day${streak === 1 ? "" : "s"} in a row</div>
        ${libs.map(([m, L]) => `<div class="cal-sec">${m.title}</div><div class="es-lib">${L.map((x) => `<div class="${x.mastered ? "mastered" : ""}"><b>${esc(x.name)}</b><span>${x.mastered ? "⭐ mastered · " : ""}${x.sessions} ${m.sessions ? (x.sessions === 1 ? "session" : "sessions") : x.sessions === 1 ? "time" : "times"} · ${Math.round(x.sec / 60)}m</span></div>`).join("")}</div>`).join("")}
        ${days.length ? `<div class="cal-sec">Days</div>` : ""}
        ${days.length ? days.map(row).join("") : `<div class="cal-hint">Nothing yet — start today's routine from the hub.</div>`}
        <div class="cal-ins-m">AP test scores stay hidden here by request; they're still saved for analysis.</div>
      </div>`;
    $("#jr-back").onclick = () => enter();
  }

  // ===========================================================================
  // DRILLS — endless, adaptive; end / switch / too easy / too hard any time
  // ===========================================================================
  function drillLevels() { try { return JSON.parse(localStorage.getItem("pt.cal.drillLv")) || {}; } catch (_) { return {}; } }
  function saveDrillLevel(skill, l) { const d = drillLevels(); d[skill] = l; try { localStorage.setItem("pt.cal.drillLv", JSON.stringify(d)); } catch (_) {} }
  // Latest drill session for the skill (from ANY synced device) wins, then this
  // device's memory, then the calibration level.
  function drillLevel(skill, plan, sessions = []) {
    const last = sessions.filter((x) => D.kindOf(x) === "drill" && x.skill === skill && (x.endLevel || x.startLevel))
      .sort((a, b) => (a.endedAt || a.startedAt) - (b.endedAt || b.startedAt)).pop();
    return clampL((last && (last.endLevel || last.startLevel)) || drillLevels()[skill] || plan.levels[skill] || 1);
  }

  function setLevel(to, type) {
    const from = run.level; to = clampL(to);
    run.events.push({ t: Date.now(), type, from, to, atTrial: run.n });
    if (to === from) return false;
    run.level = to; saveDrillLevel(run.skill, to);
    const lv = $(".dr-lv"); if (lv) lv.textContent = `L${to}`;
    return true;
  }
  function bump(delta) {
    if (!run || run.mode !== "drill") return;
    const moved = setLevel(run.level + delta, delta > 0 ? "tooEasy" : "tooHard");
    run.recent = [];
    toast(moved ? `${delta > 0 ? "⏫" : "⏬"} Level ${run.level} from the next one` : delta > 0 ? "Already maxed — try ⇄ switch" : "Already at level 1");
  }
  function adapt(correct) {
    run.recent.push(correct); if (run.recent.length > 3) run.recent.shift();
    if (run.recent.length === 3 && run.recent.every(Boolean)) { if (setLevel(run.level + 1, "autoUp")) toast(`⬆ Level ${run.level}`); run.recent = []; }
    else if (run.recent.filter((x) => !x).length >= 2) { if (setLevel(run.level - 1, "autoDown")) toast(`⬇ Level ${run.level}`); run.recent = []; }
  }

  // An ear module in the routine = a drill set of `target` questions, then on to the next module.
  const startEarModule = (key, skill) => startDrill(skill, { target: 12, routineKey: key });
  async function startDrill(skill, opts = {}) {
    const p = prepAudio(["imagine", "voices", "wt", "isng", "choir", "triweb"].includes(skill));
    root.innerHTML = `<div class="cal-stage cal-trans"><div class="cal-big">${META[skill].icon}</div><div class="cal-say">${TITLE[skill]}…</div></div>`;
    await p;
    const data = await D.allData();
    const plan = D.makePlan(data), level = drillLevel(skill, plan, data.sessions);
    dayAnchor = todayAnchor(data);
    const session = { id: newId("d"), kind: "drill", skill, schema: D.SCHEMA_VERSION, protocol: D.PROTOCOL, startedAt: Date.now(),
      localDate: D.localDate(Date.now()), startLevel: level, events: [], completed: false, sing: singOn(), device: D.deviceInfo(), anchorPc: dayAnchor };
    await D.putSession(session);
    D.requestPersist();
    abort = false; lastLabeled = null; clearTimers();
    run = { mode: "drill", anchor: dayAnchor, skill, level, plan, session, events: session.events, n: 0, g: 0, k: 0, streak: 0, best: 0, recent: [], sched: {}, tally: {}, seq: 0, intent: null };
    while (!abort) {
      clearTimers(); beginTrial();
      const r = await TRIAL[skill]({ i: run.n });
      if (abort || r === null) break;
      run.n++;
      if (typeof r.correct === "boolean" && !run.away && !run.misclick) {   // left mid-way or flagged as a misclick → doesn't count
        run.g++;
        if (r.correct) { run.k++; run.streak++; run.best = Math.max(run.best, run.streak); } else run.streak = 0;
        adapt(r.correct);
      }
      if (opts.target && run.n >= opts.target) { run.intent = "target"; break; }
      if (run.n % 12 === 0) {                                     // check-in: keep going / next drill / score over time
        const ck = await checkpoint();
        if (abort || ck == null) break;
        if (ck === "next" || ck === "history") { run.intent = ck; break; }
      }
      run.sincePop = (run.sincePop || 0) + 1;
      const popRate = typeof window !== "undefined" && window.__calPopRate != null ? window.__calPopRate : 0.22;   // test hook
      if (run.sincePop >= 3 && Math.random() < popRate) {         // ⚓ anchor pop-up between drill questions
        run.sincePop = 0; clearTimers(); beginTrial();
        const pr = await trAnchor({ popup: true });
        if (abort || pr === null) break;
      }
    }
    const intent = run.intent || "end", nextSkill = run.nextSkill;
    const s = await endDrill(intent);
    if (intent === "exit") return;
    if (intent === "target" && opts.routineKey) {
      await logJournal(opts.routineKey, { completed: true, startedAt: s.startedAt, activeSec: s.durSec, skill, n: s.graded, k: s.k, level: s.endLevel });
      return routineNext(opts.routineKey);
    }
    if (intent === "switch") return showPicker(skill);
    if (intent === "next" && nextSkill) return startDrill(nextSkill);
    if (intent === "history") return renderInsights();
    return drillSummary(s);
  }
  // Every 12 drill questions: keep going, jump to the coach's next pick, or see
  // this drill's score over time. The choice is logged as a drill event.
  async function checkpoint() {
    const data = await D.allData();
    if (abort || !run) return null;
    const sk = run.skill, coach = D.suggestDrills(data);
    const nx = coach.ranked.find((x) => x.skill !== sk) || coach.ranked[0];
    const byDay = new Map();
    data.trials.filter((t) => t.station === sk && typeof t.correct === "boolean").forEach((t) => {
      const d = D.localDate(t.t), r = byDay.get(d) || { n: 0, k: 0 }; r.n++; if (t.correct) r.k++; byDay.set(d, r);
    });
    const days = [...byDay.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-14), today = D.localDate(Date.now());
    const lv = data.sessions.filter((x) => D.kindOf(x) === "drill" && x.skill === sk && x.endLevel).slice(-8).map((x) => x.endLevel).concat(run.level);
    const acc = run.g ? run.k / run.g : null;
    const box = document.createElement("div");
    box.className = "cal-ckpt";
    box.innerHTML = `<div class="cal-ckpt-card">
        <div class="cal-ckpt-k">${run.n} in · ${META[sk].icon} ${TITLE[sk]}</div>
        <div class="cal-ckpt-t">${acc == null ? "Nice set." : acc >= 0.85 ? "You're cooking. 🔥" : acc >= 0.6 ? "Solid run." : "Tough one — that's where the gains are."}</div>
        <div class="cal-ckpt-s">${pct(acc)} this set · level ${run.level} · best streak ${run.best}</div>
        <div class="cal-sec" style="margin:1rem 0 0.4rem">${TITLE[sk]} over time</div>
        ${days.length ? `<div class="cal-trend ckpt">${days.map(([d, r]) => `<div class="cal-tbar${d === today ? " today" : ""}" title="${d}: ${pct(r.k / r.n)} of ${r.n}"><div style="height:${Math.max(3, Math.round((r.k / r.n) * 100))}%"></div><span>${d.slice(8)}</span></div>`).join("")}</div>
          <div class="cal-ins-m">daily accuracy, all runs${lv.length > 1 ? ` · level ${lv.join(" → ")}` : ""}</div>` : `<div class="cal-hint">First day on this one — the chart fills in as you go.</div>`}
        <button class="cal-cta" data-ck="go">Keep going</button>
        <button class="cal-cta ghost-cta" data-ck="next">⇄ Next: ${META[nx.skill].icon} ${nx.title}</button>
        <div class="cal-ins-m">${nx.reason}</div>
        <button class="cal-cta ghost-cta" data-ck="history">📊 Full ear model</button>
      </div>`;
    root.appendChild(box);
    box.querySelectorAll("[data-ck]").forEach((b) => (b.onclick = () => done(b.dataset.ck)));
    const choice = await wait();
    box.remove();
    if (choice == null || !run) return null;
    run.events.push({ t: Date.now(), type: "checkpoint", choice, atTrial: run.n, accSoFar: acc });
    if (choice === "next") run.nextSkill = nx.skill;
    return choice;
  }
  async function endDrill(reason) {
    if (!run || run.mode !== "drill" || run.ended) return null;
    run.ended = true;
    const s = run.session;
    Object.assign(s, { completed: true, endedAt: Date.now(), endReason: reason, n: run.n, graded: run.g, k: run.k, endLevel: run.level, bestStreak: run.best, summary: { ...run.tally }, ...soundSummary(s) });
    s.durSec = Math.round((s.endedAt - s.startedAt) / 1000);
    const r = { ...s, skill: run.skill };
    run = null;
    stopMic();
    await D.putSession(s).catch(() => {});
    D.syncAll().then(noteSync).catch(() => {});
    return r;
  }
  async function drillSummary(s) {
    const data = await D.allData();
    const coach = D.suggestDrills(data);
    const alt = coach.ranked.find((x) => x.skill !== s.skill) || coach.ranked[0];
    const mins = Math.max(1, Math.round(s.durSec / 60));
    root.innerHTML = `<div class="cal-stage cal-finish">
        <div class="cal-big">${META[s.skill].icon}</div>
        <div class="cal-title2">${TITLE[s.skill]}</div>
        <div class="cal-stats">
          <div class="cal-stat"><div class="cal-stat-n">${s.n}</div><div class="cal-stat-l">done · ${mins}m</div></div>
          <div class="cal-stat"><div class="cal-stat-n">${s.graded ? pct(s.k / s.graded) : "—"}</div><div class="cal-stat-l">on target</div></div>
          <div class="cal-stat"><div class="cal-stat-n">L${s.startLevel}→${s.endLevel}</div><div class="cal-stat-l">best 🔥 ${s.bestStreak}</div></div>
        </div>
        <div class="cal-coach-mini">Coach: <b>${META[alt.skill].icon} ${alt.title}</b> — ${alt.reason}</div>
        <button class="cal-cta" id="sum-next">▶ ${alt.title}</button>
        <button class="cal-cta ghost-cta" id="sum-again">↻ ${TITLE[s.skill]} again</button>
        <button class="cal-cta ghost-cta" id="sum-hub">Training hub</button>
      </div>`;
    $("#sum-next").onclick = () => startDrill(alt.skill);
    $("#sum-again").onclick = () => startDrill(s.skill);
    $("#sum-hub").onclick = () => enter();
  }
  async function showPicker(from) {
    const coach = D.suggestDrills(await D.allData());
    const top = coach.ranked.find((x) => x.skill !== from) || coach.ranked[0];
    root.innerHTML = `<div class="cal-picker">
        <div class="dr-top"><button class="cal-x" id="pk-hub">‹</button><div class="dr-title">Switch to…</div><div style="width:2rem"></div></div>
        <div class="cal-coach-mini">Coach suggests <b>${top.title}</b> — ${top.reason}</div>
        <div class="hub-cards">${D.DRILLS.filter((sk) => sk !== from).map((sk) => drillCard(sk, sk === top.skill ? "suggested" : "")).join("")}</div>
      </div>`;
    $("#pk-hub").onclick = () => enter();
    root.querySelectorAll("[data-drill]").forEach((b) => (b.onclick = () => startDrill(b.dataset.drill)));
  }
  function drillCard(sk, note, stats) {
    return `<button class="hub-card cal-dcard" data-drill="${sk}" style="background:${META[sk].color}">
        <span class="hub-emoji">${META[sk].icon}</span>
        <div class="hub-card-top"><div class="hub-card-title">${TITLE[sk]}</div><div class="hub-card-sub">${META[sk].blurb}</div></div>
        <div class="hub-card-foot"><span class="hub-foot-tag">▶ ${note === "suggested" ? "Suggested" : "Drill"}</span><span class="hub-foot-note">${stats || ""}</span></div>
      </button>`;
  }

  // ===========================================================================
  // TRAINING HUB (home of Lucas mode)
  // ===========================================================================
  async function enter(opts = {}) {
    abort = false; clearTimers(); run = null;
    root.innerHTML = `<div class="cal-stage cal-trans"><div class="cal-big">🎯</div></div>`;
    let data = { sessions: [], trials: [] };
    try { data = await D.allData(); } catch (_) {}
    const coach = D.suggestDrills(data), plan = D.makePlan(data);
    const today = D.localDate(Date.now());
    dayAnchor = todayAnchor(data);
    const calsToday = data.sessions.filter((s) => D.kindOf(s) === "calibration" && s.completed && (s.localDate || D.localDate(s.startedAt)) === today);
    const sumAcc = (s) => { let n = 0, k = 0; Object.values(s.summary || {}).forEach((r) => { n += r.n; k += r.k; }); return n ? k / n : null; };
    const since = Date.now() - 3 * 86400000;
    const recentAcc = (sk) => { const g = data.trials.filter((t) => t.station === sk && t.t >= since && typeof t.correct === "boolean"); return g.length >= 3 ? g.filter((t) => t.correct).length / g.length : null; };
    const s = streakFrom(data.sessions), nCal = data.sessions.filter((x) => D.kindOf(x) === "calibration" && x.completed).length;
    const lastCal = calsToday[calsToday.length - 1];
    const apToday = data.sessions.filter((x) => D.kindOf(x) === "aptest" && x.completed && (x.localDate || D.localDate(x.startedAt)) === today)[0] || null;
    const rst = routineStatus(data.sessions, today), rnx = nextStep(rst);
    // This week in the key: chorales, tunes written, songs by ear, scale minutes, standards taken into it.
    const kwNow = KW(), inWeek = kwNow ? data.sessions.filter((x) => D.kindOf(x) === "journal" && !x.skipped && dayOf(x) >= kwNow.start && dayOf(x) <= kwNow.end) : [];
    const distinct = (item, f) => new Set(inWeek.filter((x) => x.item === item && x[f]).map((x) => x[`${f}Key`] || songKey(x[f]))).size;
    const weekBits = kwNow ? [[distinct("chorale", "chorale"), "chorale"], [distinct("compose", "piece"), "tune written"], [distinct("earsong", "song"), "song by ear"],
      [Math.round(inWeek.filter((x) => x.item === "scales").reduce((a, x) => a + practSec(x), 0) / 60), "min Alan scales"], [inWeek.filter((x) => x.item === "jazztune" && x.inKey).length, `standard in ${kwNow.tonic}`]].filter(([n]) => n) : [];
    const weekLine = weekBits.map(([n, w]) => `${n} ${w}${n > 1 && !w.startsWith("min") ? "s" : ""}`).join(" · ");
    const top = coach.ranked[0];
    const fmtTime = (ms) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    root.innerHTML = `<div class="cal-hub">
        <button class="cal-x" id="hub-exit">✕</button>
        <div class="cal-badge">LUCAS ONLY</div>
        <h1 class="cal-title2">Training</h1>
        <div class="cal-streakline">${s > 0 ? `🔥 ${s}-day streak` : "Start a streak 🔥"}${nCal ? ` · ${nCal} calibrations` : ""}</div>
        <div class="cal-sync top" id="cal-sync">☁️ checking sync…</div>

        <div class="rt-card">
          <div class="rt-head"><div class="chc-k">TODAY'S ROUTINE</div><button class="rt-edit" id="rt-edit">⚙︎ Edit</button></div>
          ${kwNow ? `<div class="rt-key">🔑 ${kwNow.label} <span>week ${kwNow.week} · until ${new Date(kwNow.end + "T12:00:00").toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}</span></div>${weekLine ? `<div class="rt-week">${weekLine}</div>` : ""}` : ""}
          ${routineList(rst, true)}
          ${rnx ? `<button class="cal-cta" id="rt-next">▶ Next: ${rnx.icon} ${rnx.title}</button>` : `<div class="rt-done">🎉 Routine done — the rest is yours.</div><button class="cal-cta" id="rt-next">▶ 🧩 Misc practice</button>`}
        </div>

        <button class="cal-hub-cal" id="hub-cal">
          <div class="chc-k">DAILY CALIBRATION</div>
          <div class="chc-t">${lastCal ? `✓ Done at ${fmtTime(lastCal.startedAt)}${sumAcc(lastCal) != null ? ` · ${pct(sumAcc(lastCal))}` : ""}` : "Today's reading"}</div>
          <div class="chc-s">${lastCal ? `Run it again — extra runs count as practice (run #${calsToday.length + 1}).` : "~7 min · imagine & sing, tune the knob, song tags, naming, flash, neighbors, keys. Your clean daily data point."}</div>
          <div class="chc-anchor">⚓ Today's note: <b>${PC[dayAnchor]}</b>${anchorWhy()}</div>
          <div class="chc-go">${lastCal ? "↻ Run again" : "▶ Start"}</div>
        </button>

        <div class="cal-sec">Coach</div>
        <div class="cal-coach">
          ${!apToday && !calsToday.length
            ? `<div class="cc-t">🧪 Daily AP test first, then calibration</div><div class="cc-r">The test only counts as "first thing" before you've heard any named notes today — then the calibration, then I'll pick drills.</div>`
            : coach.calibrateFirst
            ? `<div class="cc-t">Start with today's calibration</div><div class="cc-r">It's your clean daily reading — then I'll pick drills from what it shows.</div>`
            : `<div class="cc-t">${META[top.skill].icon} ${top.title}</div><div class="cc-r">${top.reason}.</div>
               <button class="cal-cta" data-drill="${top.skill}">▶ Start drill</button>
               <div class="cc-alt">or: ${coach.ranked.slice(1, 3).map((x) => `<a data-drill="${x.skill}">${x.title}</a>`).join(" · ")}</div>`}
        </div>

        <div class="cal-sec">Drills <span>endless · adaptive · ⚓ anchor checks pop up anytime</span></div>
        ${(() => { const card2 = (sk) => drillCard(sk, !coach.calibrateFirst && sk === top.skill ? "suggested" : "", `${D.FAVORITES.includes(sk) ? "⭐ " : ""}L${drillLevel(sk, plan, data.sessions)}${recentAcc(sk) != null ? ` · ${pct(recentAcc(sk))}` : ""}`);
          const all = [...D.FAVORITES.filter((x) => D.DRILLS.includes(x)), ...D.DRILLS.filter((x) => !D.FAVORITES.includes(x))];
          // Nov 13: the ones he doesn't use (or found weak) are folded away, not deleted.
          // Nov 14: work-in-progress games get their own fold, with the 4-tags placeholder.
          const main = all.filter((x) => !D.TUCKED.includes(x) && !D.WIP.includes(x)), tucked = all.filter((x) => D.TUCKED.includes(x)), wip = all.filter((x) => D.WIP.includes(x));
          return `<div class="hub-cards">${main.map(card2).join("")}</div>
            <details class="more-drills"><summary>🧪 Work in progress (${wip.length + 1})</summary><div class="hub-cards">${wip.map(card2).join("")}
              <div class="hub-card cal-dcard wip-ph" style="background:#f3f4f6"><span class="hub-emoji">🏷️</span><div class="hub-card-top"><div class="hub-card-title">Tag families</div><div class="hub-card-sub">Placeholder · 4 tags per note (cut from songs you name) for instant recognition, later mixed into other games. Tell Claude the songs.</div></div></div></div></details>
            <details class="more-drills"><summary>More drills (${tucked.length})</summary><div class="hub-cards">${tucked.map(card2).join("")}</div></details>`; })()}

        <div class="cal-sec">Writing</div>
        <button class="cal-cta ghost-cta wr-hub" id="hub-writing">✍️ Writing<span>your songs, ideas and the album</span></button>

        <div class="cal-sec">You</div>
        <button class="cal-cta ghost-cta" id="hub-model">📊 Your ear model & data</button>
        <button class="cal-cta ghost-cta" id="hub-journal">📓 Practice journal</button>
        <label class="cal-toggle"><input type="checkbox" id="cal-sing" ${singOn() ? "checked" : ""}> 🎤 Sing in “Imagine” (mic measures your inner pitch)</label>
        <label class="cal-toggle"><input type="checkbox" id="kw-on" ${keyWeekOn() ? "checked" : ""}> 🔑 Key of the week (every practice module + today's anchor note)</label>
        ${keyWeekOn() ? `<label class="cal-toggle">This week's key: <select id="kw-key"><option value="">auto (${PD.keyOfWeek(today).tonic})</option>${PD.KEY_ORDER.map((k) => `<option value="${k}"${keyOverride() === k ? " selected" : ""}>${k} major</option>`).join("")}</select></label>`
          : `<label class="cal-toggle"><input type="checkbox" id="cal-fixc" ${anchorMode() === "fixed" ? "checked" : ""}> ⚓ Always use C as the anchor (instead of a daily note)</label>`}
        <div class="cal-foot">Everything is logged on this device as you go, and synced to your account when you’re signed in. Export from “Your ear model” when you want me to analyze it.</div>
      </div>`;
    $("#hub-exit").onclick = () => { exit(); if (ctx.goHome) ctx.goHome(); };
    $("#hub-cal").onclick = () => startCalibration();
    root.querySelectorAll("[data-rt]").forEach((b) => (b.onclick = () => stepOf(b.dataset.rt).start()));
    const red = $("#rt-edit"); if (red) red.onclick = () => renderRoutineEdit();
    root.querySelectorAll("[data-skip]").forEach((b) => (b.onclick = async () => { await logJournal(b.dataset.skip, { skipped: true, completed: false }); enter({ skipSync: true }); }));
    const rtn = $("#rt-next"); if (rtn) rtn.onclick = () => (rnx || MISC()).start();
    $("#hub-journal").onclick = () => renderJournal();
    $("#hub-writing").onclick = () => { clearTimers(); openWriting(root, () => enter({ skipSync: true }), toast); };
    $("#hub-model").onclick = () => renderInsights();
    root.querySelectorAll("[data-drill]").forEach((b) => (b.onclick = () => startDrill(b.dataset.drill)));
    $("#cal-sing").onchange = (e) => { try { localStorage.setItem("pt.cal.sing", e.target.checked ? "1" : "0"); } catch (_) {} };
    const fixc = $("#cal-fixc"); if (fixc) fixc.onchange = (e) => { try { localStorage.setItem("pt.cal.anchorMode", e.target.checked ? "fixed" : "rotate"); } catch (_) {} enter({ skipSync: true }); };
    $("#kw-on").onchange = (e) => { try { localStorage.setItem("pt.keyweek", e.target.checked ? "on" : "off"); } catch (_) {} enter({ skipSync: true }); };
    const kwk = $("#kw-key"); if (kwk) kwk.onchange = (e) => { try { if (e.target.value) localStorage.setItem("pt.keyweek.key", e.target.value); else localStorage.removeItem("pt.keyweek.key"); } catch (_) {} enter({ skipSync: true }); };
    if (opts.skipSync) renderSync(lastStatus || { configured: true }, false); else backgroundSync();
  }

  // ---- account sync (phone ↔ laptop) --------------------------------------------
  let lastSync = null, lastStatus = null, syncP = null;
  function noteSync(r) { lastSync = { at: Date.now(), ...r }; return r; }
  const agoText = (t) => { const x = Math.round((Date.now() - t) / 1000); return x < 60 ? "just now" : x < 3600 ? `${Math.round(x / 60)}m ago` : `${Math.round(x / 3600)}h ago`; };
  // One sync at a time; the hub and the ear model share it. Never throws.
  function syncCore(onStatus) {
    if (syncP) return syncP;
    syncP = (async () => {
      let st = { configured: false }, r = null;
      try {
        st = await D.cloudStatus(); lastStatus = st;
        if (onStatus) onStatus(st);
        if (st.signedIn && st.tableOk) r = noteSync(await D.syncAll());
      } catch (_) {}
      syncP = null;
      return { st, r };
    })();
    return syncP;
  }
  const within = (p, ms) => Promise.race([p, new Promise((res) => setTimeout(() => res(null), ms))]);
  async function backgroundSync() {
    if (syncP) return;
    const { st, r } = await syncCore((x) => renderSync(x, true));
    if (r && r.pulled > 0 && $(".cal-hub")) return enter({ skipSync: true });   // show the other device's runs
    renderSync(st, false);
  }
  function renderSync(st, busy) {
    const el = $("#cal-sync"); if (!el) return;
    lastStatus = st;
    if (!st || !st.configured) { el.hidden = true; return; }
    if (!st.signedIn) {
      el.innerHTML = `☁️ <b>Sync phone ↔ laptop</b><div class="cs-s">Sign in once on each device and every run lives in one place.</div><button class="cal-cta" id="sync-signin">Sign in with Google</button>`;
      $("#sync-signin").onclick = () => signInGoogle(`${location.origin}/?calibrate=1`);
      return;
    }
    const who = st.name || st.email || "you";
    if (!st.tableOk) { el.innerHTML = `☁️ Signed in as <b>${who}</b> — sync isn't available yet: ${st.reason || "unknown error"}. Everything stays safe on this device meanwhile.`; return; }
    if (busy) { el.innerHTML = `☁️ Syncing as <b>${who}</b>…`; return; }
    el.innerHTML = lastSync && !lastSync.ok
      ? `☁️ Sync hiccup — ${lastSync.reason || "try again"}. Your data is safe on this device. <a id="sync-now">Retry</a>`
      : `☁️ Synced as <b>${who}</b>${lastSync ? ` · ${agoText(lastSync.at)}` : ""}${lastSync && (lastSync.pulled || lastSync.pushed) ? ` · ↓${lastSync.pulled} ↑${lastSync.pushed}` : ""} · <a id="sync-now">Sync now</a>`;
    const b = $("#sync-now"); if (b) b.onclick = () => backgroundSync();
  }

  // ===========================================================================
  // INSIGHTS — "your ear model"
  // ===========================================================================
  const pts = (x) => (x == null ? "—" : `${x > 0 ? "+" : ""}${Math.round(x * 100)} pts`);
  function card(title, value, read, meta = "") {
    return `<div class="cal-ins-card"><div class="cal-ins-t">${title}</div><div class="cal-ins-v">${value}</div><div class="cal-ins-r">${read}</div>${meta ? `<div class="cal-ins-m">${meta}</div>` : ""}</div>`;
  }
  const needs = (have, need, what) => `Needs more data — ${have}/${need} ${what}.`;

  // Where the numbers come from: sync status + which devices' runs are included.
  function coverageLine(sres, data) {
    const devs = new Set(data.sessions.map((x) => x.device && x.device.id).filter(Boolean));
    const fromOther = data.sessions.filter((x) => x._pulled).length;
    const last = data.sessions[data.sessions.length - 1];
    const when = (ms) => new Date(ms).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    const st = sres && sres.st, r = sres && sres.r;
    const head = !sres ? "⚠️ Couldn't reach sync in time — showing this device only; your other device's newest runs may be missing."
      : !st.configured ? "This device's data only (sync isn't set up)."
      : !st.signedIn ? "Not signed in — this device's data only. Sign in on the hub to merge phone + laptop."
      : !st.tableOk || !r ? "Sync unavailable — this device's data only."
      : !r.ok ? `⚠️ Sync hiccup (${r.reason || "try again"}) — your other device's newest runs may be missing.`
      : `☁️ Synced just now${r.pulled ? ` · pulled ${r.pulled} new records` : ""}.`;
    const body = last ? ` Includes ${data.sessions.length} sessions from ${devs.size || 1} device${devs.size > 1 ? "s/browsers" : ""}${fromOther ? ` (${fromOther} from your other one)` : ""} · latest run ${when(last.startedAt)}.` : "";
    return `<div class="cal-cover${sres && r && r.ok ? "" : " warn"}">${head}${body}</div>`;
  }

  async function renderInsights() {
    clearTimers();
    root.innerHTML = `<div class="cal-stage cal-trans"><div class="cal-big">📊</div><div class="cal-say">syncing your devices…</div></div>`;
    // Pull first, so this page shows every device's runs, not just this browser's.
    const sres = await within(syncCore(), 8000);
    if (!$(".cal-trans")) return;                                      // left while syncing
    const data = await D.allData();
    const a = D.analyze(data), next = D.makePlan(data), I = a.indices;

    // ---- scorecard: you vs guessing --------------------------------------------------
    const SC_NAME = { anchor: "Anchor pop-ups" };
    const scRows = a.scorecard.filter((r) => r.n >= 5 && r.key !== "aptest").map((r) => {
      const L = (x) => `${Math.round(x * 1000) / 10}%`;
      return `<div class="cal-sc-row" title="${r.label || TITLE[r.station]}: ${r.k}/${r.n}, 95% range ${pct(r.lo)}–${pct(r.hi)}, guessing ${pct(r.chance)}${r.excluded ? ` · ${r.excluded} leaky-version trials not counted` : ""}">
          <span class="cal-sc-name">${r.label || SC_NAME[r.station] || TITLE[r.station]}</span>
          <div class="cal-sc-bar"><div class="cal-sc-ci" style="left:${L(r.lo)};width:${L(r.hi - r.lo)}"></div><div class="cal-sc-ch" style="left:${L(r.chance)}"></div><div class="cal-sc-you" style="left:${L(r.acc)}"></div></div>
          <span class="cal-sc-v">${pct(r.acc)}<i>${r.beatsChance ? "✓ " : ""}vs ${pct(r.chance)} · n=${r.n}</i></span>
        </div>`;
    }).join("");
    const scorecard = scRows ? `<div class="cal-sc">${scRows}</div>
      <div class="cal-ins-m">Dot = you · shaded = 95% range · tick = what guessing scores (yes/no tasks: always giving the more common answer). ✓ = clearly above guessing. Only the fixed versions of each task count; Neighbors counts only cold questions (none of its notes heard named in the last minute).</div>` : `<div class="cal-hint">Needs a few more trials.</div>`;

    // ---- progress: a fixed test, and the daily reading (with its difficulty changes) ---
    const fx = a.fixedNaming, fxDays = fx.rows.slice(-14);
    const dayNum = (d) => +d.slice(8);
    // ◆ marks the first day of a new protocol (the games changed that day).
    const newProto = {}; Object.entries(a.protocolStarts).forEach(([pv, d]) => { if (+pv >= 2) newProto[d] = +pv; });
    const mark = (d) => (newProto[d] ? "◆" : ""), markTip = (d) => (newProto[d] ? ` · protocol v${newProto[d]} starts` : "");
    const fixedTrend = fxDays.length ? `<div class="cal-trend ckpt">${fxDays.map((d) => `<div class="cal-tbar" title="${d.date}: ${d.k}/${d.n}${markTip(d.date)}"><div style="height:${Math.round((d.acc || 0) * 100)}%;opacity:${d.n >= 4 ? 1 : 0.4}"></div><span>${mark(d.date)}${dayNum(d.date)}</span></div>`).join("")}</div>
      <div class="cal-ins-m">Same test every day — naming in the middle octave, piano, cleanser on — so difficulty can't move it. ${pct(fx.acc)} overall (n=${fx.n}, guessing 8%).${fx.daysUsed >= 3 && fx.slopePerDay != null ? ` Trend ${fx.slopePerDay >= 0 ? "+" : ""}${(fx.slopePerDay * 100).toFixed(1)} pts/day over ${fx.daysUsed} days.` : " A trend needs 4+ of these on 3+ days (faded bars have fewer)."} Since v5 each calibration has 6 of these with a note you haven't just heard${fx.cold.n ? ` (cold: ${pct(fx.cold.acc)}, n=${fx.cold.n})` : ""}. ◆ = the games changed that day.</div>` : `<div class="cal-hint">No middle-octave naming yet.</div>`;
    const apx = a.apTest, apRows = apx.rows.slice(-14);
    // AP test scores are hidden by request (Oct 20) — only how many tests are logged.
    const apTrend = `<div class="cal-hint">🔒 Scores hidden by request · ${apx.rows.length} day${apx.rows.length === 1 ? "" : "s"} tested (${apx.n} notes). They're saved for analysis${apRows.length ? `; last test ${apRows[apRows.length - 1].date}` : ""}.</div>`;
    const days = a.daily.filter((d) => d.cold != null).slice(-14);
    const trend = days.length ? `<div class="cal-trend ckpt">${days.map((d) => `<div class="cal-tbar" title="${d.date}: ${pct(d.cold)}${d.calRuns > 1 ? ` (+${d.calRuns - 1} more runs)` : ""}${d.levelUps.length ? ` · harder today: ${d.levelUps.map((x) => TITLE[x]).join(", ")}` : ""}${markTip(d.date)}"><div style="height:${Math.round((d.cold || 0) * 100)}%"></div><span>${mark(d.date)}${d.levelUps.length ? "▲" : ""}${dayNum(d.date)}</span></div>`).join("")}</div>
      <div class="cal-ins-m">First calibration each day, scored at <i>that day's</i> difficulty. ▲ = levels went up that day, so a dip there isn't a slump; ◆ = the games changed (compare within a protocol). ${a.nDrills} drill sets logged.</div>` : `<div class="cal-hint">No calibrations yet.</div>`;

    const pcMap = `<div class="cal-pcmap">${a.pcMap.map((p) => {
      const col = p.n >= 3 ? `hsl(${Math.round(p.acc * 120)},70%,${p.acc > 0.5 ? 40 : 50}%)` : "var(--card2)";
      return `<div class="cal-pc" style="background:${col};color:${p.n >= 3 ? "#fff" : "var(--muted)"}"><b>${p.name}</b><span>${p.n >= 3 ? pct(p.acc) : `n=${p.n}`}</span></div>`;
    }).join("")}</div>`;

    // ---- two ways of knowing a note ------------------------------------------------
    const sg = I.strategy;
    const comb = (bs) => { const n = bs.reduce((x, b) => x + b.n, 0), k = bs.reduce((x, b) => x + b.k, 0); return { n, k, acc: n ? k / n : null }; };
    const fast = comb(sg.name.slice(0, 2)), mid = sg.name[2], slow = sg.name[3];
    const dip = fast.n >= 8 && mid.n >= 5 && slow.n >= 5 && mid.acc + 0.2 <= Math.min(fast.acc, slow.acc);
    const rtRow = (label, bins) => `<div class="cal-rt-l">${label}</div>${bins.map((b) => `<div class="cal-rt-c" style="background:${b.n >= 3 ? `hsla(${Math.round(b.acc * 120)},70%,45%,0.18)` : "transparent"}">${b.n ? pct(b.acc) : "—"}<i>n=${b.n}</i></div>`).join("")}`;
    const strategy = `<div class="cal-ins-card"><div class="cal-ins-t">How you know a note <span class="cal-ins-m" style="margin:0">accuracy by answer time</span></div>
        <div class="cal-rt"><div></div>${sg.name.map((b) => `<div class="cal-rt-h">${b.label}</div>`).join("")}${rtRow("Naming (12)", sg.name)}${rtRow("Neighbors", sg.pair)}</div>
        <div class="cal-ins-r">${fast.n + mid.n + slow.n < 20 ? needs(fast.n + mid.n + slow.n, 20, "naming trials") : dip
          ? `Two routes: <b>instant recognition</b> (under 3s, ${pct(fast.acc)}) and a <b>slow deliberate check</b> (over 6s, ${pct(slow.acc)}). The in-between zone (${pct(mid.acc)}) is where neither kicks in. With only 2–3 candidates (Neighbors) the check is short enough to work fast.`
          : `Fast + right is recognition; slow + right is generating candidates in your head and checking. Fast answers: ${pct(fast.acc)} · slow (>6s): ${pct(slow.acc)}.`}</div></div>`;

    const rp = I.rpLeak;
    const rpRead = !rp.enough ? needs(rp.noWash.n + rp.wash.n, 23, "naming trials (with & without the cleanser)")
      : rp.ci.lo > 0.05 ? "You name notes better right after hearing a labeled one → you're partly <b>computing from the last note</b> (relative pitch)."
      : rp.ci.hi < 0.1 && Math.abs(rp.diff) < 0.1 ? "The cleanser makes no difference → you're <b>not leaning on the last note</b>. ✓" : "Inconclusive so far — keep going.";
    const persev = rp.perseveration != null && rp.nWrong >= 6 && rp.perseveration > 0.2 ? ` When wrong, ${pct(rp.perseveration)} of the time you answer the <i>previous</i> note.` : "";
    const an = I.anchor;
    const anRead = an.verdict === "needs-data" ? needs(an.n, 15, "correct naming trials")
      : an.verdict === "counting-from-anchor" ? `~${Math.round(an.msPerSemitone)} ms slower per semitone away from <b>${an.anchorName}</b> (p=${an.p.toFixed(3)}). You seem to <b>find notes by counting from ${an.anchorName}</b>.`
      : "Reaction time doesn't grow with distance from any note — consistent with <b>direct recognition</b>.";
    const ky = I.keyId;
    const gut = I.gut, tb = I.timbre, reg = I.register, ch = I.chroma, hd = I.hold, im = I.imagery, al = I.anchorLock, sh = I.shift, so = I.song, tu = I.tune, ma = I.mentalAnchors, nb = I.neighbors;
    const tbRead = !tb.enough ? needs(tb.sine.n, 8, "pure-tone trials")
      : tb.diff.lo > 0.1 ? "Much better on piano than pure tone → your note memory is partly <b>tied to piano timbre</b>." : "Pure tones about as good as piano → the memory is <b>timbre-general</b>. ✓";
    const holdRead = hd.enoughCost
      ? (hd.toneCost.lo > 0.1 ? "Stray notes during the hold hurt much more than noise → you're holding the <b>sound</b>, not the <b>name</b>." : "Stray notes hurt about as much as noise → you're holding the pitch <b>by name</b>. ✓")
      : needs(Math.min(hd.noise.n, hd.tones.n), 8, "holds of each kind (noise / stray notes)");
    // Anchor pop-ups: the v5 note-lure version is the headline; the ≤v4 cents version stays separate.
    const alc = al.current, useCur = alc.n >= 5, alx = useCur ? alc : al.cents;
    const fa1 = useCur ? (alc.falseAlarmsBySemis.find((x) => x.semis === 1) || {}).faRate : (al.cents.falseAlarmsByCents.find((x) => x.cents === 100) || {}).faRate;
    const gs = alc.guess;
    const alRead = alx.n >= 5 ? `${useCur ? "Today's note or a different note, between other questions." : "Older cents version (≤v4) — the note-lure version takes over after 5 pop-ups."}${alx.nHits ? ` Real note recognized ${pct(alx.hitRate)}.` : ""}${fa1 != null ? ` A semitone neighbor passed as it ${pct(fa1)}.` : ""}${useCur && gs.n ? ` When you said "no", you named the note ${gs.named ? `${gs.right}/${gs.named} right (${gs.within1} within one)` : "—"}, "not sure" ${gs.idk}×.` : ""}` : needs(alx.n, 5, "pop-up checks");
    const alMeta = [al.byDelay.filter((x) => x.n).map((x) => `${x.label}: ${pct(x.acc)}`).join(" · "),
      useCur ? alc.falseAlarmsBySemis.map((x) => `${x.semis}st: ${pct(x.faRate)} fooled`).join(" · ") : al.cents.falseAlarmsByCents.filter((x) => x.n).map((x) => `±${x.cents}¢: ${pct(x.faRate)} fooled`).join(" · "),
      useCur && al.cents.n ? `old cents version ${pct(al.cents.acc)} (n=${al.cents.n})` : "",
      al.block.n ? `old back-to-back block ${pct(al.block.acc)} (n=${al.block.n}) not counted — you could hear the last one` : ""].filter(Boolean).join(" — ");
    const nh = I.nameHold;
    const nhRead = nh.n >= 8 ? `Name shown: ${pct(nh.named.acc)} (n=${nh.named.n}) vs not: ${pct(nh.unnamed.acc)} (n=${nh.unnamed.n}). Under stray notes ${pct(nh.tones.named.acc)} vs ${pct(nh.tones.unnamed.acc)}; under noise ${pct(nh.noise.named.acc)} vs ${pct(nh.noise.unnamed.acc)}. ${nh.benefit && nh.benefit.lo > 0 ? "The name genuinely helps you hold it." : nh.benefit && nh.benefit.hi < 0 ? "Oddly, the name hurts — maybe it pulls you off the sound." : "No clear difference yet."}` : needs(nh.n, 8, "Name or hold? questions");
    const nhMeta = nh.strategy.length ? "how you held it: " + nh.strategy.map((x) => `${x.key} ${pct(x.acc)} (n=${x.n})`).join(" · ") : "";
    const tuRead = tu.n >= 8 ? `Spotting a detuned note with no reference — your tuning template. Right-on notes called right ${pct(tu.inTune.acc)}.` : needs(tu.n, 8, "trials of the fixed version");
    const tuMeta = [tu.byCents.map((x) => `±${x.cents}¢: ${pct(x.acc)}`).join(" · "), tu.excluded ? `${tu.excluded} older trials not counted (that version leaked a tuning grid)` : ""].filter(Boolean).join(" — ");
    const nbVal = nb.cold.n >= 5 ? `${pct(nb.cold.acc)} <small>cold</small>` : nb.trio.n >= 5 ? `${pct(nb.trio.acc)} <small>of 3</small>` : pct(nb.two.acc);
    const nbCW = nb.cold.n && nb.warm.n ? ` <b>Cold</b> (none of its notes heard named in the last minute): ${pct(nb.cold.acc)} (n=${nb.cold.n}) vs <b>warm</b> ${pct(nb.warm.acc)} (n=${nb.warm.n}) — the gap is short-term memory, not AP.` : "";
    const nbRead = nb.n >= 8 ? `Next-door notes, no reference, any octave. 2 choices: ${pct(nb.two.acc)} (guessing 50%)${nb.trio.n ? ` · 3 choices, named only once you hear it: ${pct(nb.trio.acc)} (guessing 33%)${nb.trio.n >= 6 ? ` — middle note ${pct(nb.trio.middle.acc)}, edges ${pct(nb.trio.edge.acc)}` : ""}` : ""}.${nbCW}` : needs(nb.n, 8, "Neighbors trials");
    const muddy = [...nb.pairs, ...nb.trio.sets].filter((x) => x.n >= 3).sort((x, y) => x.acc - y.acc).slice(0, 3);
    const nbMeta = [nb.targetWarm.n && nb.targetCold.n ? `answer heard named <1 min before: ${pct(nb.targetWarm.acc)} (n=${nb.targetWarm.n}) · not: ${pct(nb.targetCold.acc)} (n=${nb.targetCold.n})` : "", `semitone ${pct(nb.semitone.acc)} · whole step ${pct(nb.wholeStep.acc)}`, muddy.length ? `muddiest: ${muddy.map((x) => `${x.pair} ${pct(x.acc)}`).join(", ")}` : ""].filter(Boolean).join(" — ");
    const ck = I.checking, tn = I.tuner, th = I.tagHome, kn = I.knob, fl = I.flash, vo = I.voices;
    // Knob vs voice: same offset → it's the imagined template; knob centred → it's the voice.
    const knRead = kn.n >= 6 ? `Your imagined notes sit <b>${Math.abs(kn.meanBias) < 10 ? "right on" : `${Math.abs(Math.round(kn.meanBias))}¢ ${kn.meanBias < 0 ? "flat" : "sharp"}`}</b> when you set them by hand (typical miss ${Math.round(kn.medAbs)}¢).${im.nSung >= 5 ? ` Singing: ${im.meanBiasCents > 0 ? "+" : ""}${Math.round(im.meanBiasCents)}¢. ${Math.abs(kn.meanBias - im.meanBiasCents) < 15 ? "Same offset both ways → it's in the <b>inner template</b>, not your voice." : Math.abs(kn.meanBias) < 15 && Math.abs(im.meanBiasCents) >= 20 ? "Knob centred, voice off → the offset is in your <b>voice</b>, not your inner pitch." : "Knob and voice disagree — keep collecting."}` : ""}` : needs(kn.n, 6, "Tune the knob settings");
    const knMeta = [kn.byOct.map((x) => `oct ${x.oct}: ${x.bias > 0 ? "+" : ""}${Math.round(x.bias)}¢`).join(" · "), kn.byPc.length ? "by note: " + kn.byPc.map((x) => `${x.name} ${x.bias > 0 ? "+" : ""}${Math.round(x.bias)}¢`).join(", ") : ""].filter(Boolean).join(" — ");
    const flRead = fl.n >= 8 ? `Right before the bar ran out ${pct(fl.acc)} (guessing 8%); ${pct(fl.lateRate)} too slow. When in time: ${pct(fl.inTime.acc)} at a median ${fl.medRt != null ? (fl.medRt / 1000).toFixed(1) : "—"} s. Rising = the instant route is taking over.` : needs(fl.n, 8, "Flash naming questions");
    const ckVal = ck.n ? pts(ck.final.acc - ck.gut.acc) : "—";
    const ckRead = ck.n >= 10 ? `Gut ${pct(ck.gut.acc)} → after checking ${pct(ck.final.acc)}. You changed ${pct(ck.changedRate)} of answers: <b>${ck.wrongToRight}</b> fixed, <b>${ck.rightToWrong}</b> talked out of the right one${ck.nChanged ? `; changes went up ${ck.changedUp} / down ${ck.changedDown}` : ""}. ${ck.final.acc - ck.gut.acc > 0.05 ? "Checking adds real information. ✓" : ck.gut.acc - ck.final.acc > 0.05 ? "<b>Trust the gut</b> — the check costs you." : "So far the check is roughly break-even."}` : needs(ck.n, 10, "Gut & check questions");
    const ckMeta = ck.n ? `gut ${(ck.medRtGut / 1000).toFixed(1)}s · check ${ck.medRtCheck != null ? (ck.medRtCheck / 1000).toFixed(1) : "—"}s · gut misses sharp ${ck.gutErr.sharp}/flat ${ck.gutErr.flat} · final misses sharp ${ck.finalErr.sharp}/flat ${ck.finalErr.flat}` : "";
    const tnVal = tn.fit ? `${tn.fit.pse > 0 ? "+" : ""}${tn.fit.pse}¢` : "—";
    const tnRead = tn.fit ? `Your imagined notes sit <b>${Math.abs(tn.fit.pse) < 10 ? "right on" : `${Math.abs(tn.fit.pse)}¢ ${tn.fit.pse < 0 ? "flat" : "sharp"}`}</b> of true pitch${im.nSung >= 5 ? ` (sung template: ${im.meanBiasCents > 0 ? "+" : ""}${Math.round(im.meanBiasCents)}¢)` : ""}. Graded on true pitch, so the feedback pulls them in.${tn.byPc.length ? ` By note: ${tn.byPc.map((x) => `${x.name} ${x.fit.pse > 0 ? "+" : ""}${x.fit.pse}¢`).join(", ")}.` : ""}` : needs(tn.n, 8, "Inner tuner questions");
    const thRead = th.n >= 8 ? `Home tags called home ${pct(th.home.acc)}; shifted ones caught ${pct(th.shifted.acc)} (up ${pct(th.up.acc)}, down ${pct(th.down.acc)}). High = the tags hold their pitch, not just their tune.` : needs(th.n, 8, "Tag at home? questions");
    const ctxBest = (rows) => { const r = rows.filter((x) => x.n >= 8).sort((x, y) => y.acc - x.acc); return r.length >= 2 ? `${r[0].key} (${pct(r[0].acc)}) vs ${r[r.length - 1].key} (${pct(r[r.length - 1].acc)})` : null; };
    const C = a.context, wu = C.warmup;
    const lines = [ctxBest(C.timeOfDay) && `Time of day: ${ctxBest(C.timeOfDay)}`, ctxBest(C.energy) && `Energy: ${ctxBest(C.energy)}`,
      ctxBest(C.runOfDay) && `Run of the day: ${ctxBest(C.runOfDay)}`, ctxBest(C.mode) && `Mode: ${ctxBest(C.mode)}`, ctxBest(C.device) && `Device: ${ctxBest(C.device)}`,
      wu.every((h) => h.n >= 8) ? `Warm-up: first half ${pct(wu[0].acc)} → second half ${pct(wu[1].acc)}` : null].filter(Boolean);
    const chips = (lv) => Object.entries(lv).map(([st, l]) => `<span class="cal-chip">${TITLE[st]} L${l}</span>`).join("");

    root.innerHTML = `<div class="cal-ins">
        <div class="cal-top"><button class="cal-x" id="cal-back">‹</button><div class="cal-ins-h">Your ear model</div><div style="width:2rem"></div></div>
        <div class="cal-ins-sum">${a.nSessions} calibrations · ${a.nDrills} drill sets · ${a.nTrials} trials · 🔥 ${streakFrom(data.sessions)}</div>
        ${coverageLine(sres, data)}
        <div class="cal-sec">Scorecard <span>you vs guessing</span></div>${scorecard}
        <div class="cal-sec">Daily AP test <span>no answers shown · the pure number</span></div>${apTrend}
        <div class="cal-sec">Progress <span>same test every day</span></div>${fixedTrend}
        <div class="cal-sec">Daily reading <span>cold run, at that day's level</span></div>${trend}
        <div class="cal-sec">Pitch map <span>naming accuracy by note</span></div>${pcMap}
        <div class="cal-sec">How you're getting notes <span>mechanism tests</span></div>
        ${strategy}
        ${card("Relative-pitch leak", rp.enough ? pts(rp.diff) : "—", rpRead + persev, rp.enough ? `no cleanser ${pct(rp.noWash.acc)} (n=${rp.noWash.n}) · cleanser ${pct(rp.wash.acc)} (n=${rp.wash.n})` : "")}
        ${card("Hidden anchor", an.verdict === "counting-from-anchor" ? an.anchorName : an.verdict === "flat" ? "Flat ✓" : "—", anRead, an.n ? `n=${an.n} correct trials` : "")}
        ${card("Neighbors", nbVal, nbRead, nbMeta)}
        ${card("Tune the knob", kn.n ? `${kn.meanBias > 0 ? "+" : ""}${Math.round(kn.meanBias)}¢` : "—", knRead, knMeta)}
        ${card("Flash naming", fl.n ? pct(fl.acc) : "—", flRead, fl.byWindow.map((x) => `${(x.windowMs / 1000).toFixed(1)} s: ${pct(x.acc)} (${x.late} late)`).join(" · "))}
        ${card("Pick apart", vo.n ? pct(vo.perVoice.acc) : "—", vo.n >= 6 ? `Each voice of a chord named on its own: ${pct(vo.perVoice.acc)} per voice (guessing 8%), whole chord ${pct(vo.allCorrect.acc)}. By position: ${vo.byPos.filter((x) => x.n).map((x) => `${x.pos} ${pct(x.acc)}`).join(" · ")}.${vo.transposedShape ? ` ${vo.transposedShape} chord${vo.transposedShape > 1 ? "s" : ""} named as the right shape at the wrong level — relative pitch filling in.` : ""}${vo.nSung >= 4 ? ` Sung within ±50¢: ${pct(vo.sungWithin50)}${vo.byPos.filter((x) => x.nSung >= 2).length > 1 ? ` (${vo.byPos.filter((x) => x.nSung >= 2).map((x) => `${x.pos} ${pct(x.sungWithin50)}`).join(" · ")})` : ""}.` : ""}` : needs(vo.n, 6, "Pick apart chords"), vo.bySize.map((x) => `${x.size} notes: ${pct(x.perVoice.acc)} per voice, ${pct(x.acc)} whole`).join(" · "))}
        ${card("Whole-tone families", I.wt.n ? pct(I.wt.which.acc) : "—", I.wt.n >= 8 ? `Which family a note or phrase belongs to (guessing 50%): with the home notes ${pct(I.wt.anchored.acc)}, without ${pct(I.wt.cold.acc)}.${I.wt.sing.n ? ` Sung back within ±50¢: ${pct(I.wt.sing.acc)}.` : ""}` : needs(I.wt.n, 8, "whole-tone questions"), I.wt.byFam.map((x) => `${x.fam ? "D♭" : "C"} family ${pct(x.acc)}`).join(" · "))}
        ${card("Sing intervals", I.isng.n ? pct(I.isng.acc) : "—", I.isng.n >= 8 ? `Up ${pct(I.isng.up.acc)} · down ${pct(I.isng.down.acc)}${I.isng.nSung ? ` · typical miss ${Math.round(I.isng.medAbsCents)}¢` : ""}.` : needs(I.isng.n, 8, "sung intervals"), I.isng.bySize.map((x) => `${x.semis}st ${pct(x.acc)}`).join(" · "))}
        ${card("Gut & check", ckVal, ckRead, ckMeta)}
        ${card("Inner tuner", tnVal, tnRead, tn.byCents.map((x) => `±${x.cents}¢: ${pct(x.acc)}`).join(" · "))}
        ${card("Tag at home?", th.n ? pct(th.acc) : "—", thRead, th.byCents.map((x) => `±${x.cents}¢: ${pct(x.acc)} caught`).join(" · "))}
        ${card("Gut vs compute", gut.medRtCorrect ? `${(gut.medRtCorrect / 1000).toFixed(1)}s` : "—", gut.n >= 10 ? `Median time on correct answers. ${pct(gut.fastCorrectRate)} are fast (<1.5s) hits — fast + right is what categorical AP looks like.` : needs(gut.n, 10, "naming trials"), gut.medRtWrong ? `wrong answers: ${(gut.medRtWrong / 1000).toFixed(1)}s` : "")}
        ${card("Song anchors", so.noteToCue.n ? `${pct(so.noteToCue.acc)} <small>note → tag</small>` : pct(so.acc), so.n >= 8 ? `Bare note → tag ${pct(so.noteToCue.acc)} (n=${so.noteToCue.n}) · tag → note ${pct(so.cueToNote.acc)} (n=${so.cueToNote.n}). Tag → note is mostly recognizing the song, so the calibration asks only note → tag since v5.` : needs(so.n, 8, "song-anchor trials"), so.byPc.filter((x) => x.n >= 2).sort((x, y) => x.acc - y.acc).slice(0, 4).map((x) => `${x.name} ${pct(x.acc)}`).join(" · "))}
        ${card("Hold it", hd.enoughCost ? pts(hd.toneCost.d) : "—", (hd.version === "note" ? "Same note or a different note. " : hd.current.n ? `Older cents version shown until the same/different-note version has 8 holds (${hd.current.n} so far). ` : "") + holdRead, `noise ${pct(hd.noise.acc)} (n=${hd.noise.n}) · stray notes ${pct(hd.tones.acc)} (n=${hd.tones.n})${hd.version === "note" ? (hd.bySemis.length ? " · different by " + hd.bySemis.map((x) => `${x.semis}st ${pct(x.acc)}`).join(" · ") : "") : hd.byCents.length ? " · " + hd.byCents.map((x) => `${x.cents}¢ ${pct(x.acc)}`).join(" · ") : ""}${hd.version === "note" && hd.cents.n ? ` — old cents version ${pct(hd.cents.acc)} (n=${hd.cents.n})` : ""}`)}
        ${card("Anchor precision", alx.n ? pct(alx.acc) : "—", alRead, alMeta)}
        ${card("Name or hold?", nh.n ? pts(nh.benefit ? nh.benefit.d : null) : "—", nhRead, nhMeta)}
        ${card("In tune?", tu.n ? pct(tu.acc) : "—", tuRead, tuMeta)}
        ${card("Timbre lock", tb.enough ? pts(tb.diff.d) : "—", tbRead, `piano ${pct(tb.piano.acc)} · sine ${pct(tb.sine.acc)} (n=${tb.sine.n})`)}
        ${card("Register cues", reg.spread != null ? pts(reg.spread) : "—", reg.spread == null ? "Needs ≥5 trials in two octaves." : reg.spread > 0.25 ? "Accuracy swings a lot by octave → you may be using <b>register</b> as a cue." : "Similar across octaves → you're hearing <b>chroma</b>, not height. ✓", reg.byOct.map((r) => `oct ${r.oct}: ${pct(r.acc)}`).join(" · "))}
        ${card("What key?", ky.n ? pct(ky.acc) : "—", ky.n >= 8 ? `Naming a chord or progression's key from its overall color (guessing 8%). Chords ${pct(ky.triad.acc)} (n=${ky.triad.n}) · progressions ${pct(ky.prog.acc)} (n=${ky.prog.n}).${ky.nWrong >= 4 ? ` Misses: ${ky.fifthMiss} a 4th/5th off (a related key), ${ky.semitoneMiss} a semitone off, ${ky.thirdMiss} a third off.` : ""}` : needs(ky.n, 8, "What key? questions"), ky.byKey.filter((x) => x.n >= 2).sort((x, y) => x.acc - y.acc).slice(0, 4).map((x) => `${x.name} ${pct(x.acc)}`).join(" · "))}
        ${ch.n ? card("Octave twins (retired)", pct(ch.acc), "Retired in v7 — too easy, and relative pitch could answer it. What key? replaced it.", ch.byOffset.filter((x) => x.n).map((x) => `${x.semis}st: ${pct(x.acc)}`).join(" · ")) : ""}
        ${card("Inner pitch", im.nSung ? `${im.meanBiasCents > 0 ? "+" : ""}${Math.round(im.meanBiasCents)}¢` : "—", im.nSung >= 5 ? `Your sung template runs ${Math.abs(im.meanBiasCents) < 15 ? "dead center" : im.meanBiasCents > 0 ? "<b>sharp</b>" : "<b>flat</b>"}; ${pct(im.within50)} within a quarter-tone (avg miss ${Math.round(im.meanAbsCents)}¢).` : `Turn on 🎤 singing to measure your internal template.${im.nSelf ? ` Self-rated "nailed it": ${pct(im.selfNailedRate)}.` : ""}`, [im.nSung ? `n=${im.nSung} sung` : "", im.nTimed >= 3 ? `time to find it: ${(im.medImagineMs / 1000).toFixed(1)}s median${im.medImagineMsHit != null && im.medImagineMsMiss != null ? ` (on target ${(im.medImagineMsHit / 1000).toFixed(1)}s · off ${(im.medImagineMsMiss / 1000).toFixed(1)}s)` : ""}` : ""].filter(Boolean).join(" · "))}
        ${card("Triangulate (retired)", ma.n ? pct(ma.acc) : "—", ma.n ? `Imagining an anchor and stepping out gave ${pct(ma.acc)} exact vs ${pct(a.stations.name.acc)} for plain naming — close guesses became off-by-ones. Retired in v5; Gut & check tests the same idea directly.` : "Retired in v5.", "")}
        ${ma.n >= 12 ? card("Mental anchors", ma.best.length ? ma.best[0].name : "—", ma.best.length >= 2 ? `Triangulating from an imagined note works best from <b>${ma.best.map((x) => x.name).join(", ")}</b> and worst from <b>${ma.worst.map((x) => x.name).join(", ")}</b>.` : needs(ma.byAnchor.filter((x) => x.n >= 3).length, 2, "anchors with 3+ Triangulate trials"), ma.byDist.map((x) => `${x.dist}st: ${pct(x.acc)}`).join(" · ")) : ""}
        <div class="cal-sec">Confusions</div>
        ${a.confusions.length ? `<div class="cal-conf">${a.confusions.map((c) => `<div><b>${c.from} → ${c.to}</b> ×${c.n} <span>${c.kind}</span></div>`).join("")}</div>${sh.nWrong >= 6 ? `<div class="cal-ins-m">Errors lean ${sh.meanSignedSemis > 0.3 ? "sharp" : sh.meanSignedSemis < -0.3 ? "flat" : "neither way"} (mean ${sh.meanSignedSemis.toFixed(2)} st).</div>` : ""}` : `<div class="cal-hint">No naming errors logged yet.</div>`}
        <div class="cal-sec">When you're sharpest</div>
        <div class="cal-ins-r">${lines.join("<br>") || "Needs a few more sessions."}</div>
        <div class="cal-sec">Program</div>
        <div class="cal-ins-m" style="margin-bottom:0.4rem">Next calibration${next.focus ? ` · extra reps on <b>${TITLE[next.focus]}</b>` : ""}:</div>
        <div class="cal-chips">${chips(Object.fromEntries(D.CAL_STATIONS.map((st) => [st, next.levels[st]])))}</div>
        <div class="cal-ins-m" style="margin:0.7rem 0 0.4rem">Drill levels (move inside drills + your ⏫/⏬):</div>
        <div class="cal-chips">${chips(Object.fromEntries(D.DRILLS.map((sk) => [sk, drillLevel(sk, next, data.sessions)])))}</div>
        <div class="cal-ins-m">Calibration levels move at most one step per day (≥80% up, ≤50% down); weak notes are oversampled.</div>
        <div class="cal-sec">Your data</div>
        <div class="cal-exp">
          <button class="cal-cta ghost-cta" id="cal-json">⬇ Export JSON</button>
          <button class="cal-cta ghost-cta" id="cal-csv">⬇ Export CSV</button>
          <button class="cal-cta ghost-cta" id="cal-syncnow">☁️ Sync now</button>
        </div>
        <div class="cal-ins-m" id="cal-exp-msg">Everything is saved on this device as you go and synced to your account. Export when you want me to analyze it.</div>
        ${a.misclicks.n ? `<div class="cal-ins-m">↩ ${a.misclicks.n} answer${a.misclicks.n > 1 ? "s" : ""} flagged as misclicks — left out of every number above (${a.misclicks.wereWrong} of them were wrong answers).</div>` : ""}
      </div>`;
    $("#cal-back").onclick = () => enter();
    $("#cal-json").onclick = async () => { msg("preparing…"); const b = await D.exportBundle(); await saveFile(`calibration-${D.localDate(Date.now())}.json`, JSON.stringify(b, null, 1), "application/json"); msg(`Exported ${b.trials.length} trials from ${b.sessions.length} sessions${b.pulledFromCloud ? ` (pulled ${b.pulledFromCloud} new from the cloud first)` : ""}.`); };
    $("#cal-csv").onclick = async () => { const b = await D.exportBundle(); await saveFile(`calibration-trials-${D.localDate(Date.now())}.csv`, D.trialsToCSV(b.trials), "text/csv"); msg(`Exported ${b.trials.length} trials as CSV.`); };
    $("#cal-syncnow").onclick = async () => {
      msg("syncing…");
      const { st, r } = await syncCore();
      if (r && r.ok && r.pulled) return renderInsights();                // new runs from the other device → redraw
      msg(r && r.ok ? `☁️ Synced — ↓${r.pulled} pulled, ↑${r.pushed} pushed.` : `Sync unavailable — ${(r && r.reason) || (st.signedIn ? "try again" : "sign in on the hub first")}.`);
    };
  }
  function msg(t) { const el = $("#cal-exp-msg"); if (el) el.textContent = t; }
  async function saveFile(name, text, type) {
    const blob = new Blob([text], { type });
    const mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    try {
      const file = new File([blob], name, { type });
      if (mobile && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; }
    } catch (_) {}
    const url = URL.createObjectURL(blob), el = document.createElement("a");
    el.href = url; el.download = name; document.body.appendChild(el); el.click(); el.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  // Leaving Lucas mode: stop audio, save whatever run was in progress.
  function exit() {
    endPractice();
    if (run) run.intent = run.intent || "exit";
    abort = true; clearTimers(); stopNoise(); done(null); flushWaits();
    if (run && run.mode === "calibration") endCalibration(false);
    stopMic();
  }

  return { enter, exit };
}
