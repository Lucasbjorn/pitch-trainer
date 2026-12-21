// writing.js — ✍️ Writing: Lucas's songs and song ideas (private; opened from the AP
// Training Hub, separate from daily practice).
//
// Folders by purpose — 💿 the album (with its to-do list and track order), 🎓 the
// songwriting class, 🎵 just a song, ❔ not sure yet, and any he adds. Drag a card onto a
// folder to move it; drag album tracks to reorder; drop files onto a song to attach them.
//
// Each song / idea is a page that starts with the two things he wants to write down:
// WHAT it's about (the concept) and HOW he's going about writing it. Then what it's for,
// when he wrote it, cowriters, tags; instrumentation, key · time · tempo; the form
// (sections that can each change time, key, chords — "the bridge goes to 3/4"); notes
// (type or 🎤 dictate: "key of E flat, three four time, 96 bpm" fills those in); voice
// memos recorded right here; files: sheet music, mp3 / demo, live recording.
//
// Storage: this device only (IndexedDB "pt-writing": items, files, meta). Not synced yet.

const NOTE = { c: "C", d: "D", e: "E", f: "F", g: "G", a: "A", b: "B" };
const STATUS = ["idea", "sketch", "writing", "done"];
const FILE_KINDS = [["sheet", "🎼", "Sheet music", "application/pdf,image/*"], ["audio", "🎧", "MP3 / demo", "audio/*"], ["live", "🎤", "Live recording", "audio/*,video/*"]];
const FOLDERS0 = [{ id: "album", name: "The album", icon: "💿", album: true }, { id: "class", name: "Songwriting class", icon: "🎓" }, { id: "song", name: "Just a song", icon: "🎵" }];
const UNSURE = { id: "", name: "Not sure yet", icon: "❔" };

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
const month = (ym) => (ym ? new Date(`${ym}-15T12:00:00`).toLocaleDateString([], { month: "short", year: "numeric" }) : "");
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const thisMonth = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
// Every song gets its own colour, from its id.
const hue = (id) => [...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
const cover = (id) => { const h = hue(id); return `linear-gradient(135deg, hsl(${h} 72% 58%), hsl(${(h + 48) % 360} 70% 44%))`; };
const kindOfFile = (f) => (/^image\/|pdf$/.test(f.type) || /\.(pdf|png|jpe?g|gif|webp|heic)$/i.test(f.name) ? "sheet" : /live/i.test(f.name) ? "live" : "audio");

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
  let urls = [], rec = null, recog = null, view = { folder: "all", sort: "recent" };
  const $ = (s) => root.querySelector(s);
  const cleanup = () => { urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; if (rec) { try { rec.mr.stop(); } catch (_) {} } if (recog) { try { recog.stop(); } catch (_) {} recog = null; } };
  const url = (blob) => { const u = URL.createObjectURL(blob); urls.push(u); return u; };
  const albumOf = async () => (await DB.get("meta", "album").catch(() => null)) || { id: "album", name: "The album", todo: [], order: [] };
  const foldersOf = async () => { const f = await DB.get("meta", "folders").catch(() => null); return f && Array.isArray(f.list) ? f : { id: "folders", list: FOLDERS0.map((x) => ({ ...x })) }; };
  // older pages: "on the album" was a checkbox
  const norm = (x) => { if (x.folder === undefined) x.folder = x.album ? "album" : x.kind === "song" ? "song" : ""; delete x.album; x.cowriters = x.cowriters || []; x.tags = x.tags || []; return x; };
  const chips = (arr, field) => `<div class="wr-chips" data-chips="${field}">${arr.map((v, i) => `<span>${esc(v)}<button data-chipx="${field},${i}" aria-label="Remove">×</button></span>`).join("")}<input data-chipin="${field}" list="dl-${field}" placeholder="${field === "cowriters" ? "＋ cowriter" : "＋ tag"}"></div>`;

  // ---- the shelf: album on top, folders by purpose, cards ----
  async function home() {
    cleanup();
    let items = [], files = [];
    try { [items, files] = await Promise.all([DB.all("items"), DB.all("files")]); } catch (_) { toast("Couldn't open the writing folder on this device"); }
    items.forEach(norm);
    const al = await albumOf(), F = await foldersOf(), fAlbum = F.list.find((f) => f.album);
    if (fAlbum) fAlbum.name = al.name;
    const folders = [...F.list, UNSURE], fOf = (id) => folders.find((f) => f.id === (id || "")) || UNSURE;
    const onAlbum = fAlbum ? [...al.order.map((id) => items.find((x) => x.id === id)).filter((x) => x && x.folder === fAlbum.id), ...items.filter((x) => x.folder === fAlbum.id && !al.order.includes(x.id))] : [];
    const icons = (id) => { const f = files.filter((x) => x.songId === id); return ["sheet", "audio", "live", "memo"].filter((k) => f.some((x) => x.kind === k)).map((k) => ({ sheet: "🎼", audio: "🎧", live: "🎤", memo: "🎙" })[k]).join(""); };
    const shown = items.filter((x) => (view.folder === "all" ? true : view.folder === "ideas" ? x.kind === "idea" : (x.folder || "") === view.folder));
    const sorters = { recent: (a, b) => b.updatedAt - a.updatedAt, written: (a, b) => (b.written || "").localeCompare(a.written || "") || b.updatedAt - a.updatedAt, title: (a, b) => (a.title || "~").localeCompare(b.title || "~"), status: (a, b) => STATUS.indexOf(b.status) - STATUS.indexOf(a.status) || b.updatedAt - a.updatedAt };
    shown.sort(sorters[view.sort] || sorters.recent);
    const count = (id) => items.filter((x) => (id === "ideas" ? x.kind === "idea" : (x.folder || "") === id)).length;
    const showAlbum = fAlbum && (view.folder === "all" || view.folder === fAlbum.id);
    const cur = view.folder === "all" || view.folder === "ideas" ? null : fOf(view.folder);
    root.innerHTML = `<div class="cal-stage jr wr">
        <div class="cal-top"><button class="cal-x" id="wr-back">‹</button><div class="cal-ins-h">✍️ Writing</div><div style="width:2rem"></div></div>
        <div class="wr-hero"><button id="wr-new-idea">💡 New idea</button><button id="wr-new-song">🎵 New song</button></div>
        ${showAlbum ? `<div class="wr-album">
          <input id="al-name" class="wr-al-name" value="${esc(al.name)}" aria-label="Album name">
          <div class="wr-sub">💿 ${onAlbum.length} song${onAlbum.length === 1 ? "" : "s"} on it</div>
          <div class="wr-h">To do</div>
          <div class="wr-todo">${al.todo.map((x) => `<label class="${x.done ? "done" : ""}"><input type="checkbox" data-td="${x.id}" ${x.done ? "checked" : ""}><span>${esc(x.t)}</span><button data-tdx="${x.id}" title="Remove">✕</button></label>`).join("")}
            <form id="td-add"><input id="td-in" placeholder="Add a to-do — e.g. finish the bridge of …"><button>＋</button></form></div>
          ${onAlbum.length ? `<div class="wr-h">Tracks <span class="wr-hint">drag to reorder</span></div><ol class="wr-tracks">${onAlbum.map((x, i) => `<li draggable="true" data-trk="${i}"><span class="wr-n">${i + 1}</span><i class="wr-dot" style="background:${cover(x.id)}"></i><button class="wr-open" data-open="${x.id}">${esc(x.title || "Untitled")}</button><span class="wr-st st-${x.status}">${x.status}</span><button data-mv="${i},-1"${i ? "" : " disabled"} aria-label="Up">↑</button><button data-mv="${i},1"${i < onAlbum.length - 1 ? "" : " disabled"} aria-label="Down">↓</button></li>`).join("")}</ol>` : `<div class="wr-sub">Drag a song onto 💿 below, or pick “${esc(al.name)}” on its page.</div>`}
        </div>` : ""}
        <div class="wr-pills">
          <button data-f="all" class="${view.folder === "all" ? "on" : ""}">All <b>${items.length}</b></button>
          ${folders.map((f) => `<button data-f="${f.id}" data-drop="${f.id}" class="${view.folder === f.id ? "on" : ""}">${f.icon} ${esc(f.name)} <b>${count(f.id)}</b></button>`).join("")}
          <button data-f="ideas" class="${view.folder === "ideas" ? "on" : ""}">💡 Ideas <b>${count("ideas")}</b></button>
          <button id="wr-addf" class="wr-addf">＋ Folder</button>
        </div>
        <div class="wr-bar"><span>${cur ? `${cur.icon} ${esc(cur.name)}${cur.id && !cur.album ? ` <button id="wr-renf" title="Rename">✎</button>` : ""}` : view.folder === "ideas" ? "💡 Ideas" : "Everything"}</span>
          <select id="wr-sort">${[["recent", "Recently touched"], ["written", "When written"], ["title", "Title"], ["status", "Furthest along"]].map(([k, l]) => `<option value="${k}"${view.sort === k ? " selected" : ""}>${l}</option>`).join("")}</select></div>
        <div class="wr-grid">${shown.length ? shown.map((x) => { const f = fOf(x.folder); return `<div class="wr-card" role="button" tabindex="0" draggable="true" data-open="${x.id}" data-drag="${x.id}">
            <div class="wr-cov" style="background:${cover(x.id)}"><b>${esc(x.title || (x.kind === "idea" ? "Untitled idea" : "Untitled"))}</b><span class="wr-st st-${x.status}">${x.status}</span></div>
            <div class="wr-body">${x.concept ? `<i>${esc(x.concept.slice(0, 110))}</i>` : x.how ? `<i>${esc(x.how.slice(0, 110))}</i>` : ""}
              <em>${[`${f.icon} ${esc(f.name)}`, x.written ? month(x.written) : "", x.cowriters.length ? `w/ ${esc(x.cowriters.join(", "))}` : "", icons(x.id)].filter(Boolean).join(" · ")}</em>
              ${x.tags.length ? `<span class="wr-tags">${x.tags.map((t) => `<span>#${esc(t)}</span>`).join("")}</span>` : ""}</div></div>`; }).join("")
          : `<div class="cal-hint wr-empty">${items.length ? "Nothing here yet — drag a song onto this folder, or start one." : "Your songs and ideas will live here. Start with 💡 New idea — a melody, a progression, a title, a memo."}</div>`}</div>
        <div class="cal-hint">Kept on this device only for now.</div>
      </div>`;
    $("#wr-back").onclick = () => { cleanup(); back(); };
    const create = async (kind) => {
      const folder = cur ? cur.id : kind === "song" ? "" : "";
      const x = { id: uid(), kind, title: "", status: kind === "song" ? "sketch" : "idea", folder, written: thisMonth(), cowriters: [], tags: [], concept: "", how: "", instruments: "", key: "", time: "", tempo: null, form: [], notes: "", createdAt: Date.now(), updatedAt: Date.now() };
      await DB.put("items", x).catch(() => {}); page(x.id, true);
    };
    $("#wr-new-idea").onclick = () => create("idea"); $("#wr-new-song").onclick = () => create("song");
    root.querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => { view.folder = b.dataset.f; home(); }));
    $("#wr-sort").onchange = (e) => { view.sort = e.target.value; home(); };
    $("#wr-addf").onclick = async () => {
      const name = (prompt("New folder — what's it for? (e.g. Co-writes, Film, Kids' songs)") || "").trim(); if (!name) return;
      const icon = (prompt("An emoji for it?", "📁") || "📁").trim().slice(0, 4) || "📁";
      F.list.push({ id: uid().slice(0, 8), name, icon }); await DB.put("meta", F).catch(() => {}); view.folder = F.list.at(-1).id; home();
    };
    const ren = $("#wr-renf"); if (ren) ren.onclick = async () => { const f = F.list.find((y) => y.id === cur.id), name = (prompt("Rename the folder", f.name) || "").trim(); if (!name) return; f.name = name; await DB.put("meta", F).catch(() => {}); home(); };
    root.querySelectorAll("[data-open]").forEach((b) => { b.onclick = () => page(b.dataset.open); b.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); page(b.dataset.open); } }; });
    // drag a card onto a folder
    root.querySelectorAll("[data-drag]").forEach((el) => (el.ondragstart = (e) => { e.dataTransfer.setData("text/wr-id", el.dataset.drag); e.dataTransfer.effectAllowed = "move"; root.classList.add("wr-dragging"); }));
    root.querySelectorAll("[data-drag]").forEach((el) => (el.ondragend = () => root.classList.remove("wr-dragging")));
    root.querySelectorAll("[data-drop]").forEach((p) => {
      p.ondragover = (e) => { if ([...e.dataTransfer.types].includes("text/wr-id")) { e.preventDefault(); p.classList.add("over"); } };
      p.ondragleave = () => p.classList.remove("over");
      p.ondrop = async (e) => {
        e.preventDefault(); p.classList.remove("over"); root.classList.remove("wr-dragging");
        const x = items.find((y) => y.id === e.dataTransfer.getData("text/wr-id")); if (!x) return;
        x.folder = p.dataset.drop; x.updatedAt = Date.now(); await DB.put("items", x).catch(() => {}); toast(`→ ${fOf(x.folder).icon} ${fOf(x.folder).name}`); home();
      };
    });
    if (!showAlbum) return;
    const saveAl = () => DB.put("meta", al).catch(() => toast("Couldn't save"));
    $("#al-name").onchange = (e) => { al.name = e.target.value.trim() || "The album"; saveAl(); };
    $("#td-add").onsubmit = (e) => { e.preventDefault(); const v = $("#td-in").value.trim(); if (!v) return; al.todo.push({ id: uid(), t: v, done: false }); saveAl().then(() => home()); };
    root.querySelectorAll("[data-td]").forEach((b) => (b.onchange = () => { const x = al.todo.find((y) => y.id === b.dataset.td); x.done = b.checked; b.closest("label").classList.toggle("done", b.checked); saveAl(); }));
    root.querySelectorAll("[data-tdx]").forEach((b) => (b.onclick = (e) => { e.preventDefault(); al.todo = al.todo.filter((y) => y.id !== b.dataset.tdx); saveAl().then(() => home()); }));
    const move = (i, j) => { const ids = onAlbum.map((x) => x.id), [m] = ids.splice(i, 1); ids.splice(j, 0, m); al.order = ids; saveAl().then(() => home()); };
    root.querySelectorAll("[data-mv]").forEach((b) => (b.onclick = () => { const [i, d] = b.dataset.mv.split(",").map(Number); move(i, i + d); }));
    root.querySelectorAll("[data-trk]").forEach((li) => {
      li.ondragstart = (e) => { e.dataTransfer.setData("text/wr-trk", li.dataset.trk); e.stopPropagation(); };
      li.ondragover = (e) => { if ([...e.dataTransfer.types].includes("text/wr-trk")) { e.preventDefault(); li.classList.add("over"); } };
      li.ondragleave = () => li.classList.remove("over");
      li.ondrop = (e) => { e.preventDefault(); li.classList.remove("over"); const i = +e.dataTransfer.getData("text/wr-trk"), j = +li.dataset.trk; if (i !== j) move(i, j); };
    });
  }

  // ---- one song / idea ----
  async function page(id, fresh = false) {
    cleanup();
    const x = await DB.get("items", id).catch(() => null); if (!x) return home();
    norm(x);
    const [files, F, al, all] = await Promise.all([DB.filesOf(id).catch(() => []), foldersOf(), albumOf(), DB.all("items").catch(() => [])]);
    const fAlbum = F.list.find((f) => f.album); if (fAlbum) fAlbum.name = al.name;
    const folders = [...F.list, UNSURE];
    const known = (field) => [...new Set(all.flatMap((y) => y[field] || []))].filter((v) => !(x[field] || []).includes(v));
    let t = null;
    const save = () => { clearTimeout(t); t = setTimeout(() => { x.updatedAt = Date.now(); DB.put("items", x).catch(() => toast("Couldn't save")); }, 350); };
    const filesIn = (kind) => files.filter((f) => f.kind === kind).sort((a, b) => a.at - b.at);
    const fileRow = (f) => {
      const u = url(f.blob), isImg = /^image/.test(f.blob.type || "");
      return `<div class="wr-file"><div class="wr-file-h"><input data-fname="${f.id}" value="${esc(f.name)}"><span>${when(f.at)}${f.dur ? ` · ${mmss(f.dur)}` : ""}</span><button data-fdel="${f.id}" title="Delete">🗑</button></div>
        ${isImg ? `<a href="${u}" target="_blank" rel="noopener"><img src="${u}" alt=""></a>` : f.kind !== "sheet" ? `<audio controls preload="metadata" src="${u}"></audio>` : `<a class="wr-link" href="${u}" target="_blank" rel="noopener">Open ${esc(f.name)} ↗</a>`}</div>`;
    };
    const sec = (s, i) => `<div class="wr-sec" draggable="true" data-sec="${i}"><span class="wr-grip" title="Drag to reorder">⋮⋮</span><input data-s="${i},name" value="${esc(s.name)}" placeholder="A / verse / bridge"><input data-s="${i},bars" value="${esc(s.bars)}" placeholder="bars" inputmode="numeric"><input data-s="${i},time" value="${esc(s.time)}" placeholder="time"><input data-s="${i},key" value="${esc(s.key)}" placeholder="key">
        <textarea data-s="${i},chords" placeholder="Chords / melody / what happens">${esc(s.chords)}</textarea><button data-sdel="${i}" title="Remove">✕</button></div>`;
    root.innerHTML = `<div class="cal-stage jr wr wr-page">
        <div class="wr-pcov" style="background:${cover(x.id)}">
          <div class="cal-top"><button class="cal-x" id="wr-back">‹</button><div style="flex:1"></div><button class="cal-x" id="wr-del" title="Delete">🗑</button></div>
          <input id="w-title" class="wr-title" value="${esc(x.title)}" placeholder="${x.kind === "song" ? "Song title" : "Name the idea (or leave it)"}">
          <div class="wr-seg">${["idea", "song"].map((k) => `<button data-kind="${k}" class="${x.kind === k ? "on" : ""}">${k === "idea" ? "💡 Idea" : "🎵 Song"}</button>`).join("")}<select id="w-status">${STATUS.map((s) => `<option${x.status === s ? " selected" : ""}>${s}</option>`).join("")}</select></div>
        </div>
        <div class="wr-big"><label for="w-concept">What it's about</label><textarea id="w-concept" placeholder="The concept — what this song is, what it's trying to say or do.">${esc(x.concept)}</textarea></div>
        <div class="wr-big"><label for="w-how">How I'm writing it</label><textarea id="w-how" placeholder="A couple of lines on the approach — e.g. melody first from a voice memo; a contrafact on Stella; lyric before music; one chord a bar…">${esc(x.how)}</textarea></div>
        <div class="wr-h">It's for</div>
        <div class="wr-for">${folders.map((f) => `<button data-for="${f.id}" class="${(x.folder || "") === f.id ? "on" : ""}">${f.icon} ${esc(f.name)}</button>`).join("")}</div>
        <div class="wr-3 wr-2"><label>Written<input id="w-written" type="month" value="${esc(x.written || "")}"></label><label>Cowriters${chips(x.cowriters, "cowriters")}</label></div>
        <div class="wr-h">Tags</div>${chips(x.tags, "tags")}
        <datalist id="dl-cowriters">${known("cowriters").map((v) => `<option value="${esc(v)}">`).join("")}</datalist><datalist id="dl-tags">${known("tags").map((v) => `<option value="${esc(v)}">`).join("")}</datalist>
        <div class="wr-h">Instrumentation</div><input id="w-inst" value="${esc(x.instruments)}" placeholder="e.g. piano trio + voice, strings on the bridge">
        <div class="wr-3"><label>Key<input id="w-key" value="${esc(x.key)}" placeholder="Eb major"></label><label>Time<input id="w-time" value="${esc(x.time)}" placeholder="4/4"></label><label>Tempo<input id="w-tempo" value="${x.tempo || ""}" placeholder="bpm" inputmode="numeric"></label></div>
        <div class="wr-h">Form <span class="wr-hint">drag ⋮⋮ to reorder</span></div><div id="w-form">${(x.form || []).map(sec).join("")}</div><button class="wr-add" id="w-sadd">＋ Section</button>
        <div class="wr-h">Notes <button class="wr-mic" id="w-dict">🎤 Dictate</button></div>
        <textarea id="w-notes" class="wr-notes" placeholder="Melody ideas, harmony, lyrics, what's next… or tap 🎤 and say it (“key of E flat, three four time, 96 bpm…”)">${esc(x.notes)}</textarea>
        <div class="wr-h">Voice memos</div><div id="w-memos">${filesIn("memo").map(fileRow).join("")}</div>
        <button class="cal-cta ghost-cta" id="w-rec">🎙 Record a memo</button>
        ${FILE_KINDS.map(([k, ic, label, acc]) => `<div class="wr-h">${ic} ${label}</div>${filesIn(k).map(fileRow).join("")}<label class="wr-add">＋ Add ${label.toLowerCase()}<input type="file" data-up="${k}" accept="${acc}" hidden></label>`).join("")}
        <div class="cal-hint">Drop files anywhere on this page to attach them · created ${when(x.createdAt)} · kept on this device only</div>
        <div class="wr-dropzone" id="wr-dz">Drop to attach</div>
      </div>`;
    const leave = () => { clearTimeout(t); x.updatedAt = Date.now(); return DB.put("items", x).catch(() => {}); };
    $("#wr-back").onclick = () => leave().then(() => home());
    $("#wr-del").onclick = async () => {
      if (!confirm(`Delete “${x.title || "Untitled"}” and its ${files.length} file${files.length === 1 ? "" : "s"}?`)) return;
      for (const f of files) await DB.del("files", f.id).catch(() => {});
      await DB.del("items", x.id).catch(() => {}); home();
    };
    const bind = (sel, key, fn = (v) => v) => { $(sel).oninput = (e) => { x[key] = fn(e.target.value); save(); }; };
    bind("#w-title", "title"); bind("#w-concept", "concept"); bind("#w-how", "how"); bind("#w-inst", "instruments"); bind("#w-key", "key"); bind("#w-time", "time"); bind("#w-notes", "notes"); bind("#w-written", "written");
    bind("#w-tempo", "tempo", (v) => (+v > 0 ? Math.round(+v) : null));
    $("#w-status").onchange = (e) => { x.status = e.target.value; save(); };
    root.querySelectorAll("[data-kind]").forEach((b) => (b.onclick = () => { x.kind = b.dataset.kind; if (x.kind === "song" && x.status === "idea") x.status = "sketch"; save(); root.querySelectorAll("[data-kind]").forEach((y) => y.classList.toggle("on", y === b)); $("#w-status").value = x.status; }));
    root.querySelectorAll("[data-for]").forEach((b) => (b.onclick = () => { x.folder = b.dataset.for; save(); root.querySelectorAll("[data-for]").forEach((y) => y.classList.toggle("on", y === b)); }));
    // chips: cowriters, tags
    const chipWire = () => {
      root.querySelectorAll("[data-chipin]").forEach((inp) => {
        const add = () => { const v = inp.value.replace(/,$/, "").trim(), f = inp.dataset.chipin; if (!v || x[f].includes(v)) { inp.value = ""; return; } x[f].push(v); save(); inp.closest(".wr-chips").outerHTML = chips(x[f], f); chipWire(); root.querySelector(`[data-chipin="${f}"]`).focus(); };
        inp.onkeydown = (e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); } else if (e.key === "Backspace" && !inp.value && x[inp.dataset.chipin].length) { x[inp.dataset.chipin].pop(); save(); const f = inp.dataset.chipin; inp.closest(".wr-chips").outerHTML = chips(x[f], f); chipWire(); root.querySelector(`[data-chipin="${f}"]`).focus(); } };
        inp.onchange = add;
      });
      root.querySelectorAll("[data-chipx]").forEach((b) => (b.onclick = (e) => { e.preventDefault(); const [f, i] = b.dataset.chipx.split(","); x[f].splice(+i, 1); save(); b.closest(".wr-chips").outerHTML = chips(x[f], f); chipWire(); }));
    };
    chipWire();
    // form sections (drag to reorder)
    const formDraw = () => { $("#w-form").innerHTML = x.form.map(sec).join(""); formWire(); };
    const formWire = () => {
      root.querySelectorAll("[data-s]").forEach((el) => (el.oninput = () => { const [i, k] = el.dataset.s.split(","); x.form[+i][k] = el.value; save(); }));
      root.querySelectorAll("[data-sdel]").forEach((b) => (b.onclick = () => { x.form.splice(+b.dataset.sdel, 1); save(); formDraw(); }));
      root.querySelectorAll("[data-sec]").forEach((el) => {
        el.ondragstart = (e) => { if (/INPUT|TEXTAREA/.test(document.activeElement && document.activeElement.tagName) && el.contains(document.activeElement)) return e.preventDefault(); e.dataTransfer.setData("text/wr-sec", el.dataset.sec); };
        el.ondragover = (e) => { if ([...e.dataTransfer.types].includes("text/wr-sec")) { e.preventDefault(); el.classList.add("over"); } };
        el.ondragleave = () => el.classList.remove("over");
        el.ondrop = (e) => { e.preventDefault(); el.classList.remove("over"); const i = +e.dataTransfer.getData("text/wr-sec"), j = +el.dataset.sec; if (i === j) return; const [m] = x.form.splice(i, 1); x.form.splice(j, 0, m); save(); formDraw(); };
      });
    };
    formWire();
    $("#w-sadd").onclick = () => { const last = x.form.at(-1); x.form.push({ name: ["A", "B", "Bridge", "A", "Outro"][x.form.length] || "", bars: "8", time: (last && last.time) || x.time || "", key: (last && last.key) || x.key || "", chords: "" }); save(); formDraw(); };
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
        await leave(); page(x.id);
      };
      mr.start(1000);
    };
    // files: pickers, and drop anywhere on the page
    const attach = async (list, kind) => {
      let n = 0;
      for (const file of list) { try { await DB.put("files", { id: uid(), songId: x.id, kind: kind || kindOfFile(file), name: file.name, blob: file, at: Date.now() }); n++; } catch (_) { toast(`Couldn't save ${file.name}`); } }
      if (n) { await leave(); page(x.id); }
    };
    root.querySelectorAll("[data-up]").forEach((inp) => (inp.onchange = () => attach([...(inp.files || [])], inp.dataset.up)));
    const pg = $(".wr-page"), dz = $("#wr-dz");
    pg.ondragover = (e) => { if ([...e.dataTransfer.types].includes("Files")) { e.preventDefault(); dz.classList.add("on"); } };
    pg.ondragleave = (e) => { if (e.target === dz || !pg.contains(e.relatedTarget)) dz.classList.remove("on"); };
    pg.ondrop = (e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); dz.classList.remove("on"); attach([...e.dataTransfer.files]); };
    root.querySelectorAll("[data-fname]").forEach((el) => (el.onchange = async () => { const f = files.find((y) => y.id === el.dataset.fname); f.name = el.value.trim() || f.name; await DB.put("files", f).catch(() => {}); }));
    root.querySelectorAll("[data-fdel]").forEach((b) => (b.onclick = async () => { const f = files.find((y) => y.id === b.dataset.fdel); if (!confirm(`Delete ${f.name}?`)) return; await DB.del("files", f.id).catch(() => {}); page(x.id); }));
    if (fresh) $("#w-title").focus();
  }

  home();
}
