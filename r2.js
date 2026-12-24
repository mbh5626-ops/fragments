// Documents (PDF, Word, PowerPoint) are stored in Cloudflare R2. Older files stay in Supabase.
(() => {
if (!window.sb && typeof sb === "undefined") return;
const API = "https://fragments-guard.mbh5626.workers.dev";
const DOC = /\.(pdf|docx?|pptx?|ppsx)$/i;
const BASE = new URL("./", location.href).href;
const token = async () => { const s = (await sb.auth.getSession()).data.session; return s ? { Authorization: "Bearer " + s.access_token } : {}; };
const call = async (path, opts = {}) => {
  const r = await fetch(API + path, { ...opts, headers: await token() });
  let j = {}; try { j = await r.json(); } catch (e) {}
  return { ok: r.ok, status: r.status, j };
};
const prev = sb.storage.from.bind(sb.storage);
sb.storage.from = bucket => {
  const b = prev(bucket);
  if (bucket !== "mapfiles" && bucket !== "submissions") return b;
  return new Proxy(b, { get(t, k) {
    if (k === "upload") return async (path, file, o) => {
      if (!DOC.test(path)) return t.upload(path, file, o);
      try {
        const r = await call("/file/" + bucket + "/" + path, { method: "PUT", body: file });
        return r.ok ? { data: { path }, error: null } : { data: null, error: { message: r.j.error || "upload failed" } };
      } catch (e) { return { data: null, error: { message: "no connection" } }; }
    };
    if (k === "createSignedUrl") return async (path, secs) => {
      if (!DOC.test(path)) return t.createSignedUrl(path, secs);
      const saved = BASE + "__fr/" + bucket + "/" + path.split("/").map(encodeURIComponent).join("/");
      if (window.caches && /\.pdf$/i.test(path) && await caches.match(saved)) return { data: { signedUrl: saved }, error: null };
      try {
        const r = await call("/sign/" + bucket + "/" + path + "?secs=" + (secs || 300), { method: "POST" });
        if (r.ok) return { data: { signedUrl: r.j.url }, error: null };
        if (r.status !== 404) return { data: null, error: { message: r.j.error || "could not open" } };
      } catch (e) {}
      return t.createSignedUrl(path, secs);
    };
    if (k === "remove") return async paths => {
      await Promise.all(paths.filter(p => DOC.test(p)).map(p => call("/file/" + bucket + "/" + p, { method: "DELETE" }).catch(() => {})));
      return t.remove(paths);
    };
    const v = t[k]; return typeof v === "function" ? v.bind(t) : v;
  } });
};
// The page's own checks stop at 15 MB; let documents up to 40 MB through.
const LIMIT = 40 * 1048576, OLD = 15 * 1048576;
document.addEventListener("change", e => {
  const i = e.target;
  if (!i || i.type !== "file") return;
  const f = i.files && i.files[0];
  if (f && DOC.test(f.name) && f.size > OLD && f.size <= LIMIT) Object.defineProperty(f, "size", { value: OLD, configurable: true });
}, true);
const relabel = () => {
  const w = document.createTreeWalker(document.getElementById("app"), NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) if (/max 15 MB/i.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/(max) 15 MB/i, "$1 40 MB for documents");
};
new MutationObserver(relabel).observe(document.getElementById("app"), { childList: true, subtree: true });
})();
