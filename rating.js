// Map ratings: a face that reacts while you slide. Colours follow the theme (pink / blue, light / dark).
(() => {
const PAL = { // [very bad, bad, okay, good, great] background, then ink
  "": [["#d9a7b8","#eaaec0","#ffd3c4","#ffc2d6","#ff9fc0"], "#4a1530"],
  dark: [["#2a1420","#3d1a2c","#54243a","#762c52","#9c336a"], "#ffe6f0"],
  mb: [["#b9c2df","#c3d0f3","#d6e2ff","#b4ccff","#8fb4ff"], "#0b1668"],
  "dark mb": [["#0a0d26","#0d1444","#111d66","#19308f","#2454c7"], "#eef1ff"] };
const WORDS = ["Very confusing", "Needs work", "It’s okay", "Really helpful", "Loved it!"];
const css = document.createElement("style");
css.textContent = `
#rtb{position:fixed;left:0;bottom:92px;z-index:60;border:0;border-radius:0 99px 99px 0;padding:11px 14px 11px 10px;background:var(--pk);color:#fff;font:700 13px system-ui;cursor:pointer}
#rt{position:fixed;inset:0;z-index:95;overflow:auto;display:flex;flex-direction:column;align-items:center;gap:10px;padding:calc(14px + env(safe-area-inset-top,0px)) 16px calc(20px + env(safe-area-inset-bottom,0px));transition:background .35s;text-align:center}
#rt>*{width:min(360px,100%);flex:none}#rt h3,#rt h2,#rt p{margin:0;color:inherit}#rt h2{font-size:28px}
#rt .x{align-self:flex-start;width:40px;height:40px;border:0;border-radius:50%;background:#fff3;color:inherit;font-size:18px}
#rt input[type=range]{accent-color:var(--ink);height:34px}
#rt textarea{box-sizing:border-box;border:2px solid currentColor;border-radius:16px;padding:10px;background:#fff2!important;color:inherit!important;font:inherit}
#rt .go{color:inherit;border:0;border-radius:99px;padding:14px;font:700 16px system-ui;background:currentColor;cursor:pointer}#rt .go span{color:var(--bgm)}
#rt svg path,#rt svg circle,#rt svg ellipse{transition:all .15s}
@media(prefers-reduced-motion:reduce){#rt,#rt *{transition:none!important}}`;
document.head.append(css);

const eye = (x, i) => `<g transform="translate(${x} 92)"><clipPath id="rc${i}"><ellipse rx="44" ry="48"/></clipPath>
<ellipse rx="44" ry="48" fill="#fff"/><g clip-path="url(#rc${i})"><g class="ball">
<circle r="27" fill="var(--iris)"/><circle r="22" fill="none" stroke="#fff5" stroke-width="5"/>
<circle class="gauge" r="22" fill="none" stroke="#ffd36b" stroke-width="5" stroke-linecap="round" pathLength="100" transform="rotate(-90)"/>
<circle class="pup" r="12" fill="#120814"/><circle cx="9" cy="-10" r="6" fill="#fff"/><circle cx="-8" cy="9" r="3" fill="#fff"/></g>
<path class="lid" fill="currentColor"/><path class="low" fill="currentColor"/></g></g>`;
const FACE = `<svg viewBox="0 0 300 220" aria-hidden="true">${eye(90, 0)}${eye(210, 1)}
<path class="brow" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>
<g class="blush" fill="#ff5f8f"><ellipse cx="42" cy="158" rx="22" ry="10"/><ellipse cx="258" cy="158" rx="22" ry="10"/></g>
<path class="tear" fill="#7cc8ff" d="M62 138q-13 19 0 24q13-5 0-24Z"/>
<path class="mouth" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
<path class="spark" fill="#ffd36b" d="M26 22l5 13 13 5-13 5-5 13-5-13-13-5 13-5ZM276 14l4 10 10 4-10 4-4 10-4-10-10-4 10-4Z"/></svg>`;

const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
let device = store("fr-device");
if (!device) store("fr-device", device = crypto.randomUUID());

function open(map, title) {
  const box = document.createElement("div"); box.id = "rt";
  box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Rate this map");
  const old = JSON.parse(store("fr-rate:" + map) || "null");
  box.innerHTML = `<button class="x" aria-label="Close">✕</button><h3></h3><div>${FACE}</div>
<p><small>Left eye: your score · Right eye: everyone’s</small></p><h2 aria-live="polite"></h2><p class="num"></p>
<input type="range" min="0" max="100" aria-label="Your rating"><p class="all">Loading ratings…</p>
<textarea rows="2" maxlength="300" placeholder="Add a note for the owner (optional)"></textarea><button class="go"><span>Send rating</span></button>`;
  document.body.append(box);
  const q = s => box.querySelector(s), all = s => box.querySelectorAll(s), range = q("input"), note = q("textarea");
  q("h3").textContent = "How was “" + title + "”?";
  range.value = old ? (old.s - 1) * 25 : 75; note.value = old?.n || "";
  let avg = 0, blink = false, wink = false, look = [0, 0], last = -1;
  const draw = () => {
    const v = range.value / 100, lvl = Math.round(v * 4), c = document.documentElement.classList;
    const [bgs, ink] = PAL[[c.contains("dark") && "dark", c.contains("mb") && "mb"].filter(Boolean).join(" ")];
    Object.assign(box.style, { background: bgs[lvl], color: ink });
    box.style.setProperty("--bgm", bgs[lvl]); box.style.setProperty("--ink", ink);
    box.style.setProperty("--iris", c.contains("mb") ? "#2454c7" : "#c8457a");
    all(".lid").forEach((e, i) => {
      const shut = blink || (wink && i), y = shut ? 50 : -48 + Math.max(0, .5 - v) * 70, tilt = shut ? 0 : Math.max(0, .5 - v) * (i ? -30 : 30);
      e.setAttribute("d", `M-50 -60H50V${y + tilt}Q0 ${y + 8} -50 ${y - tilt}Z`);
    });
    all(".low").forEach(e => { const y = 52 - Math.max(0, v - .5) * 60; e.setAttribute("d", `M-50 60H50V${y}Q0 ${y - 22 * v} -50 ${y}Z`); });
    all(".ball").forEach(e => e.setAttribute("transform", `translate(${look[0]} ${look[1] + (.5 - v) * 8})`));
    all(".pup").forEach(e => e.setAttribute("r", 7 + v * 9));
    all(".gauge").forEach((e, i) => e.setAttribute("stroke-dasharray", `${i ? avg * 20 : 20 + v * 80} 100`));
    all(".gauge")[1].style.opacity = avg ? 1 : 0;
    const b = (v - .5) * 24;
    q(".brow").setAttribute("d", `M52 ${34 + b}Q90 ${24 - b / 2} 128 ${34 - b}M172 ${34 - b}Q210 ${24 - b / 2} 248 ${34 + b}`);
    const m = q(".mouth"), curve = (v - .5) * 80;
    m.setAttribute("d", `M112 ${174 - curve / 4}Q150 ${174 + curve} 188 ${174 - curve / 4}` + (v > .8 ? "Z" : ""));
    m.setAttribute("fill", v > .8 ? "currentColor" : "none");
    q(".blush").style.opacity = Math.max(0, v - .5); q(".tear").style.opacity = v < .15 ? 1 : 0;
    q(".spark").style.opacity = v > .88 ? 1 : 0;
    q("h2").textContent = WORDS[lvl]; q(".num").textContent = "★".repeat(lvl + 1) + "☆".repeat(4 - lvl);
    if (lvl !== last && last >= 0) navigator.vibrate?.(12);
    last = lvl;
  };
  const load = async () => {
    const r = sb && await sb.rpc("map_rating", { m: map });
    const d = r && !r.error && r.data[0];
    avg = d ? Number(d.avg) || 0 : 0;
    q(".all").textContent = !d ? "Shared ratings aren’t available right now." : d.total ? `Everyone: ${avg.toFixed(1)} of 5 (${d.total} rating${d.total > 1 ? "s" : ""})` : "Be the first to rate this map.";
    draw();
  };
  const move = e => {
    const r = q("svg").getBoundingClientRect(), f = (p, mid) => Math.max(-12, Math.min(12, (p - mid) / 12));
    look = [f(e.clientX, r.left + r.width / 2), f(e.clientY, r.top + r.height / 2)]; draw();
  };
  const timer = setInterval(() => { blink = true; draw(); setTimeout(() => { blink = false; draw(); }, 140); }, 3500);
  const close = () => { clearInterval(timer); removeEventListener("hashchange", close); box.remove(); };
  addEventListener("hashchange", close);
  box.onpointermove = move; box.onpointerdown = move; q(".x").onclick = close;
  range.oninput = draw;
  range.onchange = () => { range.value = Math.round(range.value / 25) * 25; draw(); };
  note.onfocus = note.oninput = () => { look = [(note.value.length % 24) - 12, 12]; draw(); };
  q(".go").onclick = async () => {
    const s = Math.round(range.value / 25) + 1, label = q(".go span"), btn = q(".go");
    btn.disabled = true; label.textContent = "Sending…";
    const r = sb && await sb.rpc("rate_map", { m: map, d: device, s, n: note.value.trim() });
    btn.disabled = false;
    if (!r || r.error) return label.textContent = "Couldn’t send. Tap to try again";
    store("fr-rate:" + map, JSON.stringify({ s, n: note.value.trim() }));
    label.textContent = "Thank you! ✓"; wink = true; draw(); setTimeout(() => { wink = false; draw(); }, 700);
    load();
  };
  draw(); load();
}

const btn = document.createElement("button"); btn.id = "rtb"; btn.textContent = "★ Rate";
const sync = () => {
  const i = location.hash.match(/^#\/s\/(\d+)/), d = i && DATA[+i[1]];
  if (!d) return btn.remove();
  btn.onclick = () => open(d.key ? "k:" + d.key : "b:" + d.tree.t, d.tree.t);
  document.body.append(btn);
};
addEventListener("hashchange", sync);
new MutationObserver(sync).observe(app, { childList: true });
sync();
})();
