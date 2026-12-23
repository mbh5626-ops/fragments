// Voice explainer: the "now studying" player, a player in the side panel and a tag on map titles.
(() => {
const css = document.createElement("style");
css.textContent = `
.vp{--a:#f06e9c;--c1:#4a1c36;--c2:#d9588a;padding:0 0 18px!important;text-align:center;overflow:hidden}
html.mb .vp{--a:#2454C7;--c1:#050a38;--c2:#3a62d0}
html.dark.mb .vp{--a:#7f9df0}
.vp-cv{margin:0 34px;min-height:230px;padding:24px 18px 46px;border-radius:0 0 999px 999px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px;color:#fff;background:linear-gradient(var(--c1),var(--c2));box-shadow:0 18px 30px rgba(20,10,40,.3)}
html.mb .vp-cv{background:radial-gradient(circle,#fff 1.2px,transparent 2px) 0 0/58px 64px,linear-gradient(var(--c1),var(--c2))}
.vp-cv b{font-size:19px;line-height:1.25}.vp-cv small{color:#fff;opacity:.8}.vp-cv .st{font-size:30px}
.vp svg{display:block;width:calc(100% - 36px);max-width:320px;margin:-34px auto 0;overflow:visible;cursor:pointer}
.vp path{fill:none;stroke-width:4;stroke-linecap:round}
.vp-btns{display:flex;justify-content:center;align-items:center;gap:22px;margin-top:8px}
.vp-btns button{border:0;background:none;color:var(--tx);font-size:18px;width:46px;height:46px;cursor:pointer}
.vp-btns .go{width:64px;height:64px;border-radius:50%;background:var(--a);color:#fff;font-size:22px;box-shadow:0 8px 20px rgba(20,10,60,.3)}
.vp-voice{width:100%;margin-top:6px}`;
document.head.append(css);
const audio = new Audio();
audio.preload = "metadata";
const time = t => isFinite(t) ? Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0") : "0:00";
let pick = null; // fragment chosen with the player arrows

function player() {
  const old = $("#app .bento .cover")?.closest("section");
  if (!old) return;
  const ls = S.last && (S.last.k ? DATA.find(z => z.key == S.last.k) : DATA[S.last.s]);
  const d = pick?.d || ls || DATA.find(x => x.nodes.some(n => n.a)) || DATA[0];
  const list = d.fr.length ? d.fr : d.nodes;
  let i = Math.max(0, list.findIndex(n => n.id === (pick?.id || S.last?.id)));
  const title = h("b", { dir: "auto" }), note = h("small", {}), clock = h("small", {});
  const arc = document.createElement("div");
  arc.innerHTML = '<svg viewBox="0 0 300 90" role="img" aria-label="Voice progress"><path d="M12 6Q150 160 288 6" stroke="var(--pl)"/><path d="M12 6Q150 160 288 6" pathLength="100" stroke="var(--a)" stroke-dasharray="0 100"/></svg>';
  const svg = arc.firstChild, done = svg.lastChild;
  const go = h("button", { class: "go", "aria-label": "Play voice explainer" });
  const draw = () => {
    const n = list[i], mine = n.a && audio.src === n.a;
    title.textContent = n.t;
    note.textContent = d.subject + (n.a ? " · 🎙 voice explainer" : " · no voice yet");
    go.textContent = mine && !audio.paused ? "❚❚" : "▶";
    go.style.opacity = n.a ? 1 : .45;
    done.style.strokeDasharray = (mine && audio.duration ? audio.currentTime / audio.duration * 100 : 0) + " 100";
    clock.textContent = mine ? time(audio.currentTime) + " / " + time(audio.duration) : "0:00";
  };
  const move = k => { audio.pause(); i = (i + k + list.length) % list.length; pick = { d, id: list[i].id }; draw(); };
  go.onclick = () => {
    const n = list[i];
    if (!n.a) return jump(d.i, n.id);
    if (audio.src !== n.a) audio.src = n.a;
    audio.paused ? audio.play().catch(() => note.textContent = "Could not play this voice file.") : audio.pause();
  };
  svg.onclick = e => {
    if (audio.src !== list[i].a || !audio.duration) return;
    const r = svg.getBoundingClientRect();
    audio.currentTime = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * audio.duration;
  };
  audio.onplay = audio.onpause = audio.ontimeupdate = audio.onloadedmetadata = draw;
  old.replaceWith(h("section", { class: "card vp" },
    h("div", { class: "vp-cv" }, h("span", { class: "st" }, "✦"), h("small", {}, "now studying"), title, note),
    svg, clock,
    h("div", { class: "vp-btns" },
      h("button", { "aria-label": "Previous", onclick: () => move(-1) }, "◀◀"), go,
      h("button", { "aria-label": "Next", onclick: () => move(1) }, "▶▶")),
    h("button", { class: "ch", onclick: () => jump(d.i, list[i].id) }, "Open in map")));
  draw();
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
  if (n?.a) t.after(h("audio", { class: "vp-voice", controls: "", preload: "none", src: n.a, onplay: () => audio.pause() }));
}
new MutationObserver(tag).observe(app, { childList: true, subtree: true });
setInterval(tag, 900);
addEventListener("hashchange", () => audio.pause());
route();
})();
