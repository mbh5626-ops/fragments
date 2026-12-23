// Fragments fire highlight: chosen by an admin only. Not a "verified" or "new" mark.
(() => {
if (!sb) return;
const css = document.createElement("style");
css.textContent = `
.tile.fire,.n.rt.fire{position:relative;overflow:visible;border:2px solid transparent;background:linear-gradient(var(--fbg),var(--fbg)) padding-box,linear-gradient(35deg,#ffd36b,#f06e9c 30%,#c9a8ff 65%,#f8c6da) border-box!important;animation:fireGlow 2.4s ease-in-out infinite alternate}
.tile.fire{--fbg:#17061a;color:#fff}.tile.fire small{color:#f3c9dd}
.n.rt.fire{--fbg:var(--pk);padding-left:24px}
.tile.fire small{padding-left:14px;display:block}
@keyframes fireGlow{from{box-shadow:-3px 3px 10px rgba(240,110,156,.3)}to{box-shadow:-5px 5px 22px rgba(255,120,110,.55)}}
.flm{position:absolute;left:-34px;bottom:-18px;width:100px;height:150px;pointer-events:none}
.fem{display:inline-block;margin-right:4px}
@media(prefers-reduced-motion:reduce){.tile.fire,.n.rt.fire{animation:none}}`;
document.head.append(css);

const on = new Set();
const id = d => d.key || "local:" + d.subject;
// particle flame: white-hot core, then gold, pink and violet, rising from the card's corner
const flames = new Set(), still = matchMedia("(prefers-reduced-motion:reduce)").matches;
const TONES = [[56, 100, 85], [42, 100, 62], [14, 100, 58], [338, 95, 55], [290, 70, 42]];
const spawn = () => ({ x: 34 + Math.random() * 12, y: 128 + Math.random() * 6, age: 0, max: 18 + Math.random() * 30, sway: Math.random() * 6.3, w: 3 + Math.random() * 5, spark: Math.random() < .06 });
function step(f) {
  const g = f.g;
  g.clearRect(0, 0, 100, 150);
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < f.p.length; i++) {
    const q = f.p[i], t = ++q.age / q.max;
    if (t >= 1) { f.p[i] = spawn(); f.p[i].age = 0; continue; }
    const vx = Math.sin(q.age / 6 + q.sway) * 1.1 - .55 * (1 - t) + .5 * t, vy = -(1.2 + t * 2.4);
    q.x += vx; q.y += vy;
    const [hu, s, l] = TONES[Math.min(4, t * 5 | 0)];
    g.fillStyle = `hsla(${hu},${s}%,${l}%,${q.spark ? 1 - t : .3 * (1 - t)})`;
    g.beginPath();
    g.ellipse(q.x, q.y, q.spark ? 1 : q.w * (1 - t * .7), q.spark ? 1 : q.w * 2.8 * (1 - t * .5), Math.atan2(vx, -vy), 0, 6.3);
    g.fill();
  }
}
let last = 0;
function tick(now) {
  if (now - last > 33) { last = now; flames.forEach(f => f.c.isConnected ? step(f) : flames.delete(f)); }
  if (flames.size) requestAnimationFrame(tick);
}
const flame = () => {
  const c = h("canvas", { class: "flm", width: 100, height: 150, "aria-hidden": "true" });
  const f = { c, g: c.getContext("2d"), p: Array.from({ length: 80 }, spawn) };
  for (let i = 0; i < 45; i++) step(f);
  if (!still) { flames.add(f); if (flames.size === 1) requestAnimationFrame(tick); }
  return c;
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
