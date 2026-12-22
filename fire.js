// Fragments fire highlight: chosen by an admin only. Not a "verified" or "new" mark.
(() => {
if (!sb) return;
const css = document.createElement("style");
css.textContent = `
.tile.fire,.n.rt.fire{position:relative;overflow:visible;border:2px solid transparent;background:linear-gradient(var(--fbg),var(--fbg)) padding-box,linear-gradient(35deg,#ffd36b,#f06e9c 30%,#c9a8ff 65%,#f8c6da) border-box!important;animation:fireGlow 2.4s ease-in-out infinite alternate}
.tile.fire{--fbg:#fff}
html.dark .tile.fire{--fbg:#36202c}
.n.rt.fire{--fbg:var(--pk);padding-left:24px}
.tile.fire small{padding-left:14px;display:block}
@keyframes fireGlow{from{box-shadow:-3px 3px 10px rgba(240,110,156,.3)}to{box-shadow:-5px 5px 22px rgba(255,120,110,.55)}}
.flm{position:absolute;left:-13px;bottom:-9px;width:36px;height:56px;pointer-events:none;filter:drop-shadow(0 0 5px rgba(255,90,140,.7))}
.flm path{transform-box:fill-box;transform-origin:50% 100%;animation:flick 1.3s ease-in-out infinite alternate}
.flm path:nth-child(2){animation-duration:.9s;animation-delay:-.4s}
.flm path:nth-child(3){animation-duration:.7s;animation-delay:-.2s}
@keyframes flick{from{transform:scale(1,.9) skewX(-3deg)}to{transform:scale(.93,1.07) skewX(4deg)}}
.fem{display:inline-block;margin-right:4px}
@media(prefers-reduced-motion:reduce){.tile.fire,.n.rt.fire,.flm path{animation:none}}`;
document.head.append(css);

const on = new Set();
const id = d => d.key || "local:" + d.subject;
const flame = () => {
  const s = document.createElement("span");
  s.innerHTML = '<svg class="flm" viewBox="0 0 36 56" aria-hidden="true"><path fill="#b65cc4" opacity=".75" d="M20 55C5 55 0 43 4 32c2 5 4 6 6 6C6 24 14 14 12 2c11 9 10 18 14 25 2-2 3-5 3-8 8 14 8 36-9 36z"/><path fill="#ff5c8a" d="M20 54c-11 0-14-9-10-17 1 3 3 4 4 4-2-10 6-14 5-25 8 9 5 15 9 20 1-1 2-3 2-5 6 10 3 23-10 23z"/><path fill="#ffd873" d="M20 53c-7 0-9-7-5-12 1 2 2 2 3 2-1-6 3-9 3-14 3 7 8 12 7 17-1 4-4 7-8 7z"/></svg>';
  return s.firstChild;
};
function mark(el, d, title) {
  if (!el || !d) return;
  const want = on.has(id(d));
  if (want === el.classList.contains("fire")) return;
  el.classList.toggle("fire", want);
  if (want) {
    (title || el).prepend(h("span", { class: "fem", role: "img", "aria-label": "Highlighted", title: "Highlighted" }, "🔥"));
    el.append(flame());
  } else el.querySelectorAll(".fem,.flm").forEach(x => x.remove());
}
function paint() {
  $$("#app a.tile").forEach(a => {
    const m = (a.getAttribute("href") || "").match(/^#\/s\/(\d+)/);
    if (m) mark(a, DATA[+m[1]], a.querySelector("b"));
  });
  const m = location.hash.match(/^#\/s\/(\d+)/);
  if (m) mark($("#world .n.rt"), DATA[+m[1]]);
  adminBox();
}

// ---- admin switches (the database also enforces this) ----
let isAdmin = false;
function adminBox() {
  const old = $("#firebox"), bento = $("#app .bento");
  if (location.hash !== "#/admin" || !isAdmin) { if (old) old.remove(); return; }
  if (old || !bento) return;
  const rows = DATA.map(d => {
    const b = h("button", { class: "sm sp2" });
    const label = () => { const x = on.has(id(d)); b.textContent = x ? "🔥 On · turn off" : "Turn on"; b.setAttribute("aria-pressed", x); };
    b.onclick = async () => {
      b.disabled = true;
      const x = on.has(id(d)), T = sb.from("map_highlights");
      const r = await (x ? T.delete().eq("map_id", id(d)) : T.insert({ map_id: id(d) })).select();
      b.disabled = false;
      if (r.error || !r.data.length) alert("Could not save: " + (r.error ? r.error.message : "not allowed"));
      await load();
      label();
    };
    label();
    return h("div", { class: "row", style: "margin:10px 0" }, h("b", {}, d.subject), b);
  });
  bento.append(h("section", { class: "card wide", id: "firebox" }, h("h2", {}, "Fire highlights"),
    h("small", { class: "mu" }, "Draws attention to a map. It does not mean verified or new."), ...rows));
}
async function load() {
  const r = await sb.from("map_highlights").select("map_id");
  if (r.error) return console.warn("Fire highlights:", r.error.message);
  on.clear();
  r.data.forEach(x => on.add(x.map_id));
  paint();
}
async function who() {
  const { data: { session } } = await sb.auth.getSession();
  let ok = false;
  if (session) {
    const a = await sb.from("admins").select("user_id").eq("user_id", session.user.id);
    ok = !!(a.data && a.data.length);
  }
  isAdmin = ok;
  paint();
}
new MutationObserver(paint).observe(app, { childList: true, subtree: true });
addEventListener("hashchange", load);
sb.auth.onAuthStateChange(() => setTimeout(who, 0));
load();
who();
})();
