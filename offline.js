// Fragments offline layer.
// 1) installs as an app and opens without internet (service worker + manifest)
// 2) remembers what the database returned, so saved maps, quizzes and summaries still open offline
// 3) "Save offline" on every map: downloads its PDFs, slides and videos to the device
// Loaded by the loader at the bottom of data.js.
(() => {
if (typeof sb === "undefined" || !sb) return;
const BASE = new URL("./", document.baseURI).href;
const PACK = "fr-pack-";
const online = () => navigator.onLine !== false;
const CACHES = typeof caches !== "undefined"; // saved files need a secure (https) page
const mb = n => n >= 1048576 ? (n / 1048576).toFixed(n >= 1.05e7 ? 0 : 1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";

// ---------- install as an app ----------
for (const [tag, attrs] of [
  ["link", { rel: "manifest", href: "manifest.webmanifest" }],
  ["meta", { name: "theme-color", content: "#f06e9c" }],
  ["link", { rel: "apple-touch-icon", href: "apple-touch-icon.png" }],
  ["meta", { name: "apple-mobile-web-app-capable", content: "yes" }],
  ["meta", { name: "mobile-web-app-capable", content: "yes" }],
  ["meta", { name: "apple-mobile-web-app-title", content: "Fragments" }]]) document.head.append(h(tag, attrs));

let deferred = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; refreshCard(); });
addEventListener("appinstalled", () => { deferred = null; refreshCard(); });
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").then(() => navigator.serviceWorker.ready).then(() => {
    // make sure everything this page already loaded is saved for offline use
    const urls = performance.getEntriesByType("resource").map(r => r.name).filter(u => u.startsWith(BASE) || /cdn\.jsdelivr\.net/.test(u));
    urls.forEach(u => fetch(u).catch(() => {}));
    ["pdf.min.js", "pdf.worker.min.js"].forEach(f => fetch("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/" + f).catch(() => {}));
  }).catch(() => {});
}

