// Fragments service worker: opens the site without internet and plays saved map packs.
// Bump VER only if you change this file's caching rules.
const VER = "v2";
const SHELL = "fr-shell-" + VER;
const BASE = self.registration.scope;
const PRECACHE = ["./", "index.html", "config.js", "data.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SHELL)
    .then(c => Promise.all(PRECACHE.map(u => c.add(new Request(u, { cache: "reload" })).catch(() => {}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("fr-shell-") && k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// answer Range requests (needed for video) from a cached full file
async function ranged(req, res) {
  const range = req.headers.get("range");
  if (!range || !res || res.status !== 200) return res;
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  if (!m) return res;
  const blob = await res.blob(), size = blob.size;
  let start = m[1] === "" ? Math.max(0, size - Number(m[2])) : Number(m[1]);
  let end = m[1] === "" || m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  if (start >= size) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
  return new Response(blob.slice(start, end + 1), { status: 206, headers: {
    "Content-Type": res.headers.get("Content-Type") || "application/octet-stream",
    "Content-Range": "bytes " + start + "-" + end + "/" + size, "Content-Length": String(end - start + 1), "Accept-Ranges": "bytes" } });
}
const stored = url => caches.match(url, { ignoreVary: true });

// same-site files: always try the network first (so uploads show up), fall back to the saved copy
async function netFirst(req) {
  const cache = await caches.open(SHELL);
  const isNav = req.mode === "navigate";
  try {
    const res = await Promise.race([fetch(req.url, { cache: "no-cache" }), new Promise((_, no) => setTimeout(() => no(new Error("slow")), 4500))]);
    if (res && res.ok) {
      cache.put(req.url, res.clone());
      if (isNav) cache.put(new Request(new URL("index.html", BASE)), res.clone());
    }
    return res;
  } catch (err) {
    const hit = (await stored(req.url)) || (isNav && (await cache.match(new URL("index.html", BASE).href))) || (isNav && (await cache.match(BASE)));
    if (hit) return ranged(req, hit);
    return new Response("You are offline and this file was not saved yet.", { status: 503, headers: { "Content-Type": "text/plain" } });
  }
}
// libraries and fonts: show the saved copy, refresh it in the background
async function swr(req) {
  const cache = await caches.open(SHELL);
  const hit = await cache.match(req);
  const fresh = fetch(req).then(res => { if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone()); return res; }).catch(() => null);
  return hit || (await fresh) || Response.error();
}
// saved map packs (files on Cloudinary): use the saved copy when there is one
async function packFirst(req) {
  const hit = await stored(req.url);
  if (hit) return ranged(req, hit);
  const res = await fetch(req);
  // PDFs are kept automatically the first time they are opened (until the user clears the app's storage)
  if (res && res.status === 200 && /\.pdf($|\?)/i.test(req.url)) { const copy = res.clone(); caches.open("fr-auto").then(c => c.put(req.url, copy)).catch(() => {}); }
  return res;
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname.endsWith(".supabase.co")) return;                       // the database is handled by the page
  if (url.origin === location.origin && url.pathname.includes("/__fr/")) { // files saved from private storage
    return e.respondWith(stored(req.url).then(hit => hit ? ranged(req, hit) : new Response("Not saved offline", { status: 404 })));
  }
  if (url.origin === location.origin) return e.respondWith(netFirst(req));
  if (url.hostname === "res.cloudinary.com") return e.respondWith(packFirst(req));
  if (["cdn.jsdelivr.net", "cdnjs.cloudflare.com", "fonts.googleapis.com", "fonts.gstatic.com"].includes(url.hostname)) return e.respondWith(swr(req));
});
