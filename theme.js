// Fragments "Midnight Blue" theme. Everything is scoped to html.mb, so the original theme is untouched.
(() => {
const uri = s => 'url("data:image/svg+xml,' + encodeURIComponent(s) + '")';
const art = (body, vb) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" preserveAspectRatio="none">${body}</svg>`);
const hills = art('<path fill="#2454C7" opacity=".55" d="M0 200V120C30 110 50 40 75 45s35 70 70 75 50-90 80-85 35 80 75 85 45-55 70-55 30 50 30 50V200Z"/><path fill="#101D79" d="M0 200V150c40-30 60 5 100-10s60-30 90 0 70-25 110-5 60-5 100 5v60Z"/>', "0 0 400 200");
const wave = c => art(`<path fill="${c}" d="M0 60V38C25 38 35 22 60 26s30 16 55 10 30-32 65-32 35 30 62 34 30-14 55-8 25 22 50 20 30 8 53 14v-4 0V60Z"/>`, "0 0 400 60");
const M = "html.mb", D = "html.dark.mb";
const css = document.createElement("style");
css.textContent = `
${M}{--bg:#F0F2FA;--pk:#142FA8;--pk2:#2454C7;--pl:#E3E8F8;--tx:#101D79;--mu:#596091;--cd:#fff}
${D}{--bg:#080F50;--pk:#4868e0;--pk2:#2454C7;--pl:#1d2a82;--tx:#eef1ff;--mu:#aeb8e8;--cd:#111a66}
${M} body{background:var(--bg)!important}
${M} :is(.sp,.dots,.aur){opacity:.18;filter:hue-rotate(250deg)}
${M} #top{background:linear-gradient(120deg,#080F50,#101D79 55%,#142FA8)!important;box-shadow:0 8px 24px rgba(8,15,80,.3)}
${M} #top :is(.lg,.pl){color:#fff!important}
${M} #top .pl.on{background:#fff!important;color:#101D79!important}
${M} :is(.card,#panel,#qz .qb,#qz .qc){background:var(--cd)!important;border-color:var(--pl)!important;box-shadow:0 8px 28px rgba(16,29,121,.1)}
${M} :is(.pk,.ic:not(.ghost),.tool .pkb){background:linear-gradient(135deg,#2454C7,#142FA8)!important;color:#fff!important;box-shadow:0 6px 16px rgba(20,47,168,.28)}
${M} :is(.ghost,.ch,.sm){background:var(--pl)!important;color:var(--tx)!important}
${M} :is(.big,#panel h3,#qz .qres){color:var(--tx)}
${M} .bar{background:var(--pl)}
${M} .badge{background:#E77DAB}
${M} .card.hero{color:#fff;border:0!important;padding-bottom:84px;background:${wave("#fff")} bottom/100% 64px no-repeat,${hills} bottom 30px center/100% 62% no-repeat,radial-gradient(circle at 82% 26%,#E77DAB 0 22px,rgba(231,125,171,.25) 23px 40px,transparent 41px),linear-gradient(170deg,#080F50,#142FA8 65%,#2454C7)!important}
${D} .card.hero{background:${wave("#111a66")} bottom/100% 64px no-repeat,${hills} bottom 30px center/100% 62% no-repeat,linear-gradient(170deg,#050a38,#101D79 65%,#142FA8)!important}
${M} .hero :is(h1,p){color:#fff!important;text-shadow:0 2px 10px rgba(8,15,80,.6)}
${M} .hero .ghost{background:#fff!important;color:#101D79!important}
${M} .tile:not(.fire){background:var(--cd)!important;box-shadow:0 4px 16px rgba(16,29,121,.13)}
${D} .tile.fire{--fbg:#111a66}
${M} :is(.tile .th,.cover,.sm-ic){background:${hills} bottom/100% 70% no-repeat,linear-gradient(160deg,#142FA8,#7f9bea)!important}
${M} .srch,${M} :is(input,textarea,select){background-color:var(--cd)!important;color:var(--tx)!important;border-color:var(--pl)!important}
${M} .srch input{background:none!important}
${M} :is(input,audio){accent-color:#2454C7}
${M} #mv{background:var(--bg)}
${M} #vp{background-image:radial-gradient(circle,rgba(36,84,199,.22) 1.5px,transparent 2px)}
${M} #world path{stroke:#2454C7!important}
${M} #world path.rq{stroke:#E77DAB!important}
${M} .zone{background:rgba(36,84,199,.06)!important;border-color:rgba(36,84,199,.35)!important;box-shadow:none}
${M} .zone b{background:#101D79!important}
${M} .n:not(.rt,.done){background:var(--cd)!important;color:var(--tx)!important;border-color:#aebcec;border-left-color:#2454C7!important}
${M} .n.started:not(.rt){background:var(--pl)!important}
${M} .n:is(.rt,.done){background:linear-gradient(135deg,#142FA8,#080F50)!important;color:#fff!important;border-left-color:#E77DAB!important}
${M} .n small{color:inherit;opacity:.75}
${M} .n.hit{outline-color:#E77DAB}
${M} :is(.tool button,.stt){background:var(--cd);color:var(--tx)}
${M} #qz .qo{border-color:var(--pl)}
.mb-pick{border:0;border-radius:999px;font:inherit;font-weight:700;font-size:12px;padding:7px 8px;background:#fff;color:#5a3947;max-width:112px}
@media(max-width:560px){#top{flex-wrap:wrap}}`;
document.head.append(css);

const root = document.documentElement, meta = document.querySelector('meta[name="theme-color"]'), old = meta && meta.content;
const pick = h("select", { class: "mb-pick", "aria-label": "Theme" }, h("option", { value: "" }, "Original"), h("option", { value: "mb" }, "Midnight Blue"));
const set = v => {
  root.classList.toggle("mb", v === "mb");
  if (meta) meta.content = v === "mb" ? "#080F50" : old;
  pick.value = v;
};
pick.onchange = () => { set(pick.value); try { localStorage.setItem("fr_theme", pick.value); } catch (e) {} };
$("#top").append(pick);
let saved = "";
try { saved = localStorage.getItem("fr_theme") === "mb" ? "mb" : ""; } catch (e) {}
set(saved);
})();