// ---------- a tiny database in the browser ----------
const idb = (() => {
  let p;
  const open = () => p || (p = new Promise((ok, no) => { const r = indexedDB.open("fragments-offline", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
  const tx = async (mode, fn) => { const db = await open(); return new Promise((ok, no) => { const t = db.transaction("kv", mode); const r = fn(t.objectStore("kv")); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }); };
  return { get: k => tx("readonly", s => s.get(k)).catch(() => null), set: (k, v) => tx("readwrite", s => s.put(v, k)).catch(() => null), del: k => tx("readwrite", s => s.delete(k)).catch(() => null), keys: () => tx("readonly", s => s.getAllKeys()).catch(() => []) };
})();

// ---------- remember database answers (used only when there is no internet) ----------
const MUTATING = new Set(["insert", "update", "upsert", "delete", "rpc"]);
const netErr = e => !!e && /fetch|network|failed to load|offline/i.test(String(e.message || e));
async function run(target, table, calls) {
  const cacheable = calls.length > 0 && calls[0][0] === "select" && !calls.some(c => MUTATING.has(c[0]));
  const key = "q:" + JSON.stringify([table, calls]);
  if (cacheable && !online()) { const hit = await idb.get(key); if (hit) return hit.v; }
  let res;
  try { res = await target; } catch (e) { res = { data: null, error: { message: String(e) } }; }
  if (cacheable) {
    if (!res.error) idb.set(key, { v: res, at: Date.now() });
    else if (netErr(res.error)) { const hit = await idb.get(key); if (hit) return hit.v; }
  }
  return res;
}
const wrap = (b, table, calls) => new Proxy(b, { get(t, k) {
  if (k === "then") return (ok, no) => run(t, table, calls).then(ok, no);
  const v = t[k];
  if (typeof v !== "function") return v;
  return (...a) => { const r = v.apply(t, a); return r && typeof r === "object" && typeof r.then === "function" ? wrap(r, table, [...calls, [k, a]]) : r; };
} });
const origFrom = sb.from.bind(sb);
sb.from = table => wrap(origFrom(table), table, []);

// files that live in private storage get a stable address while offline
const synth = (bucket, path) => BASE + "__fr/" + bucket + "/" + path.split("/").map(encodeURIComponent).join("/");
const origStorage = sb.storage.from.bind(sb.storage);
sb.storage.from = bucket => new Proxy(origStorage(bucket), { get(t, k) {
  if (k === "createSignedUrl") return async (path, secs) => {
    const key = synth(bucket, path), pdf = /\.pdf$/i.test(path);
    if (CACHES && (pdf || !online()) && await caches.match(key)) return { data: { signedUrl: key }, error: null };
    const r = await t.createSignedUrl(path, secs);
    if (pdf && r.data && online()) autoPdf(key, r.data.signedUrl);
    return r;
  };
  const v = t[k]; return typeof v === "function" ? v.bind(t) : v;
} });

// prime the list of maps (the page loaded it before this file did), or load it now if we started offline
(async () => {
  const r = await sb.from("community_maps").select("*").eq("status", "approved").order("created_at");
  if (!DATA.some(d => d.key) && r.data && r.data.length) { try { await loadMaps(); } catch (e) {} }
})();


// ---------- automatic saving while you study ----------
const AUTO = "fr-auto";
const CLOUD_VIDEO = /^https:\/\/res\.cloudinary\.com\/rpcynvph\/video\/upload\/[\w\-./%~+@:,]+$/;
const savedVideos = new Set(), pdfBusy = new Set(), running = new Map();
idb.keys().then(ks => ks.forEach(k => { if (String(k).startsWith("vid:")) savedVideos.add(String(k).slice(4)); }));
const signedIn = async () => { try { return !!(await sb.auth.getSession()).data.session; } catch (e) { return false; } };
const persist = () => navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {});

function autoPdf(key, src) {
  if (!CACHES || pdfBusy.has(key)) return;
  pdfBusy.add(key);
  fetch(src, { mode: "cors" }).then(async r => { if (r.ok && r.status === 200) { await (await caches.open(AUTO)).put(key, r); persist(); } }).catch(() => {}).finally(() => pdfBusy.delete(key));
}
async function saveVideo(url, label, onProgress) {
  const ctrl = new AbortController(); running.set(url, ctrl);
  const cache = await caches.open(AUTO);
  try {
    const res = await fetch(url, { mode: "cors", signal: ctrl.signal });
    if (!res.ok || res.status !== 200) throw new Error("HTTP " + res.status);
    const total = Number(res.headers.get("content-length")) || 0;
    const probe = res.clone(), reader = probe.body.getReader();
    const putting = cache.put(url, res); putting.catch(() => {});
    let got = 0;
    for (;;) { const { done, value } = await reader.read(); if (done) break; got += value.length; onProgress(total ? got / total : 0, got, !!total); }
    await putting;
    await idb.set("vid:" + url, { url, label, bytes: got, savedAt: Date.now() });
    await idb.del("skip:" + url);
    savedVideos.add(url); persist(); markSaved();
    return got;
  } catch (e) { await cache.delete(url).catch(() => {}); throw e; }
  finally { running.delete(url); }
}
async function removeVideo(url) {
  const c = running.get(url); if (c) c.abort();
  await (await caches.open(AUTO)).delete(url).catch(() => {});
  await idb.del("vid:" + url); await idb.set("skip:" + url, 1);
  savedVideos.delete(url); markSaved();
}
async function armVideo(box) {
  const vid = box.querySelector("video"), header = box.querySelector("header");
  if (!CACHES || !vid || !header || box.dataset.av) return;
  const url = vid.getAttribute("src") || "";
  if (!CLOUD_VIDEO.test(url)) return;
  box.dataset.av = "1";
  const d = DATA[Number((location.hash.match(/^#\/s\/(\d+)/) || [])[1])];
  const label = ((d && d.subject) || "Video") + " · video";
  const btn = h("button", { class: "avb", "aria-live": "polite" });
  header.insertBefore(btn, header.children[1] || null);
  const paint = (state, pct, got) => {
    btn.className = "avb " + state; btn.style.setProperty("--p", (pct || 0) + "%");
    btn.textContent = state === "ok" ? "✓ Saved · Delete" : state === "run" ? "⬇ " + (got != null ? mb(got) : (pct || 0) + "%") + " · Stop" : state === "err" ? "Failed · Retry" : "⬇ Save to phone";
  };
  const begin = async () => {
    paint("run", 0);
    try { await saveVideo(url, label, (p, n, known) => paint("run", Math.round(p * 100), known ? null : n)); paint("ok"); }
    catch (e) { box.isConnected && paint(e && e.name === "AbortError" ? "off" : "err"); }
  };
  btn.onclick = async () => {
    if (btn.classList.contains("ok")) { if (confirm("Delete this saved video from your phone?")) { await removeVideo(url); paint("off"); refreshCard(); } }
    else if (btn.classList.contains("run")) { await removeVideo(url); paint("off"); }
    else { await idb.del("skip:" + url); begin(); }
  };
  if (savedVideos.has(url)) return paint("ok");
  if (await idb.get("skip:" + url)) return paint("off");
  const saveData = navigator.connection && navigator.connection.saveData;
  if (!online() || !(await signedIn())) return btn.remove();
  saveData ? paint("off") : begin();
}
new MutationObserver(() => { const box = document.getElementById("pdf"); if (box) armVideo(box); }).observe(document.body, { childList: true });

// mark videos that are already on this phone
const SAVED_TXT = "Saved on this phone · plays without internet";
const markSaved = () => document.querySelectorAll("#panel a.fx.k-video").forEach(a => {
  const sm = a.querySelector(".fb small");
  if (!sm) return;
  if (savedVideos.has(a.getAttribute("href"))) { if (sm.textContent !== SAVED_TXT) sm.textContent = SAVED_TXT; }
  else if (sm.textContent === SAVED_TXT) sm.textContent = "Watch it here on screen";
});
new MutationObserver(markSaved).observe($("#app"), { childList: true, subtree: true });

// ---------- offline notice ----------
const bar = h("div", { class: "offb", role: "status" }, "You're offline. Saved maps still work.");
const note = () => { bar.classList.toggle("on", !online()); };
addEventListener("online", () => { note(); refreshCard(); });
addEventListener("offline", () => { note(); refreshCard(); });

// ---------- map packs ----------
const mapId = d => String(d.key || d.subject);
function collect(d) {
  const seen = new Set(), files = [];
  let onlineOnly = 0;
  d.nodes.forEach(n => (n.f || []).forEach(f => {
    let item = null;
    if (f.path) item = { kind: "path", bucket: "mapfiles", path: f.path, url: synth("mapfiles", f.path), name: f.name || "file" };
    else if (f.url && /^https:\/\/res\.cloudinary\.com\//.test(f.url)) item = { kind: "cloud", url: f.url, name: f.name || "file" };
    else if (f.url && !/^https?:/i.test(f.url)) item = { kind: "local", url: new URL(f.url, document.baseURI).href, name: f.name || "file" };
    else if (f.url) { onlineOnly++; return; }
    if (item && !seen.has(item.url)) { seen.add(item.url); files.push(item); }
  }));
  return { files, onlineOnly };
}
async function primeData(d) {
  const id = mapId(d);
  const jobs = [
    sb.from("quizzes").select("id,title,contributor,questions").eq("target_type", "map").eq("target_id", id).eq("status", "approved").order("created_at"),
    sb.from("quizzes").select("id", { count: "exact", head: true }).eq("target_type", "map").eq("target_id", id).eq("status", "approved")];
  if (d.key && d.key.length === 36) jobs.push(sb.from("community_maps").select("*").eq("id", d.key).maybeSingle());
  await Promise.all(jobs.map(j => Promise.resolve(j).catch(() => null)));
}
async function savePack(d, onProgress, signal) {
  const id = mapId(d), cache = await caches.open(PACK + id);
  const { files, onlineOnly } = collect(d);
  await primeData(d);
  let bytes = 0, done = 0; const failed = [];
  for (const f of files) {
    if (signal.stop) break;
    onProgress({ done, total: files.length, name: f.name, bytes });
    try {
      if (await cache.match(f.url)) { done++; continue; }
      let src = f.url;
      if (f.kind === "path") { const s = await origStorage(f.bucket).createSignedUrl(f.path, 3600); if (s.error) throw new Error(s.error.message); src = s.data.signedUrl; }
      const res = await fetch(src, { mode: f.kind === "local" ? "same-origin" : "cors" });
      if (!res.ok || res.status !== 200) throw new Error("HTTP " + res.status);
      // count bytes while the browser stores the file
      const probe = res.clone(), counter = probe.body && probe.body.getReader ? probe.body.getReader() : null;
      const putting = cache.put(f.url, res);
      if (counter) { for (;;) { const { done: end, value } = await counter.read(); if (end) break; bytes += value.length; onProgress({ done, total: files.length, name: f.name, bytes }); } }
      await putting;
      done++;
    } catch (e) { failed.push(f.name); }
  }
  const rec = { id, title: d.subject, savedAt: Date.now(), files: files.length - failed.length, bytes: 0, onlineOnly, failed };
  // exact size on disk
  let total = 0;
  for (const req of await cache.keys()) { const r = await cache.match(req); if (r) total += (await r.clone().blob()).size; }
  rec.bytes = total;
  await idb.set("pack:" + id, rec);
  navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {});
  return rec;
}
const removePack = async id => { await caches.delete(PACK + id); await idb.del("pack:" + id); };
const listPacks = async () => { const out = []; for (const k of await idb.keys()) if (String(k).startsWith("pack:")) { const v = await idb.get(k); if (v) out.push(v); } return out.sort((a, b) => b.savedAt - a.savedAt); };

// ---------- pop-up ----------
const css = document.createElement("style");
css.textContent = `
#ofl{position:fixed;inset:0;z-index:75;background:rgba(90,57,71,.45);display:flex;padding:10px;overflow:auto}
#ofl .qb{margin:auto;width:100%;max-width:520px;background:var(--bg);color:var(--tx);border-radius:26px;padding:18px;box-shadow:0 20px 60px rgba(0,0,0,.25)}
#ofl header{display:flex;align-items:center;gap:8px;margin-bottom:10px}#ofl header b{flex:1;font-size:18px}
#ofl .bar{height:12px;border-radius:99px;background:var(--pl);overflow:hidden;margin:12px 0 6px}#ofl .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--pk2),var(--pk));transition:width .2s}
#ofl .qr{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
#pdf .avb{border:0;border-radius:999px;padding:9px 14px;font:inherit;font-weight:700;font-size:13px;cursor:pointer;color:var(--pk);background:linear-gradient(90deg,rgba(240,110,156,.38) var(--p,0%),var(--pl) var(--p,0%));white-space:nowrap}
#pdf .avb.ok{background:var(--pl)}
#pdf .avb.err{color:#c0392b}
.offb{position:fixed;top:calc(8px + env(safe-area-inset-top,0px));left:50%;transform:translate(-50%,-160%);z-index:80;padding:8px 16px;border-radius:999px;background:#3a2530;color:#fff;font-size:13px;font-weight:700;box-shadow:0 8px 24px rgba(0,0,0,.25);transition:transform .25s;pointer-events:none;white-space:nowrap}
.offb.on{transform:translate(-50%,0)}
.ofc .pack{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 0;border-top:1px solid var(--pl)}
.ofc .pack b{flex:1;min-width:140px}
@media(max-width:820px){#ofl{padding:0;align-items:flex-end}#ofl .qb{margin:0;max-width:none;border-radius:26px 26px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom,0px))}}
`;
document.head.append(css, bar);
note();

let OV = null;
const closeOv = () => { if (OV) OV.remove(); OV = null; };
const showOv = (title, ...k) => {
  closeOv();
  OV = h("div", { id: "ofl", onclick: e => { if (e.target === OV) closeOv(); } }, h("div", { class: "qb" },
    h("header", {}, h("b", {}, title), h("button", { class: "ic ghost", "aria-label": "Close", onclick: closeOv }, "✕")), ...k));
  document.body.append(OV);
};
addEventListener("hashchange", closeOv);

async function packDialog(d, btn) {
  const id = mapId(d), have = await idb.get("pack:" + id);
  const { files, onlineOnly } = collect(d);
  const again = () => packDialog(d, btn);
  if (have) {
    return showOv("Saved on this device",
      h("p", {}, "“" + d.subject + "” is saved: " + have.files + " file" + (have.files == 1 ? "" : "s") + ", " + mb(have.bytes) + ", on " + new Date(have.savedAt).toLocaleDateString() + "."),
      have.onlineOnly ? h("p", { class: "mu" }, have.onlineOnly + " video link" + (have.onlineOnly == 1 ? "" : "s") + " (YouTube or Drive) still need internet.") : null,
      have.failed && have.failed.length ? h("p", { class: "mu" }, "Could not save: " + have.failed.join(", ")) : null,
      h("div", { class: "qr" },
        h("button", { class: "pk", disabled: !online(), onclick: () => start(d, btn) }, "Update"),
        h("button", { class: "ghost", onclick: async () => { await removePack(id); btn.refresh(); closeOv(); refreshCard(); } }, "Remove from this device")));
  }
  if (!online()) return showOv("Save offline", h("p", {}, "You need internet to save a map. Connect, then try again."));
  showOv("Save offline",
    h("p", {}, "Save “" + d.subject + "” on this device so it opens without internet: its map, quizzes, " + files.length + " file" + (files.length == 1 ? "" : "s") + " (PDFs, slides, videos)."),
    onlineOnly ? h("p", { class: "mu" }, onlineOnly + " video link" + (onlineOnly == 1 ? "" : "s") + " from YouTube or Drive cannot be saved.") : null,
    h("p", { class: "mu" }, "Videos can be large. Use Wi-Fi if you can."),
    h("div", { class: "qr" }, h("button", { class: "pk", onclick: () => start(d, btn) }, "Download"), h("button", { class: "ghost", onclick: closeOv }, "Cancel")));
}
async function start(d, btn) {
  const signal = { stop: false };
  const fill = h("i"), line = h("small", {}, "Starting…"), cancel = h("button", { class: "ghost", onclick: () => { signal.stop = true; cancel.disabled = true; line.textContent = "Stopping…"; } }, "Stop");
  showOv("Saving…", h("div", { class: "bar" }, fill), line, h("div", { class: "qr" }, cancel), h("p", { class: "mu" }, "Keep this page open until it finishes."));
  const rec = await savePack(d, p => { fill.style.width = (p.total ? Math.round(p.done / p.total * 100) : 100) + "%"; line.textContent = (p.total ? p.done + " / " + p.total + " files · " : "") + mb(p.bytes) + (p.name ? " · " + p.name : ""); }, signal);
  btn.refresh(); refreshCard();
  showOv(signal.stop ? "Stopped" : "Saved", h("p", {}, rec.files + " file" + (rec.files == 1 ? "" : "s") + " saved (" + mb(rec.bytes) + "). This map now opens without internet."),
    rec.failed.length ? h("p", { class: "mu" }, "Could not save: " + rec.failed.join(", ") + ". Try Update when you have a better connection.") : null,
    isIOS() && !standalone() ? h("p", { class: "mu" }, "Tip: on iPhone, add Fragments to your Home Screen (Share, then Add to Home Screen) so Safari does not clear saved files.") : null,
    h("div", { class: "qr" }, h("button", { class: "pk", onclick: closeOv }, "Done")));
}

// button inside every map
const prevView = view;
view = d => {
  prevView(d);
  const tool = $(".tool");
  if (!CACHES || !tool || location.hash === "#/preview") return;
  const btn = h("button", { class: "ofb" }, "⬇ Save offline");
  btn.refresh = async () => { const p = await idb.get("pack:" + mapId(d)); btn.textContent = p ? "✓ Saved offline" : "⬇ Save offline"; };
  btn.onclick = () => packDialog(d, btn);
  tool.append(btn);
  btn.refresh();
};

// ---------- card on the home page ----------
let cardEl = null;
async function refreshCard() {
  if (!cardEl || !cardEl.isConnected) return;
  const packs = await listPacks();
  const est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate().catch(() => null) : null;
  const vids = []; for (const k of await idb.keys()) if (String(k).startsWith("vid:")) { const v = await idb.get(k); if (v) vids.push(v); }
  vids.sort((a, b) => b.savedAt - a.savedAt);
  const pdfs = !CACHES ? 0 : await caches.open(AUTO).then(async c => (await c.keys()).filter(r => /\.pdf($|\?)/i.test(r.url)).length).catch(() => 0);
  const install = standalone() ? null
    : deferred ? h("button", { class: "pk", onclick: async () => { deferred.prompt(); await deferred.userChoice.catch(() => {}); deferred = null; refreshCard(); } }, "Install the app")
    : isIOS() ? h("p", { class: "mu" }, "To install on iPhone: tap Share, then Add to Home Screen.") : null;
  cardEl.replaceChildren(...[
    h("h2", { style: "margin:0 0 4px" }, "Offline"),
    h("small", {}, online() ? "Save a map to study without internet. Open any map and tap “Save offline”." : "You're offline. These saved maps work."),
    install,
    ...packs.map(p => h("div", { class: "pack" }, h("b", {}, p.title), h("small", {}, p.files + " files · " + mb(p.bytes)),
      h("button", { class: "pk", onclick: () => { const i = DATA.findIndex(x => mapId(x) === p.id); i < 0 ? alert("Open the site once with internet to load this map.") : location.hash = "#/s/" + i; } }, "Open"),
      h("button", { class: "ghost", onclick: async () => { if (confirm("Remove “" + p.title + "” from this device?")) { await removePack(p.id); refreshCard(); } } }, "Remove"))),
    vids.length ? h("h3", { style: "margin:14px 0 0" }, "Saved videos") : null,
    ...vids.map(v => h("div", { class: "pack" }, h("b", {}, v.label), h("small", {}, mb(v.bytes)),
      h("button", { class: "ghost", onclick: async () => { if (confirm("Delete this saved video?")) { await removeVideo(v.url); refreshCard(); } } }, "Delete"))),
    pdfs ? h("small", { class: "mu", style: "display:block;margin-top:8px" }, pdfs + " PDF" + (pdfs == 1 ? "" : "s") + " saved on this phone automatically") : null,
    est && est.usage ? h("small", { class: "mu", style: "display:block;margin-top:8px" }, "Using " + mb(est.usage) + (est.quota ? " of " + mb(est.quota) : "") + " on this device") : null].filter(Boolean));
}
const prevHome = home;
home = () => {
  prevHome();
  const anchor = $("#app .sm-banner") || $("#app .hero");
  if (!anchor) return;
  cardEl = h("section", { class: "card wide ofc" });
  anchor.after(cardEl);
  refreshCard();
};

route();
})();
