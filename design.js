// Fragments design layer: video / PDF tags on map titles + friendlier buttons in the side panel.
// Loaded after features.js (see the loader at the bottom of data.js).
(() => {
const css = document.createElement("style");
css.textContent = `
.n small.ms{display:flex;align-items:center;gap:4px;white-space:nowrap;overflow:hidden}
.mc{display:inline-flex;align-items:center;gap:3px;height:18px;padding:0 7px 0 5px;border-radius:999px;color:#fff;font-size:10px;font-weight:700;line-height:1;flex:none;box-shadow:0 2px 6px rgba(240,110,156,.28)}
.mc svg{width:10px;height:10px;display:block}
.mc.v{background:linear-gradient(135deg,#9d7cf4,#f06e9c)}
.mc.p{background:#e0457f}
.mc.s{background:#ee7a5a}
.n.done .mc,.n.rt .mc{background:#fff;color:var(--pk);box-shadow:none}
.n.hasm{border-color:#f2a7c6}
#panel .f.fx{display:flex;align-items:center;gap:12px;width:100%;margin:8px 0 0;padding:10px 12px;border:2px solid var(--pl);border-radius:18px;background:var(--cd);color:var(--tx);box-shadow:0 4px 14px rgba(240,110,156,.12);font:inherit;text-align:left;text-decoration:none;cursor:pointer;filter:none;transition:transform .15s,border-color .15s}
#panel .f.fx:hover{border-color:var(--pk);transform:translateY(-1px);background:var(--cd);filter:none}
#panel .f.fx .fi{flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;color:#fff;font-size:12px;font-weight:700;letter-spacing:.02em}
#panel .f.fx.k-video .fi{background:linear-gradient(135deg,#9d7cf4,#f06e9c);font-size:18px}
#panel .f.fx.k-pdf .fi{background:#e0457f}
#panel .f.fx.k-ppt .fi{background:#ee7a5a}
#panel .f.fx.k-file .fi{background:linear-gradient(135deg,#f8b4cb,#f58bb2)}
#panel .f.fx .fb{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
#panel .f.fx .fb b{font-size:14px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#panel .f.fx .fb small{font-size:12px}
#panel .f.fx .fa{flex:none;padding:6px 12px;border-radius:999px;background:var(--pl);color:var(--pk);font-size:12px;font-weight:700}
#panel .f.fx:hover .fa{background:var(--pk);color:#fff}
html.dark #panel .f.fx:hover .fa{color:#2a1620}
#panel button.act{flex:1 1 130px;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:12px 10px;border-radius:16px;font-size:14px}
#panel button.act.ghost{background:var(--cd);border:2px solid var(--pl);color:var(--pk)}
#panel button.act.pk{background:linear-gradient(135deg,var(--pk2,#f58bb2),var(--pk));color:#fff}
html.dark #panel button.act.pk{color:#2a1620}
#panel button.act.s::before{content:"";width:11px;height:11px;border-radius:50%;border:2px solid currentColor;background:linear-gradient(90deg,currentColor 50%,transparent 50%)}
`;
document.head.append(css);

const VID = /\.(mp4|webm|mov)(\?|$)/i, PDF = /\.pdf(\?|$)/i, PPT = /\.pptx?(\?|$)/i;
const kindOf = f => {
  const a = f.path || "", b = f.name || "", c = f.url || "";
  if (f.video || VID.test(a) || VID.test(b)) return "video";
  if (PDF.test(a) || PDF.test(b) || PDF.test(c)) return "pdf";
  if (PPT.test(a) || PPT.test(b) || PPT.test(c)) return "ppt";
  return "file";
};
const media = n => {
  const k = { video: false, pdf: false, ppt: false };
  (n.f || []).forEach(f => { const t = kindOf(f); if (t !== "file") k[t] = true; });
  return k;
};
const icon = d => {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("fill", "currentColor");
  s.setAttribute("aria-hidden", "true");
  s.innerHTML = d;
  return s;
};
const PLAY = '<path d="M7 4.5v15l13-7.5z"/>';
const DOC = '<path d="M6 2h8l5 5v15H6z"/>';
const chip = kind => h("span", { class: "mc " + (kind === "video" ? "v" : kind === "ppt" ? "s" : "p") }, icon(kind === "video" ? PLAY : DOC), kind === "video" ? "Video" : kind === "ppt" ? "Slides" : "PDF");

// ---- tags on the map titles ----
let CUR = null, timer = 0;
function tagNodes() {
  const d = CUR, w = $("#world");
  if (!d || !w) return;
  w.querySelectorAll("button.n").forEach(b => {
    const left = parseFloat(b.style.left), top = parseFloat(b.style.top), lab = b.getAttribute("aria-label") || "";
    const n = d.nodes.find(x => x.dp * 250 === left && Math.abs(x.y * 66 - top) < 1 && lab.startsWith(x.t));
    if (!n) return;
    const k = media(n), s = (k.video ? "v" : "") + (k.pdf ? "p" : "") + (k.ppt ? "s" : "");
    if ((b.dataset.ms || "") === s) return;
    b.dataset.ms = s;
    const sm = b.querySelector("small");
    if (!sm || !s) return;
    const mins = d.key ? n.m : (n.m || 30);
    sm.className = "ms";
    sm.replaceChildren(...[k.video && chip("video"), k.pdf && chip("pdf"), k.ppt && chip("ppt"), mins ? mins + " min" : ""].filter(Boolean));
    b.classList.add("hasm");
    b.setAttribute("aria-label", lab + (k.video ? ", has video" : "") + (k.pdf ? ", has PDF" : "") + (k.ppt ? ", has slides" : ""));
  });
}
function watch() {
  clearInterval(timer);
  const w = $("#world");
  if (w) new MutationObserver(tagNodes).observe(w, { childList: true });
  // videos are added a moment after the map opens, so look again for a few seconds
  timer = setInterval(() => { if (!$("#world")) return clearInterval(timer); tagNodes(); }, 800);
  tagNodes();
}
const prevView = view;
view = d => { prevView(d); CUR = d; watch(); };

// ---- side panel: file cards + study buttons ----
function dressPanel() {
  const p = $("#panel");
  if (!p) return;
  p.querySelectorAll("label").forEach(l => { if (l.textContent === "FILES") l.textContent = "STUDY MATERIAL"; });
  p.querySelectorAll(".f").forEach(el => {
    if (el.querySelector(".fi")) return;
    const txt = el.textContent.replace(/^(?:⬇|📎|▶)\s*/u, "").trim();
    const name = el.tagName === "A" ? (el.getAttribute("download") || txt) : txt;
    const kind = /^Video explainer/.test(name) || VID.test(name) ? "video" : PDF.test(name) ? "pdf" : PPT.test(name) ? "ppt" : "file";
    const local = el.tagName === "SPAN";
    const ext = (name.split(".").pop() || "").toUpperCase().slice(0, 4);
    const tag = kind === "video" ? "▶" : kind === "pdf" ? "PDF" : kind === "ppt" ? "PPT" : (ext || "FILE");
    const title = /^Video explainer/.test(name) ? name : kind === "video" ? "Video explainer" : name;
    const sub = local ? "Attached file (preview)" : kind === "video" ? "Watch it here on screen" : kind === "pdf" ? "Read it here on screen" : kind === "ppt" ? "View the slides here" : "Tap to download";
    const act = kind === "video" ? "Watch" : kind === "pdf" ? "Read" : kind === "ppt" ? "View" : "Get";
    el.classList.add("fx", "k-" + kind);
    el.replaceChildren(h("span", { class: "fi" }, tag), h("span", { class: "fb" }, h("b", {}, title), h("small", {}, sub)), local ? null : h("span", { class: "fa" }, act));
  });
  p.querySelectorAll("button").forEach(b => {
    const t = b.textContent;
    if (t === "Started") { b.classList.add("act", "s"); }
    else if (t === "✦ Collected") b.classList.add("act");
  });
}
new MutationObserver(dressPanel).observe(app, { childList: true, subtree: true });

route();
})();
