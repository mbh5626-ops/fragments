// Loading screen: gift splash, diagonal wipe, orbiting fragments. Uses only transform and opacity.
(() => {
const css = document.createElement("style");
css.textContent = `
#fl{--a:#f06e9c;--b:#b83d69;position:fixed;inset:0;z-index:200;overflow:hidden;background:var(--bg,#faf4f5);color:var(--b);transition:opacity .35s}
html.dark #fl{--a:#3b1542;--b:#a4487a}
html.mb #fl{--a:#5f7fe0;--b:#142FA8}
html.mb.dark #fl{--a:#050a38;--b:#2454C7}
html.dark #fl{color:#fff}
#fl.out{opacity:0;pointer-events:none}
#fl div{position:absolute;inset:0;display:grid;place-items:center}
#fl svg{width:96px;height:96px;fill:currentColor}
#fl .spin{inset:auto;left:50%;top:50%;width:0;height:0;animation:flspin 1.6s linear infinite}
#fl .spin i{position:absolute;width:11px;height:11px;margin:-5px;background:currentColor;border-radius:3px;transform:rotate(calc(var(--n)*60deg)) translateY(-78px) rotate(45deg);opacity:calc(.25 + var(--n)*.14)}
#fl .core svg{animation:flbeat .8s ease-in-out infinite alternate}
#fl .top{background:linear-gradient(35deg,var(--a),var(--b));color:#fff;align-content:center;gap:10px;font:700 26px/1 inherit;letter-spacing:.12em;clip-path:polygon(0 0,130% 0,115% 100%,0 100%);animation:flwipe .7s .8s cubic-bezier(.7,0,.3,1) forwards}
#fl.quick{background:color-mix(in srgb,var(--bg,#faf4f5) 85%,transparent)}
#fl.quick .top{display:none}
@keyframes flwipe{to{clip-path:polygon(0 0,0 0,-15% 100%,0 100%);visibility:hidden}}
@keyframes flspin{to{transform:rotate(360deg)}}
@keyframes flbeat{to{transform:scale(1.15)}}
@media(prefers-reduced-motion:reduce){#fl .spin,#fl .core svg{animation:none}#fl .top{display:none}}`;
document.head.appendChild(css);
const GIFT = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M6 20h23v10H6zM35 20h23v10H35zM10 34h19v24H10zM35 34h19v24H35z"/><path d="M32 18C24 2 10 8 18 16zM32 18C40 2 54 8 46 16z"/></svg>';
let el, shown = 0, timer;
const show = quick => {
  if (el) return;
  el = document.createElement("div");
  el.id = "fl"; el.setAttribute("role", "status"); el.setAttribute("aria-label", "Loading");
  if (quick) el.className = "quick";
  el.innerHTML = '<div class="spin">' + [0,1,2,3,4,5].map(n => '<i style="--n:' + n + '"></i>').join("") + '</div><div class="core">' + GIFT + '</div><div class="top">' + GIFT + '<span>fragments</span></div>';
  document.body.appendChild(el);
  shown = Date.now();
  timer = setTimeout(hide, 60000); // never trap the visitor
};
const hide = () => {
  if (!el) return;
  clearTimeout(timer);
  const old = el; el = null;
  old.classList.add("out");
  setTimeout(() => old.remove(), 400);
};
const splash = () => { show(false); setTimeout(hide, 2000); };
// After the gift intro on a first visit, otherwise straight away.
const intro = document.getElementById("intro");
if (intro) new MutationObserver((_, o) => { if (!intro.isConnected || intro.classList.contains("x")) { o.disconnect(); splash(); } })
  .observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
else splash();
// Also while something the visitor tapped (file, publish, sign in) takes a while.
let tapped = 0, busy = 0, wait;
addEventListener("click", e => { if (!e.target.closest("#chat,#chatbtn")) tapped = Date.now(); }, true);
const real = window.fetch;
window.fetch = function (...args) {
  const mine = Date.now() - tapped < 1500;
  if (mine && !busy++) wait = setTimeout(() => show(true), 500);
  const done = () => { if (mine && !--busy) { clearTimeout(wait); if (el && el.classList.contains("quick")) setTimeout(hide, Math.max(0, 600 - (Date.now() - shown))); } };
  return real.apply(this, args).finally(done);
};
})();
