// Voice explainer: the "now studying" player, a player in the side panel and a tag on map titles.
(() => {
const css = document.createElement("style");
css.textContent = `
.vp{--a:#f06e9c;--c1:#4a1c36;--c2:#d9588a;padding:0 0 18px!important;text-align:center;overflow:hidden}
html.mb .vp{--a:#2454C7;--c1:#050a38;--c2:#3a62d0}
html.dark.mb .vp{--a:#7f9df0}
.vp-cv{margin:0 34px;min-height:230px;padding:24px 18px 46px;border-radius:0 0 999px 999px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px;color:#fff;background:linear-gradient(var(--c1),var(--c2));box-shadow:0 18px 30px rgba(20,10,40,.3)}
html.mb .vp-cv{background:radial-gradient(circle,#fff 1.2px,transparent 2px) 0 0/58px 64px,linear-gradient(var(--c1),var(--c2))}
.vp-cv b{font-size:19px;line-height:1.25;max-width:90%}.vp-cv small{max-width:72%}.vp-cv small{color:#fff;opacity:.8}.vp-cv .st{font-size:30px}
.vp svg{display:block;width:calc(100% - 36px);max-width:320px;margin:-34px auto 0;overflow:visible;cursor:pointer}
.vp path{fill:none;stroke-width:4;stroke-linecap:round}
.vp-btns{display:flex;justify-content:center;align-items:center;gap:22px;margin-top:8px}
.vp-btns button{border:0;background:none;color:var(--tx);font-size:18px;width:46px;height:46px;cursor:pointer}
.vp-btns .go{width:64px;height:64px;border-radius:50%;background:var(--a);color:#fff;font-size:22px;box-shadow:0 8px 20px rgba(20,10,60,.3)}
.vp-voice{margin:8px 0 14px}
.vp-voice summary{list-style:none;cursor:pointer;padding:11px 16px;border-radius:999px;background:var(--pl);color:var(--tx);font-weight:700;font-size:14px}
.vp-voice summary::-webkit-details-marker{display:none}
.vp-voice summary::after{content:"▾";float:right}.vp-voice[open] summary::after{content:"▴"}
.vp-voice[open] summary{margin-bottom:8px}
.vp-map{padding-bottom:4px;text-align:center}
.vp-map .vp-cv{min-height:96px;margin:0 auto;max-width:210px;padding:10px 10px 26px}
.vp-map .vp-cv b{font-size:14px}.vp-map .vp-cv small{font-size:11px}
.vp-map svg{max-width:240px;margin-top:-24px}
.vp-map .vp-btns{margin-top:0}.vp-map .vp-btns button{width:40px;height:40px;font-size:14px}.vp-map .vp-btns .go{width:48px;height:48px;font-size:17px}
.vp-map .st{display:none}`;
document.head.append(css);
const audio = new Audio();
audio.preload = "metadata";
const time = t => isFinite(t) ? Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0") : "0:00";
const views = new Set(); // every player on screen redraws together
const redraw = () => views.forEach(v => v.el.isConnected ? v.draw() : views.delete(v));
audio.onplay = audio.onpause = audio.ontimeupdate = audio.onloadedmetadata = redraw;
const voices = () => DATA.flatMap(d => d.nodes.filter(n => n.a).map(n => ({ d, n })));
const remember = n => { S.voice = n.id; save(); };

function build(d, n, inMap) {
  const list = voices();
  let i = list.findIndex(x => x.n.id === n.id);
  const title = h("b", { dir: "auto" }), note = h("small", {}), clock = h("small", {});
  const arc = document.createElement("div");
  arc.innerHTML = '<svg viewBox="0 0 300 90" role="img" aria-label="Voice progress"><path d="M12 6Q150 160 288 6" stroke="var(--pl)"/><path d="M12 6Q150 160 288 6" pathLength="100" stroke="var(--a)" stroke-dasharray="0 100"/></svg>';
  const svg = arc.firstChild, done = svg.lastChild;
  const go = h("button", { class: "go", "aria-label": "Play voice explainer" });
  const draw = () => {
    const mine = n.a && audio.src === n.a;
    el.firstChild.dataset.map = d.i; // cover.js puts this map's picture in the shape
    title.textContent = n.t;
    note.textContent = d.subject + (n.a ? "" : " · no voice yet");
    go.textContent = mine && !audio.paused ? "❚❚" : "▶";
    go.style.opacity = n.a ? 1 : .45;
    done.style.strokeDasharray = (mine && audio.duration ? audio.currentTime / audio.duration * 100 : 0) + " 100";
    clock.textContent = mine ? time(audio.currentTime) + " / " + time(audio.duration) : "0:00";
  };
  const play = () => {
    if (!n.a) return jump(d.i, n.id);
    if (audio.src !== n.a) audio.src = n.a;
    remember(n);
    audio.paused ? audio.play().catch(() => note.textContent = "Could not play this voice file.") : audio.pause();
  };
  // home: the arrows go through the recordings; map: they jump 10 seconds
  const move = k => {
    if (inMap) { if (audio.src === n.a) audio.currentTime = Math.max(0, audio.currentTime + k * 10); return; }
    if (!list.length) return;
    audio.pause();
    ({ d, n } = list[i = (i + k + list.length) % list.length]);
    remember(n);
    draw();
  };
  go.onclick = play;
  svg.onclick = e => {
    if (audio.src !== n.a || !audio.duration) return;
    const r = svg.getBoundingClientRect();
    audio.currentTime = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * audio.duration;
  };
  const el = h("section", { class: inMap ? "vp vp-map" : "card vp" },
    h("div", { class: "vp-cv" }, h("span", { class: "st" }, "✦"), h("small", {}, inMap ? "listen" : "now studying"), title, note),
    svg, clock,
    h("div", { class: "vp-btns" },
      h("button", { "aria-label": inMap ? "Back 10 seconds" : "Previous", onclick: () => move(-1) }, inMap ? "↺10" : "◀◀"), go,
      h("button", { "aria-label": inMap ? "Forward 10 seconds" : "Next", onclick: () => move(1) }, inMap ? "10↻" : "▶▶")),
    !inMap && h("button", { class: "ch", onclick: () => jump(d.i, n.id) }, "Open in map"));
  views.add({ el, draw });
  draw();
  return el;
}

function player() {
  const old = $("#app .bento .cover")?.closest("section");
  if (!old) return;
  const list = voices();
  const ls = S.last && (S.last.k ? DATA.find(z => z.key == S.last.k) : DATA[S.last.s]);
  const last = ls?.nodes.find(n => n.id === S.last.id);
  const found = list.find(x => x.n.id === S.voice) || list.find(x => x.n === last) || list[0];
  const d = found?.d || ls || DATA[0];
  old.replaceWith(build(d, found?.n || last || d.fr[0] || d.nodes[0]));
}

let cur = null;
const oldHome = home, oldView = view;
home = () => { oldHome(); player(); };
view = d => { cur = d; oldView(d); tag(); };
function tag() {
  if (!cur || !$("#world")) return;
  $$("#world button.n").forEach(b => {
    const lab = b.getAttribute("aria-label") || "", sm = b.querySelector("small");
    if (!sm || sm.querySelector(".vm") || !cur.nodes.some(n => n.a && lab.startsWith(n.t + " "))) return;
    sm.prepend(h("span", { class: "mc v vm" }, "🎙"));
  });
  const p = $("#panel"), t = p?.querySelector("h3");
  if (!t || p.querySelector(".vp-voice")) return;
  const n = cur.nodes.find(x => x.t === t.textContent);
  if (!n?.a) return;
  // hidden under its name until tapped
  t.after(h("details", { class: "vp-voice" }, h("summary", {}, "🎙 Voice explainer"), build(cur, n, true)));
}
new MutationObserver(tag).observe(app, { childList: true, subtree: true });
setInterval(tag, 900);
// keeps playing between the map and home, stops anywhere else
addEventListener("hashchange", () => { if (!/^(#\/?|#\/s\/\d+.*)?$/.test(location.hash)) audio.pause(); });
route();
})();
