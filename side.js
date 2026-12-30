// One side tab for Quizzes (main), Rate and Community. Remove "side.js" from config.js to undo.
(() => {
const css = document.createElement("style");
css.textContent = `#fq-btn,#mv .qfab,#rtb,#chatbtn{display:none!important}
#side{position:fixed;right:0;bottom:calc(150px + env(safe-area-inset-bottom,0px));z-index:60;display:flex;flex-direction:column;align-items:flex-end;gap:8px;pointer-events:none}
#side button{border:0;border-radius:999px 0 0 999px;color:#fff;font:700 13px system-ui;padding:11px 16px 11px 12px;white-space:nowrap;cursor:pointer;pointer-events:auto;transition:transform .25s}
#side .main{background:var(--pk,#b83d69);font-size:16px;padding:14px 18px 14px 12px;transform:translateX(calc(100% - 44px))}
#side .sub{background:#171138;transform:translateX(100%);visibility:hidden;transition:transform .25s,visibility .25s}
#side.out button{transform:none;visibility:visible}
@media(prefers-reduced-motion:reduce){#side button{transition:none!important}}`;
document.head.append(css);
const box = document.createElement("div"); box.id = "side"; document.body.append(box);
let timer, last = "";
const close = () => { clearTimeout(timer); box.classList.remove("out"); };
// the Quizzes button on a map is ".qfab" (or "#fq-btn" if that add-on is loaded)
const find = () => ["#fq-btn:not([hidden]), #mv .qfab", "#rtb", "#chatbtn"].map(q => document.querySelector(q)).filter(Boolean);
function draw() {
  const list = find();
  const key = list.map(b => (b.id || "quiz") + b.textContent).join();
  if (key === last) return;
  last = key;
  const make = (src, main) => {
    const i = list.indexOf(src);
    const b = document.createElement("button");
    b.textContent = src.textContent;
    b.className = main ? "main" : "sub";
    b.onclick = e => {
      e.stopPropagation();
      clearTimeout(timer);
      // first tap on the tab slides it out, the next tap opens
      if (box.classList.contains("out") || e.detail === 0) { close(); (find()[i] || src).click(); }
      else { box.classList.add("out"); timer = setTimeout(close, 5000); }
    };
    return b;
  };
  box.replaceChildren(...list.slice(1).map(s => make(s)), ...list.slice(0, 1).map(s => make(s, true)));
}
addEventListener("click", e => { if (!box.contains(e.target) && e.isTrusted) close(); });
setInterval(draw, 400); draw();
})();
