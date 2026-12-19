// Fragments layout layer: a floating pill navigation bar (bottom of the screen on phones, top on computers),
// plus phone-friendly versions of the map, pages and pop-ups. Loaded last by the loader in data.js.
(() => {
// let the page use the whole screen on phones with notches
const vm = document.querySelector('meta[name="viewport"]');
if (vm && !/viewport-fit/.test(vm.content)) vm.content += ", viewport-fit=cover";

const css = document.createElement("style");
css.id = "mobile-css";
css.textContent = `
:focus-visible{outline:3px solid var(--pk);outline-offset:2px}
#top .pl.sm-pill{background:none;color:var(--tx)}
#top .pl.sm-pill.on{background:var(--pl);color:var(--pk)}
main select{border:0;border-radius:999px;background:#fff;color:var(--tx);font:inherit;font-weight:600;padding:10px 16px;box-shadow:0 4px 14px rgba(240,110,156,.15);max-width:100%}
html.dark main select{background:#36202c}
#top .lg{gap:10px}
#top .lg .lgc{width:46px;height:46px;border-radius:50%;flex:none;display:grid;place-items:center;color:#fff;background:linear-gradient(135deg,var(--pk2),var(--pk));box-shadow:0 6px 16px rgba(240,110,156,.38)}
#top .lg .lgc svg{width:26px;height:26px}
#top .pl{display:flex;align-items:center;gap:7px;transition:background .15s,color .15s}
#top .pl .pi svg{width:19px;height:19px;display:block;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
#top .pl:hover{background:var(--pl)}
@media(min-width:821px){
  #top{max-width:1100px;width:calc(100% - 24px);margin:12px auto;flex-wrap:nowrap;padding:8px 14px 8px 8px}
  #top nav{gap:4px}
}
@media(max-width:820px){
  #top{position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));margin:0;padding:8px;gap:6px;border-radius:999px;z-index:50;flex-wrap:nowrap;
       box-shadow:0 10px 34px rgba(90,57,71,.22);transition:transform .25s}
  #top .lg{margin:0;flex:none;font-size:0}
  #top .lg .lgc{width:52px;height:52px}
  #top .lg .lgc svg{width:28px;height:28px}
  #top nav{flex:1;min-width:0;justify-content:space-between;gap:0}
  #top .pl{flex:1;min-width:0;flex-direction:column;gap:3px;padding:8px 0 7px;border-radius:20px;font-size:10px;line-height:1.1;font-weight:700;letter-spacing:-.1px;text-align:center}
  #top .pl .pi svg{width:22px;height:22px}
  #top .pl .lb{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #top .pl.on::after{content:"";width:4px;height:4px;border-radius:50%;background:var(--pk);margin-top:1px}
  #top .pl:not(.on)::after{content:"";width:4px;height:4px;margin-top:1px}
  #top .thm{position:fixed;top:calc(10px + env(safe-area-inset-top,0px));right:10px;z-index:40;width:42px;height:42px;box-shadow:0 4px 14px rgba(240,110,156,.22)}
  body.mv #top .thm{display:none}
  body.pn #top{transform:translateY(160%)}
  main{padding-top:58px;padding-bottom:calc(104px + env(safe-area-inset-bottom,0px))}
  input,select,textarea{font-size:16px}
  .card{padding:16px}
  .hero .pk,.hero .ghost{margin:4px 8px 4px 0!important}
  .art{max-width:170px;margin:0 auto}
  /* map screen */
  .tool{flex-wrap:nowrap;overflow-x:auto;padding:max(8px,env(safe-area-inset-top,0px)) 12px 10px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
  .tool::-webkit-scrollbar{display:none}
  .tool>*{flex:none}
  .tool button,.tool input,.tool select{padding:10px 16px}
  #mm{display:none}
  .stt{left:12px;bottom:calc(92px + env(safe-area-inset-bottom,0px));max-width:calc(100% - 24px)}
  .qfab{left:auto;right:12px;bottom:calc(140px + env(safe-area-inset-bottom,0px))}
  #panel{bottom:12px;max-height:72%;border-radius:26px 26px 22px 22px;padding:18px 16px calc(18px + env(safe-area-inset-bottom,0px))}
  #panel .f.fx{padding:10px}
  /* pop-ups slide up from the bottom like a sheet */
  body>small[style*="position:fixed"]{top:2px!important;bottom:auto!important}
  #qz{padding:0;align-items:flex-end}
  #qz .qb{margin:0;max-width:none;border-radius:26px 26px 0 0;max-height:92dvh;overflow:auto;padding:16px 16px calc(18px + env(safe-area-inset-bottom,0px))}
  #pdf header{flex-wrap:wrap}
}
@media(max-width:380px){#top .pl{font-size:9.5px}#top .lg .lgc{width:46px;height:46px}}
`;
document.head.append(css);

// ---- icons ----
const ICONS = {
  Home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  Maps: '<rect x="3" y="9.5" width="6" height="5" rx="1.5"/><rect x="15" y="3.5" width="6" height="5" rx="1.5"/><rect x="15" y="15.5" width="6" height="5" rx="1.5"/><path d="M9 12h2.5V6H15M11.5 12v6H15"/>',
  Create: '<path d="M12 5v14M5 12h14"/>',
  Summaries: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  "My maps": '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>'
};
const svg = d => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.innerHTML = d; return s; };

const nav = $("#top nav");
// idempotent: other scripts sometimes rebuild a pill, so this puts the icon and order back
const dress = () => {
  if (!nav) return;
  const pills = [...nav.querySelectorAll("a.pl")];
  const label = a => (a.querySelector(".lb") || a).textContent.trim();
  const order = ["Home", "Maps", "Create", "Summaries", "My maps"];
  const want = order.map(t => pills.find(a => label(a) === t)).filter(Boolean);
  if (want.some((a, i) => nav.children[i] !== a)) want.forEach(a => nav.append(a));
  pills.forEach(a => {
    const t = label(a);
    if (!ICONS[t] || a.querySelector(".pi")) return;
    a.replaceChildren(h("span", { class: "pi" }, svg(ICONS[t])), h("span", { class: "lb" }, t));
  });
};
dress();
if (nav) new MutationObserver(dress).observe(nav, { childList: true, subtree: true });
const lg = $("#top .lg");
if (lg && !lg.querySelector(".lgc")) {
  lg.replaceChildren(h("span", { class: "lgc" }, svg('<rect x="4" y="10" width="16" height="10" rx="2"/><path d="M12 10v10M4 14h16"/><path d="M12 10C9.5 10 8 9 8 7.6 8 6.4 9 5.6 10 5.6c1.3 0 2 1.4 2 4.4 0-3 .7-4.4 2-4.4 1 0 2 .8 2 2 0 1.4-1.5 2.4-4 2.4"/>')), h("span", { class: "gt" }, "fragments"));
  lg.querySelector("svg").style.cssText = "fill:none;stroke:#fff;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round";
  lg.setAttribute("aria-label", "fragments home");
}

// ---- which pill is active ----
const sync = () => {
  const hs = location.hash || "#/";
  const want = hs.startsWith("#/s/") || hs === "#/preview" ? "Maps" : hs === "#/create" ? "Create" : hs === "#/summaries" ? "Summaries" : hs === "#/mine" ? "My maps" : hs === "#/" ? "Home" : "";
  $$("#top nav a.pl").forEach(a => { const on = a.textContent.trim() === want; a.classList.toggle("on", on); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); });
  document.body.classList.toggle("mv", !!$("#mv"));
};
addEventListener("hashchange", () => setTimeout(sync, 60));
new MutationObserver(() => { clearTimeout(sync.t); sync.t = setTimeout(sync, 30); }).observe($("#app"), { childList: true });

// ---- map on a phone: readable starting zoom, dock hides while a fragment is open ----
const prevView = view;
view = d => {
  prevView(d);
  sync();
  const panel = $("#panel");
  if (panel) new MutationObserver(() => document.body.classList.toggle("pn", panel.classList.contains("o"))).observe(panel, { attributes: true, attributeFilter: ["class"] });
  document.body.classList.remove("pn");
  if (innerWidth <= 820) setTimeout(() => {
    const vp = $("#vp"), world = $("#world");
    if (!vp || !world) return;
    const k = () => new DOMMatrix(getComputedStyle(world).transform).a;
    const root = world.querySelector("button.n");
    if (!root) return;
    const r = root.getBoundingClientRect();
    for (let i = 0; i < 25 && k() < 0.72; i++) vp.dispatchEvent(new WheelEvent("wheel", { deltaY: -100, clientX: 0, clientY: r.top + r.height / 2, bubbles: true, cancelable: true }));
  }, 350);
};
sync();
})();
