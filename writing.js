// writing.js — ✍️ Writing: Lucas's songs and song ideas, and the album (private; opened
// from the AP Training Hub, separate from daily practice).
//
// Each song / idea is a page: title, concept / goal, instrumentation, key · time · tempo,
// the form (sections that can each change time, key, chords — "the bridge goes to 3/4"),
// notes (type or 🎤 dictate: "key of E flat, three four time, 96 bpm" fills those in),
// voice memos recorded right here, and files: sheet music, mp3 / demo, live recording.
// The album sits on top: its name, a to-do list, and the songs on it, in order.
//
// Storage: this device only (IndexedDB "pt-writing": items, files, meta). Not synced yet.

const NOTE = { c: "C", d: "D", e: "E", f: "F", g: "G", a: "A", b: "B" };
const STATUS = ["idea", "sketch", "writing", "done"];
const FILE_KINDS = [["sheet", "🎼", "Sheet music", "application/pdf,image/*"], ["audio", "🎧", "MP3 / demo", "audio/*"], ["live", "🎤", "Live recording", "audio/*,video/*"]];

const DB = (() => {
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open("pt-writing", 1);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore("items", { keyPath: "id" }); const f = d.createObjectStore("files", { keyPath: "id" }); f.createIndex("song", "songId"); d.createObjectStore("meta", { keyPath: "id" }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); setTimeout(() => rej(new Error("timeout")), 5000);
  }).catch((e) => { dbp = null; throw e; }));
  const run = async (store, mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); };
  return {
    all: (store) => run(store, "readonly", (s) => s.getAll()),
    get: (store, id) => run(store, "readonly", (s) => s.get(id)),
    put: (store, v) => run(store, "readwrite", (s) => s.put(v)),
    del: (store, id) => run(store, "readwrite", (s) => s.delete(id)),
    filesOf: (songId) => run("files", "readonly", (s) => s.index("song").getAll(songId)),
  };
})();

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`);
const esc = (t) => String(t == null ? "" : t).replace(/[<&"]/g, (c) => ({ "<": "&lt;", "&": "&amp;", '"': "&quot;" })[c]);
const when = (t) => new Date(t).toLocaleDateString([], { month: "short", day: "numeric", year: new Date(t).getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

// "key of E flat minor", "three four time", "time signature 6/8", "96 bpm", "tempo 120"
const WORDNUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, sixteen: 16 };
export function parseSpoken(text) {
  const t = String(text || "").toLowerCase().replace(/-/g, " "), out = {};
  const n = (w) => (/^\d+$/.test(w) ? +w : WORDNUM[w]);
  const ts = t.match(/\b(\d{1,2}|two|three|four|five|six|seven|nine|twelve)\s*(?:\/|over|\s)\s*(2|4|8|16|two|four|eight|sixteen)\b(?=\s*(?:time)\b)/) ||
    t.match(/time signature\s*(?:is\s*|of\s*)?(\d{1,2}|two|three|four|five|six|seven|nine|twelve)\s*(?:\/|over|\s)\s*(2|4|8|16|two|four|eight|sixteen)\b/) ||
    t.match(/\b(\d{1,2})\s*\/\s*(2|4|8|16)\b/);
  if (ts && n(ts[1]) && n(ts[2])) out.time = `${n(ts[1])}/${n(ts[2])}`;
  const k = t.match(/\bkey of ([a-g])\b\s*(flat|sharp|♭|#)?\s*(major|minor)?/) || t.match(/\bin ([a-g])\b\s*(flat|sharp)?\s*(major|minor)\b/);
  if (k) out.key = `${NOTE[k[1]]}${k[2] ? (/flat|♭/.test(k[2]) ? "b" : "#") : ""}${k[3] === "minor" ? " minor" : k[3] === "major" ? " major" : ""}`;
  const bpm = t.match(/\b(\d{2,3})\s*(?:bpm|beats per minute)\b/) || t.match(/\btempo\s*(?:of\s*|is\s*)?(\d{2,3})\b/);
  if (bpm) out.tempo = +bpm[1];
  return out;
}

export function openWriting(root, back, toast = () => {}) {
  let urls = [], rec = null, recog = null;
  const $ = (s) => root.querySelector(s);
  const cleanup = () => { urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; if (rec) { try { rec.mr.stop(); } catch (_) {} } if (recog) { try { recog.stop(); } catch (_) {} recog = null; } };
  const url = (blob) => { const u = URL.createObjectURL(blob); urls.push(u); return u; };
  const albumOf = async () => (await DB.get("meta", "album").catch(() => null)) || { id: "album", name: "The album", todo: [], order: [] };

  // ---- the list: album on top, then Songs | Ideas ----
  async function home(tab = "song") {
    cleanup();
    let items = [], files = [];
    try { [items, files] = await Promise.all([DB.all("items"), DB.all("files")]); } catch (_) { toast("Couldn't open the writing folder on this device"); }
    const al = await albumOf();
    const onAlbum = [...al.order.map((id) => items.find((x) => x.id === id)).filter((x) => x && x.album), ...items.filter((x) => x.album && !al.order.includes(x.id))];
    const icons = (id) => { const f = files.filter((x) => x.songId === id); return ["sheet", "audio", "live", "memo"].map((k) => (f.some((x) => x.kind === k) ? { sheet: "🎼", audio: "🎧", live: "🎤", memo: "🎙" }[k] : "")).join(""); };
    const list = items.filter((x) => x.kind === tab).sort((a, b) => b.updatedAt - a.updatedAt);
    root.innerHTML = `<div class="cal-stage jr wr">
        <div class="cal-top"><button class="cal-x" id="wr-back">‹</button><div class="cal-ins-h">✍️ Writing</div><div style="width:2rem"></div></div>
        <div class="wr-album">
          <input id="al-name" class="wr-al-name" value="${esc(al.name)}" aria-label="Album name">
          <div class="wr-sub">💿 ${onAlbum.length} song${onAlbum.length === 1 ? "" : "s"} on it</div>
          <div class="wr-h">To do</div>
          <div class="wr-todo">${al.todo.map((x) => `<label class="${x.done ? "done" : ""}"><input type="checkbox" data-td="${x.id}" ${x.done ? "checked" : ""}><span>${esc(x.t)}</span><button data-tdx="${x.id}" title="Remove">✕</button></label>`).join("")}
            <form id="td-add"><input id="td-in" placeholder="Add a to-do — e.g. finish the bridge of …"><button>＋</button></form></div>
          ${onAlbum.length ? `<div class="wr-h">Tracks</div><ol class="wr-tracks">${onAlbum.map((x, i) => `<li><span class="wr-n">${i + 1}.</span><button class="wr-open" data-open="${x.id}">${esc(x.title || "Untitled")}</button><span class="wr-st st-${x.status}">${x.status}</span><button data-mv="${i},-1"${i ? "" : " disabled"}>↑</button><button data-mv="${i},1"${i < onAlbum.length - 1 ? "" : " disabled"}>↓</button></li>`).join("")}</ol>` : `<div class="wr-sub">Tick “On the album” on a song to add it here.</div>`}
        </div>
        <div class="jr-ctl"><button class="cal-cta" id="wr-new-idea">＋ New idea</button><button class="cal-cta ghost-cta" id="wr-new-song">＋ New song</button></div>
        <div class="wr-tabs"><button data-tab="song" class="${tab === "song" ? "on" : ""}">Songs (${items.filter((x) => x.kind === "song").length})</button><button data-tab="idea" class="${tab === "idea" ? "on" : ""}">Ideas (${items.filter((x) => x.kind === "idea").length})</button></div>
        <div class="wr-list">${list.length ? list.map((x) => `<button class="wr-card" data-open="${x.id}"><b>${esc(x.title || "Untitled")}</b><span class="wr-st st-${x.status}">${x.status}</span>${x.album ? `<span class="wr-st">💿</span>` : ""}
            <i>${esc((x.concept || x.notes || "").slice(0, 90))}</i><em>${[[x.key, x.time, x.tempo ? `${x.tempo} bpm` : ""].filter(Boolean).join(" · "), icons(x.id), when(x.updatedAt)].filter(Boolean).join(" · ")}</em></button>`).join("")
          : `<div class="cal-hint">${tab === "song" ? "No songs yet — ＋ New song, or turn an idea into a song." : "No ideas yet. ＋ New idea: a melody, a progression, a title, a memo."}</div>`}</div>
        <div class="cal-hint">Kept on this device only for now.</div>
      </div>`;
    $("#wr-back").onclick = () => { cleanup(); back(); };
    const saveAl = () => DB.put("meta", al).catch(() => toast("Couldn't save"));
    $("#al-name").onchange = (e) => { al.name = e.target.value.trim() || "The album"; saveAl(); };
    $("#td-add").onsubmit = (e) => { e.preventDefault(); const v = $("#td-in").value.trim(); if (!v) return; al.todo.push({ id: uid(), t: v, done: false }); saveAl().then(() => home(tab)); };
    root.querySelectorAll("[data-td]").forEach((b) => (b.onchange = () => { const x = al.todo.find((y) => y.id === b.dataset.td); x.done = b.checked; b.closest("label").classList.toggle("done", b.checked); saveAl(); }));
    root.querySelectorAll("[data-tdx]").forEach((b) => (b.onclick = (e) => { e.preventDefault(); al.todo = al.todo.filter((y) => y.id !== b.dataset.tdx); saveAl().then(() => home(tab)); }));
    root.querySelectorAll("[data-mv]").forEach((b) => (b.onclick = () => { const [i, d] = b.dataset.mv.split(",").map(Number), ids = onAlbum.map((x) => x.id); [ids[i], ids[i + d]] = [ids[i + d], ids[i]]; al.order = ids; saveAl().then(() => home(tab)); }));
    root.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => home(b.dataset.tab)));
    root.querySelectorAll("[data-open]").forEach((b) => (b.onclick = () => page(b.dataset.open)));
    const create = async (kind) => { const x = { id: uid(), kind, title: "", status: kind === "song" ? "sketch" : "idea", album: false, concept: "", instruments: "", key: "", time: "", tempo: null, form: [], notes: "", createdAt: Date.now(), updatedAt: Date.now() }; await DB.put("items", x).catch(() => {}); page(x.id, true); };
    $("#wr-new-idea").onclick = () => create("idea"); $("#wr-new-song").onclick = () => create("song");
  }

  // ---- one song / idea ----
  async function page(id, fresh = false) {
    cleanup();
    const x = await DB.get("items", id).catch(() => null); if (!x) return home();
    const files = await DB.filesOf(id).catch(() => []);
    let t = null;
    const save = () => { clearTimeout(t); t = setTimeout(() => { x.updatedAt = Date.now(); DB.put("items", x).catch(() => toast("Couldn't save")); }, 350); };
    const filesIn = (kind) => files.filter((f) => f.kind === kind).sort((a, b) => a.at - b.at);
    const fileRow = (f) => {
      const u = url(f.blob), isAudio = /^audio|^video/.test(f.blob.type || "") || f.kind !== "sheet", isImg = /^image/.test(f.blob.type || "");
      return `<div class="wr-file"><div class="wr-file-h"><input data-fname="${f.id}" value="${esc(f.name)}"><span>${when(f.at)}${f.dur ? ` · ${mmss(f.dur)}` : ""}</span><button data-fdel="${f.id}" title="Delete">🗑</button></div>
        ${isImg ? `<a href="${u}" target="_blank" rel="noopener"><img src="${u}" alt=""></a>` : isAudio && f.kind !== "sheet" ? `<audio controls preload="metadata" src="${u}"></audio>` : `<a class="wr-link" href="${u}" target="_blank" rel="noopener">Open ${esc(f.name)} ↗</a>`}</div>`;
    };
    const sec = (s, i) => `<div class="wr-sec"><input data-s="${i},name" value="${esc(s.name)}" placeholder="A / verse / bridge"><input data-s="${i},bars" value="${esc(s.bars)}" placeholder="bars" inputmode="numeric"><input data-s="${i},time" value="${esc(s.time)}" placeholder="time"><input data-s="${i},key" value="${esc(s.key)}" placeholder="key">
        <textarea data-s="${i},chords" placeholder="Chords / melody / what happens">${esc(s.chords)}</textarea><button data-sdel="${i}" title="Remove">✕</button></div>`;
    root.innerHTML = `<div class="cal-stage jr wr">
        <div class="cal-top"><button class="cal-x" id="wr-back">‹</button><div style="flex:1"></div><button class="cal-x" id="wr-del" title="Delete">🗑</button></div>
        <input id="w-title" class="wr-title" value="${esc(x.title)}" placeholder="${x.kind === "song" ? "Song title" : "Name the idea (or leave it)"}">
        <div class="wr-meta">
          <div class="wr-seg">${["idea", "song"].map((k) => `<button data-kind="${k}" class="${x.kind === k ? "on" : ""}">${k === "idea" ? "💡 Idea" : "🎵 Song"}</button>`).join("")}</div>
          <select id="w-status">${STATUS.map((s) => `<option${x.status === s ? " selected" : ""}>${s}</option>`).join("")}</select>
          <label class="wr-chk"><input type="checkbox" id="w-album" ${x.album ? "checked" : ""}> 💿 On the album</label>
        </div>
        <div class="wr-h">Concept / goal</div><textarea id="w-concept" placeholder="What is this song about, what's it trying to do?">${esc(x.concept)}</textarea>
        <div class="wr-h">Instrumentation</div><input id="w-inst" value="${esc(x.instruments)}" placeholder="e.g. piano trio + voice, strings on the bridge">
        <div class="wr-3"><label>Key<input id="w-key" value="${esc(x.key)}" placeholder="Eb major"></label><label>Time<input id="w-time" value="${esc(x.time)}" placeholder="4/4"></label><label>Tempo<input id="w-tempo" value="${x.tempo || ""}" placeholder="bpm" inputmode="numeric"></label></div>
        <div class="wr-h">Form</div><div id="w-form">${(x.form || []).map(sec).join("")}</div><button class="wr-add" id="w-sadd">＋ Section</button>
        <div class="wr-h">Notes <button class="wr-mic" id="w-dict">🎤 Dictate</button></div>
        <textarea id="w-notes" class="wr-notes" placeholder="Melody ideas, harmony, lyrics, what's next… or tap 🎤 and say it (“key of E flat, three four time, 96 bpm…”)">${esc(x.notes)}</textarea>
        <div class="wr-h">Voice memos</div><div id="w-memos">${filesIn("memo").map(fileRow).join("")}</div>
        <button class="cal-cta ghost-cta" id="w-rec">🎙 Record a memo</button>
        ${FILE_KINDS.map(([k, ic, label, acc]) => `<div class="wr-h">${ic} ${label}</div>${filesIn(k).map(fileRow).join("")}<label class="wr-add">＋ Add ${label.toLowerCase()}<input type="file" data-up="${k}" accept="${acc}" hidden></label>`).join("")}
        <div class="cal-hint">Created ${when(x.createdAt)} · kept on this device only</div>
      </div>`;
    $("#wr-back").onclick = () => { clearTimeout(t); x.updatedAt = Date.now(); DB.put("items", x).catch(() => {}).then(() => home(x.kind)); };
    $("#wr-del").onclick = async () => {
      if (!confirm(`Delete “${x.title || "Untitled"}” and its ${files.length} file${files.length === 1 ? "" : "s"}?`)) return;
      for (const f of files) await DB.del("files", f.id).catch(() => {});
      await DB.del("items", x.id).catch(() => {}); home(x.kind);
    };
    const bind = (sel, key, fn = (v) => v) => { $(sel).oninput = (e) => { x[key] = fn(e.target.value); save(); }; };
    bind("#w-title", "title"); bind("#w-concept", "concept"); bind("#w-inst", "instruments"); bind("#w-key", "key"); bind("#w-time", "time"); bind("#w-notes", "notes");
    bind("#w-tempo", "tempo", (v) => (+v > 0 ? Math.round(+v) : null));
    $("#w-status").onchange = (e) => { x.status = e.target.value; save(); };
    $("#w-album").onchange = (e) => { x.album = e.target.checked; save(); };
    root.querySelectorAll("[data-kind]").forEach((b) => (b.onclick = () => { x.kind = b.dataset.kind; if (x.kind === "song" && x.status === "idea") x.status = "sketch"; save(); root.querySelectorAll("[data-kind]").forEach((y) => y.classList.toggle("on", y === b)); $("#w-status").value = x.status; }));
    // form sections
    const formWire = () => {
      root.querySelectorAll("[data-s]").forEach((el) => (el.oninput = () => { const [i, k] = el.dataset.s.split(","); x.form[+i][k] = el.value; save(); }));
      root.querySelectorAll("[data-sdel]").forEach((b) => (b.onclick = () => { x.form.splice(+b.dataset.sdel, 1); save(); $("#w-form").innerHTML = x.form.map(sec).join(""); formWire(); }));
    };
    formWire();
    $("#w-sadd").onclick = () => { const last = x.form.at(-1); x.form.push({ name: ["A", "B", "Bridge", "A", "Outro"][x.form.length] || "", bars: "8", time: (last && last.time) || x.time || "", key: (last && last.key) || x.key || "", chords: "" }); save(); $("#w-form").innerHTML = x.form.map(sec).join(""); formWire(); };
    // dictation → notes, and key / time / tempo picked out of what he says
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    $("#w-dict").onclick = () => {
      if (!SR) return toast("Dictation isn't available in this browser — try Chrome or Safari");
      if (recog) { recog.stop(); return; }
      const r = new SR(); recog = r; r.lang = "en-US"; r.continuous = true; r.interimResults = false;
      $("#w-dict").textContent = "■ Stop"; $("#w-dict").classList.add("on");
      r.onresult = (e) => {
        for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) {
          const said = e.results[i][0].transcript.trim(); if (!said) continue;
          x.notes = (x.notes ? `${x.notes.replace(/\s+$/, "")}\n` : "") + said.charAt(0).toUpperCase() + said.slice(1);
          $("#w-notes").value = x.notes;
          const got = parseSpoken(said), set = [];
          if (got.key && !x.key) { x.key = got.key; $("#w-key").value = got.key; set.push(got.key); }
          if (got.time && !x.time) { x.time = got.time; $("#w-time").value = got.time; set.push(got.time); }
          if (got.tempo && !x.tempo) { x.tempo = got.tempo; $("#w-tempo").value = got.tempo; set.push(`${got.tempo} bpm`); }
          if (set.length) toast(`Noted: ${set.join(" · ")}`);
          save();
        }
      };
      r.onerror = (e) => { if (e.error === "not-allowed") toast("Mic blocked for dictation"); };
      r.onend = () => { recog = null; const b = $("#w-dict"); if (b) { b.textContent = "🎤 Dictate"; b.classList.remove("on"); } };
      try { r.start(); } catch (_) { recog = null; }
    };
    // voice memo
    $("#w-rec").onclick = async () => {
      if (rec) { rec.mr.stop(); return; }
      let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (_) { return toast("No mic"); }
      const mr = new MediaRecorder(stream), chunks = [], t0 = Date.now();
      rec = { mr, iv: setInterval(() => { const b = $("#w-rec"); if (b) b.textContent = `■ Stop · ${mmss((Date.now() - t0) / 1000)}`; }, 250) };
      $("#w-rec").textContent = "■ Stop · 0:00"; $("#w-rec").classList.add("rec");
      mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      mr.onstop = async () => {
        clearInterval(rec.iv); rec = null; stream.getTracks().forEach((tr) => tr.stop());
        if (!chunks.length) return;
        const f = { id: uid(), songId: x.id, kind: "memo", name: `Memo ${filesIn("memo").length + 1}`, blob: new Blob(chunks, { type: mr.mimeType || "audio/webm" }), at: Date.now(), dur: (Date.now() - t0) / 1000 };
        try { await DB.put("files", f); } catch (_) { return toast("Couldn't save the memo"); }
        x.updatedAt = Date.now(); await DB.put("items", x).catch(() => {}); page(x.id);
      };
      mr.start(1000);
    };
    // files
    root.querySelectorAll("[data-up]").forEach((inp) => (inp.onchange = async () => {
      const file = inp.files && inp.files[0]; if (!file) return;
      try { await DB.put("files", { id: uid(), songId: x.id, kind: inp.dataset.up, name: file.name, blob: file, at: Date.now() }); } catch (_) { return toast("Couldn't save the file"); }
      x.updatedAt = Date.now(); await DB.put("items", x).catch(() => {}); page(x.id);
    }));
    root.querySelectorAll("[data-fname]").forEach((el) => (el.onchange = async () => { const f = files.find((y) => y.id === el.dataset.fname); f.name = el.value.trim() || f.name; await DB.put("files", f).catch(() => {}); }));
    root.querySelectorAll("[data-fdel]").forEach((b) => (b.onclick = async () => { const f = files.find((y) => y.id === b.dataset.fdel); if (!confirm(`Delete ${f.name}?`)) return; await DB.del("files", f.id).catch(() => {}); page(x.id); }));
    if (fresh) $("#w-title").focus();
  }

  home();
}
