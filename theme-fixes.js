// Small fixes on top of theme.js
(() => {
const css = document.createElement("style");
css.textContent = `
body>small[style*="position:fixed"]{display:none!important}
html.mb .badge{background:#5f8dff;color:#fff}
html.dark.mb #mv{background:none}
html.dark.mb .aur{display:none}
html.dark.mb .zone{opacity:1!important}
html.dark.mb .zone b{background:#2454C7!important;color:#fff!important}
html.mb .card.hero{padding-top:36px}
html.mb #mm{filter:none}
/* voice player: the same 9:16 shape on the home page and inside the map */
html body .vp{--w:min(250px,66vw,34vh)}
html body .vp.vp-map{--w:min(210px,56vw,30vh)}
html body .vp .vp-cv{box-sizing:border-box;width:var(--w);max-width:none;height:auto;min-height:0;aspect-ratio:9/16;margin:0 auto;padding:18px 14px calc(var(--w) * .24);border-radius:0 0 999px 999px}
html body .vp svg{width:calc(var(--w) + 36px);max-width:100%;margin:calc(var(--w) * -.13) auto 0}`;
document.head.append(css);

// the small overview map is painted in pink by the page, so repaint it in blue
const P = CanvasRenderingContext2D.prototype;
["fillStyle", "strokeStyle"].forEach(k => {
  const d = Object.getOwnPropertyDescriptor(P, k);
  Object.defineProperty(P, k, { configurable: true, get: d.get, set(v) {
    const c = document.documentElement.classList;
    if (this.canvas.id === "mm" && c.contains("mb")) {
      const dark = c.contains("dark");
      v = { "#f06e9c": dark ? "#ffffff" : "#142FA8", "#f9b8cf": "#6f9bff", "#fcd9e6": dark ? "#6f8ff5" : "#7f9df0", "#a47a8c": "#2454C7" }[v] || v;
    }
    d.set.call(this, v);
  } });
});

const more = document.createElement("style");
more.textContent = `
html:not(.mb) body .tile .th:not(.ph){background:linear-gradient(160deg,#f58bb2,#b83d69)!important}
html:not(.mb) body .cvp .pv{background:linear-gradient(#2b1020,#a43f68)}
html.dark body .sm.dn{background:#5c1f33!important;color:#ffd0dd!important}
.cr>.row>b{flex:1 0 100%}
@media(max-width:820px){#top .thm,#top .pal{transition:opacity .2s}body.sc #top .thm,body.sc #top .pal{opacity:0;pointer-events:none}}`;
document.head.append(more);
// the header switches step aside once you scroll, so they stop covering the page
addEventListener("scroll", e => {
  const el = e.target === document ? document.scrollingElement : e.target;
  if (el === document.scrollingElement || el.id === "app" || el.tagName === "MAIN") document.body.classList.toggle("sc", el.scrollTop > 30);
}, true);
addEventListener("hashchange", () => document.body.classList.remove("sc"));
// the phone's status bar follows both the theme and light/dark
const bar = () => {
  const c = document.documentElement.classList, v = c.contains("mb") ? "#080F50" : c.contains("dark") ? "#22141c" : "#fde9ef";
  $$('meta[name="theme-color"]').forEach(m => { if (m.content !== v) m.content = v; });
};
new MutationObserver(bar).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
setTimeout(bar, 1500);
// for a moment before the maps arrive there are none: keep the voice player from starting then
const baseHome = home;
home = () => { baseHome(); if (!DATA.length) $("#app .bento .cover")?.classList.remove("cover"); };
// saved videos: one compact table that scrolls inside itself, so the home page stays short
const vt = document.createElement("style");
vt.textContent = `
.ofc .vtab{max-height:264px;overflow-y:auto;overscroll-behavior:contain;margin-top:8px;border:1px solid var(--pl);border-radius:14px;counter-reset:v}
.ofc .vtab .pack{display:grid;grid-template-columns:28px 1fr 64px auto;gap:8px;padding:5px 10px;font-size:13px}
.ofc .vtab .pack::before{counter-increment:v;content:counter(v);opacity:.6}
.ofc .vtab .pack b{min-width:0}
.ofc .vtab .pack small{text-align:right}
.ofc .vtab .pack button{padding:4px 10px;min-height:0;font-size:12px}`;
document.head.append(vt);
new MutationObserver(() => {
  const rows = $$(".ofc>h3~.pack");
  if (!rows.length) return;
  const box = document.createElement("div");
  box.className = "vtab";
  rows[0].before(box);
  box.append(...rows);
  box.previousElementSibling.textContent = "Saved videos (" + rows.length + ")";
}).observe(document.body, { childList: true, subtree: true });
})();
