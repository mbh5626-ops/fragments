// Fragments: header switches + "Midnight Blue" snow theme (scoped to html.mb).
(() => {
const uri = s => 'url("data:image/svg+xml,' + encodeURIComponent(s) + '")';
const svg = (vb, b, fit = "xMidYMax slice") => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" preserveAspectRatio="${fit}">${b}</svg>`);
const peak = (x, y, w, c) => { const k = (200 - y) / w, a = w * .3, b = y + a * k;
  return `<path fill="${c}" d="M${x - w} 200L${x} ${y}L${x + w} 200Z"/><path fill="#fff" d="M${x} ${y}L${x + a} ${b}l${-a * .35} -5-${a * .3} 9-${a * .4} -8-${a * .35} 7-${a * .25} -6-${a * .35} 3Z"/>`; };
const pine = (x, y, s) => `<path fill="#0b1668" d="M${x} ${y - 3 * s}l${s} ${1.4 * s}h-${s * .5}l${s * .9} ${1.4 * s}h-${2.8 * s}l${s * .9}-${1.4 * s}h-${s * .5}Z"/>`;
const across = f => [0, 400, 800, 1200].map(f).join("");
const scene = svg("0 0 1600 200", across(o => peak(o + 70, 62, 110, "#7f9df0") + peak(o + 330, 48, 130, "#6c8be6")) + across(o => peak(o + 200, 92, 120, "#2454C7")) + across(o => peak(o, 122, 100, "#142FA8")) +
  '<path fill="#dfe8ff" d="M0 176' + "q60-18 130-4t140 2t130 2".repeat(4) + 'V200H0Z"/>' + across(o => [18, 36, 52, 318, 344, 366, 384].map((x, i) => pine(o + x, 176 + i % 3 * 3, 7 + i % 2 * 3)).join("")) +
  '<path fill="#fff" d="M0 188' + "q100-14 200 0t200 0".repeat(4) + 'V200H0Z"/>');
// snow drift along the bottom edge of the header
const drift = svg("0 0 200 14", '<path fill="#fff" d="M0 14V9q12-7 25-2t28 0q16-8 34-1t30 1q18-9 36-2t28 0q10-3 19 1v8Z"/>', "none");
// switch scenes: sun over hills / moon over hills
const sw = (sky1, sky2, orb, h1, h2, moon) => svg("0 0 56 28", `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${sky1}"/><stop offset="1" stop-color="${sky2}"/></linearGradient></defs><rect width="56" height="28" fill="url(#g)"/>` +
  (moon ? `<circle cx="13" cy="9" r="4.5" fill="${orb}"/><circle cx="15.5" cy="7.5" r="4" fill="${sky1}"/><path d="M28 4l-6 4M36 3l-4 3" stroke="#fff" stroke-width=".7"/>` : `<circle cx="42" cy="9" r="5" fill="${orb}"/>`) +
  `<path fill="${h1}" d="M0 24L13 14l9 7 14-11 20 15v3H0Z"/><path fill="${h2}" d="M0 25q14-6 28-1t28-2v6H0Z"/>`, "none");
const M = "html.mb", D = "html.dark.mb", hues = ["#7f9df0", "#5f7fe0", "#9db8ff", "#2e54c9", "#8aa8f5", "#4669d6", "#a9c1ff"];
const gift = ["#f9b8cf", "#f6a5c0", "#fbd0e0", "#f28cb1", "#ffd9c9", "#e8c4f0", "#fff0f5"].map((c, i) => `${M} polygon[fill="${c}"]{fill:${hues[i]}}`).join("");
const css = document.createElement("style");
css.textContent = `
.thm,.pal{flex:none;border:0;padding:0;width:52px!important;height:28px!important;border-radius:99px!important;position:relative;cursor:pointer;overflow:hidden}
.thm{background:${sw("#ffd36b", "#ff8fb1", "#fff8d6", "#f06e9c", "#c8457a")} center/cover!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.5)}
html.dark .thm{background-image:${sw("#3b1542", "#a4487a", "#fff", "#7a2f66", "#45174a", 1)}!important}
${M} .thm{background-image:${sw("#8fb4ff", "#eaf1ff", "#fff", "#5f7fe0", "#fff")}!important}
${D} .thm{background-image:${sw("#050a38", "#2454C7", "#fff", "#142FA8", "#c5d6ff", 1)}!important}
.thm svg{display:none}
.thm::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#e4e4ee);box-shadow:0 1px 4px rgba(0,0,0,.35);transition:left .3s}
html.dark .thm::after{left:27px}
.pal{background:linear-gradient(#2a0f1c,#4a1e33);box-shadow:inset 0 2px 5px rgba(0,0,0,.6),0 3px 8px rgba(0,0,0,.2)}
.pal i{position:absolute;top:3px;left:3px;width:30px;height:22px;border-radius:99px;display:grid;place-items:center;font:700 13px/1 system-ui;font-style:normal;color:#fff;border:2px solid transparent;background:linear-gradient(#5a2a42,#3a1628) padding-box,conic-gradient(from 40deg,#fff,#f06e9c,#6b3a52,#fff,#ffd36b,#8a6a7a,#fff) border-box;transition:left .3s}
${M} .pal{background:linear-gradient(#02041c,#0b1352)}
${M} .pal i{left:19px;transform:scaleX(-1);background:linear-gradient(#1d2a82,#0d1760) padding-box,conic-gradient(from 40deg,#fff,#6f9bff,#27337a,#fff,#E77DAB,#8f9ac8,#fff) border-box}
@media(max-width:820px){#top .pal{position:fixed;top:calc(10px + env(safe-area-inset-top,0px));right:72px;z-index:40}body.mv #top .pal{display:none}}
${M}{--bg:#F4F7FF;--pk:#142FA8;--pk2:#2454C7;--pl:#E3EAFB;--tx:#101D79;--mu:#596091;--cd:#fff}
${D}{--bg:#080F50;--pk:#4868e0;--pl:#1d2a82;--tx:#eef1ff;--mu:#aeb8e8;--cd:#111a66}
${gift}
${M} [fill="#f06e9c"]{fill:#fff}
${M} [stroke="#f06e9c"]{stroke:#fff}
${M} :is(.art,#intro) svg{filter:drop-shadow(0 4px 8px rgba(5,10,56,.55))}
${M} body{background:var(--bg)!important}
${M} :is(.sp,.dots){display:none}
${M} #intro{background:linear-gradient(#080F50,#142FA8)}
${M} #intro :is(b,i){color:#fff}
${M} #top{background:linear-gradient(120deg,#080F50,#101D79 55%,#142FA8)!important}
@media(min-width:821px){${M} #top{background:${drift} bottom/220px 12px repeat-x,linear-gradient(120deg,#080F50,#101D79 55%,#142FA8)!important;padding-bottom:16px}}
${M} #top :is(.lg,.pl){color:#fff!important}
${M} #top .pl.on{background:#fff!important;color:#101D79!important}
${M} :is(.card:not(.hero),#panel,#qz .qb,#qz .qc){background:var(--cd)!important;border-color:var(--pl)!important;box-shadow:0 10px 30px rgba(16,29,121,.12)}
${M} :is(.pk,.ic:not(.ghost),.tool .pkb){background:linear-gradient(135deg,#2454C7,#142FA8)!important;color:#fff!important;box-shadow:0 6px 16px rgba(20,47,168,.28)}
${M} :is(.ghost,.ch,.sm){background:var(--pl)!important;color:var(--tx)!important}
${M} :is(.big,#panel h3){color:var(--tx)}
${M} .bar{background:var(--pl)}
${M} .badge{background:#E77DAB;color:#fff}
${M} .card.hero{position:relative;border:0!important;padding-bottom:150px;background:${scene} bottom/100% 170px no-repeat,linear-gradient(180deg,#050a38,#101D79 45%,#4868e0)!important}
${M} .hero::before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle,#fff 1.6px,transparent 2.4px) 0 0/90px 100px,radial-gradient(circle,#fff 1px,transparent 1.8px) 40px 30px/60px 75px,radial-gradient(circle,rgba(255,255,255,.7) 2px,transparent 3px) 20px 60px/130px 150px;animation:snow 14s linear infinite}
@keyframes snow{to{background-position:90px 600px,-20px 480px,150px 660px}}
${M} .hero>*{position:relative}
${M} .hero :is(h1,p){color:#fff!important;text-shadow:0 2px 12px rgba(5,10,56,.7)}
${M} .hero .ghost{background:#fff!important;color:#101D79!important}
${M} .tile:not(.fire){background:var(--cd)!important;box-shadow:0 4px 16px rgba(16,29,121,.14)}
${M} :is(.tile .th,.cover,.sm-ic){background:${scene} bottom/cover,linear-gradient(#101D79,#5f7fe0)!important;text-shadow:0 1px 6px #050a38}
${M} :is(input,textarea,select,.srch){background-color:var(--cd)!important;color:var(--tx)!important;border-color:var(--pl)!important}
${M} .srch input{background:none!important}
${M} #vp{background-image:radial-gradient(circle,rgba(36,84,199,.22) 1.5px,transparent 2px)}
${M} #world path{stroke:#2454C7!important}
${M} #world path.rq{stroke:#E77DAB!important}
${M} .zone{background:rgba(36,84,199,.06)!important;border-color:rgba(36,84,199,.35)!important;box-shadow:none}
${M} .zone b{background:#101D79!important}
${M} .n:not(.rt,.done){background:var(--cd)!important;color:var(--tx)!important;border-color:#aebcec;border-left-color:#2454C7!important}
${M} .n:is(.rt,.done):not(.fire){background:linear-gradient(135deg,#142FA8,#080F50)!important;color:#fff!important;border-left-color:#E77DAB!important}
${M} .n small{color:inherit;opacity:.75}
${M} :is(.tool button,.stt){background:var(--cd);color:var(--tx)}
${M} .n.started:not(.rt){background:var(--pl)!important;border-color:#2454C7!important}
${D}{--pk2:#6f8ff5}
${D} :is(.tile:not(.fire),.tool button:not(.pkb),.tool input,.tool select,.stt,#mm,.rw,.rw .ti,.stack input,.stack select,#panel textarea,.more>*,main select){background:var(--cd)!important;color:var(--tx)!important}
${D} :is(#panel .fa,#panel .act.ghost,#pdf .avb,.mu a){color:#d5deff!important}
${M} :is(.tile:not(.fire),.srch,.tool button,.tool input,.tool select,.stt,#mm,#panel,.rw,.n,.f.fx,main select,.mc,.lgc){box-shadow:0 4px 14px rgba(16,29,121,.18)!important}
${M} .n.next{box-shadow:0 0 0 4px rgba(36,84,199,.35)!important}
${M} .n.hasm{border-color:#aebcec}
${M} .n.hit{outline-color:#E77DAB}
${M} .n:not(.rt,.done) .tg{background:var(--pl)}
${M} :is(.mc.v,.k-video .fi,.k-file .fi,#top .lgc){background:linear-gradient(135deg,#6f9bff,#2454C7)!important}
${M} :is(.mc.p,.k-pdf .fi){background:#142FA8!important}
${M} :is(.mc.s,.k-ppt .fi){background:#E77DAB!important}
${M} :is(.n.done,.n.rt) .mc{background:#fff!important;color:#142FA8}
${M} .rw{border-left-color:#2454C7!important}
${M} .sm.dn{background:#fde4ea!important;color:#a8143c!important}
${M} #mm{filter:hue-rotate(250deg)}
${M} :is(#qz,#ofl){background:rgba(8,15,80,.55)}
${M} .offb{background:#101D79}
${M} #pdf .avb{background:linear-gradient(90deg,rgba(36,84,199,.35) var(--p,0%),var(--pl) var(--p,0%))}
${M} #top .pl:hover:not(.on){background:rgba(255,255,255,.14)!important}
html:not(.mb) :is(.mc.v,#panel .k-video .fi,.sm-ic,.cover){background:linear-gradient(135deg,#f58bb2,#d94f80)}
@media(prefers-reduced-motion:reduce){${M} .hero::before{animation:none}}`;
document.head.append(css);

const root = document.documentElement;
const knob = h("i", {}, "→"), pal = h("button", { class: "pal" }, knob);
let mb = false;
const set = v => {
  mb = v;
  root.classList.toggle("mb", v);
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.content = v ? "#080F50" : "#fde9ef");
  pal.setAttribute("aria-label", v ? "Switch to the original theme" : "Switch to Midnight Blue");
};
pal.onclick = () => { set(!mb); try { localStorage.setItem("fr_palette", mb ? "mb" : ""); } catch (e) {} };
$("#top").append(pal);
// its own key: "fr_theme" already stores light/dark
let saved = false;
try { saved = localStorage.getItem("fr_palette") === "mb"; } catch (e) {}
set(saved);
})();
