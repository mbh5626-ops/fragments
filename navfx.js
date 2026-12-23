// Curved bottom navigation with a floating bubble (phones only; computers keep the top bar).
(() => {
const top = $("#top"), nav = $("#top nav");
if (!top || !nav) return;
const css = document.createElement("style");
css.textContent = `
.nfx-bg,.nfx-b{display:none}
@media(max-width:820px){
html{--nb:#fff;--ni:#5a3947;--n1:#f58bb2;--n2:#b83d69;--nc:#fff}
html.dark{--nb:#3a2230;--ni:#f8e4ec;--n1:#f6bdd1;--n2:#e0638f;--nc:#2a1620}
html.mb{--nb:#101D79;--ni:#fff;--n1:#5f8dff;--n2:#142FA8;--nc:#fff}
html.mb.dark{--nb:#f4f7ff;--ni:#101D79;--n1:#7fa4ff;--n2:#2454C7;--nc:#fff}
#top#top#top{left:0!important;right:0!important;bottom:0!important;width:auto!important;margin:0!important;border-radius:0!important;border:0!important;background:none!important;box-shadow:none!important;backdrop-filter:none!important;padding:0 10px env(safe-area-inset-bottom,0px)!important;overflow:visible!important}
#top#top#top .lg{display:none!important}
.nfx-bg{display:block;position:absolute;left:0;top:0;width:100%;height:100%;z-index:0;filter:drop-shadow(0 -4px 12px rgba(20,8,30,.18));pointer-events:none}
.nfx-bg path{fill:var(--nb)}
#top#top#top nav{position:relative;z-index:1;height:66px;width:100%}
#top#top#top nav a.pl{height:66px;justify-content:center;background:none!important;color:var(--ni)!important;border-radius:0;padding:0!important;gap:0;-webkit-tap-highlight-color:transparent}
#top#top#top nav a.pl::after{display:none!important}
#top#top#top nav a.pl .lb{display:none}
#top#top#top nav a.pl.on{justify-content:flex-end;padding-bottom:9px!important}
#top#top#top nav a.pl.on .pi{visibility:hidden;height:0}
#top#top#top nav a.pl.on .lb{display:block;font-size:10.5px}
.nfx-b{display:grid;place-items:center;position:absolute;left:0;top:-22px;width:52px;height:52px;border-radius:50%;z-index:2;pointer-events:none;color:var(--nc);background:linear-gradient(135deg,var(--n1),var(--n2));box-shadow:0 8px 18px rgba(20,8,40,.3)}
.nfx-b svg{width:25px;height:25px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.nfx-b[hidden]{display:none}
}`;
document.head.append(css);

const NS = "http://www.w3.org/2000/svg";
const bg = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path");
bg.setAttribute("class", "nfx-bg");
bg.setAttribute("aria-hidden", "true");
bg.append(path);
const bubble = h("span", { class: "nfx-b", "aria-hidden": "true" });
top.prepend(bg);
top.append(bubble);

// x = centre of the notch; null draws a flat bar
function draw(x, lift = 0) {
  const W = top.clientWidth, H = top.clientHeight;
  const r = x === null ? 22 : Math.max(0, Math.min(22, x - 50));
  const notch = x === null ? "" : `L${x - 50} 0C${x - 28} 0 ${x - 32} 36 ${x} 36S${x + 28} 0 ${x + 50} 0`;
  const r2 = x === null ? 22 : Math.max(0, Math.min(22, W - x - 50));
  path.setAttribute("d", `M0 ${r}Q0 0 ${r} 0${notch}L${W - r2} 0Q${W} 0 ${W} ${r2}V${H}H0Z`);
  if (x !== null) bubble.style.transform = `translate(${x - 26}px,${-lift}px)`;
}
const still = matchMedia("(prefers-reduced-motion:reduce)");
let at = null, goal = null, frame = 0, seen = "";
// Maps is a section of the homepage, so there the bubble follows what is on screen
function spy() {
  if (!$("#app .hero")) return;
  const title = $$("#app h2").find(x => x.textContent.trim() === "Maps");
  if (!title) return;
  const box = (title.closest("section") || title).getBoundingClientRect();
  const want = box.top < innerHeight * .5 && box.bottom > innerHeight * .35 ? "Maps" : "Home";
  nav.querySelectorAll("a.pl").forEach(a => {
    const on = a.textContent.trim() === want;
    if (a.classList.contains("on") !== on) a.classList.toggle("on", on);
  });
}
function update() {
  if (innerWidth > 820) return;
  spy();
  const a = nav.querySelector("a.pl.on");
  const box = a && a.getBoundingClientRect();
  const x = box ? Math.round(box.left + box.width / 2 - top.getBoundingClientRect().left) : null;
  const sig = x + "|" + top.clientWidth + "|" + top.clientHeight;
  if (sig === seen) return;
  seen = sig;
  cancelAnimationFrame(frame);
  bubble.hidden = x === null;
  const icon = a && a.querySelector(".pi svg");
  const swap = () => icon && bubble.replaceChildren(icon.cloneNode(true));
  const from = at, moved = goal !== x;
  goal = x;
  if (x === null || from === null || !moved || still.matches) { swap(); at = x; return draw(x); }
  // hop: the further the jump, the higher the bubble goes
  const t0 = performance.now(), lift = Math.min(52, Math.abs(x - from) * .24);
  let swapped = false;
  const step = now => {
    const t = Math.min(1, (now - t0) / 520), e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    at = from + (x - from) * e;
    if (!swapped && t > .5) { swap(); swapped = true; }
    draw(at, Math.sin(Math.PI * t) * lift);
    if (t < 1) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}
new MutationObserver(update).observe(nav, { attributes: true, attributeFilter: ["class"], subtree: true, childList: true });
addEventListener("resize", update);
addEventListener("scroll", update, { capture: true, passive: true });
setInterval(update, 250);
update();
})();
