// Shows each map quiz on the title it belongs to. The map's Quizzes button still lists them all.
// The title is stored in quizzes.node_title. No title = the whole map (the main bubble).
(() => {
if (typeof sb === "undefined" || !sb) return;
let all = [], admin = false;
const map = () => { const m = location.hash.match(/^#\/s\/(\d+)/); return m ? DATA[+m[1]] : null; };
const mine = d => all.filter(q => q.target_id === String(d.key || d.subject));
const known = (d, q) => q.node_title && d.nodes.some(n => n.t === q.node_title);
const forNode = (d, n, isRoot) => mine(d).filter(q => q.node_title === n.t || (isRoot && !known(d, q)));
const rootOf = d => $("#world .n.rt")?.getAttribute("aria-label")?.startsWith((d.nodes[0]?.t || "") + " ") ? d.nodes[0] : null;

// Load the quiz window straight from quiz.js (only its first part, so nothing gets added twice).
let loading = null;
const windowReady = () => window.FQ ? Promise.resolve(window.FQ) : loading || (loading = fetch("quiz.js").then(r => r.text()).then(src => {
  const cut = src.indexOf("// ---- quiz button inside every map ----");
  if (cut < 0) throw new Error("quiz.js has changed");
  document.head.append(h("script", {}, src.slice(0, cut) + "window.FQ={listView};})();"));
  if (!window.FQ) throw new Error("could not start");
  return window.FQ;
}).catch(e => { loading = null; alert("Could not open quizzes: " + e.message); throw e; }));
const openList = d => windowReady().then(F => F.listView("map", d.key || d.subject, d.subject));

// the Quizzes button sits on the page itself, bottom right, so nothing in the map can hide or remove it
const css = document.createElement("style");
css.textContent = `#mv .qfab{display:none}
#fq-btn{position:fixed;right:12px;bottom:52px;z-index:60;padding:10px 18px;font-size:14px}
#fq-btn[hidden]{display:none}
@media(max-width:820px){#fq-btn{bottom:calc(140px + env(safe-area-inset-bottom,0px))}}`;
document.head.append(css);
const fab = h("button", { id: "fq-btn", class: "pk", hidden: "", onclick: () => { const d = map(); if (d) openList(d); } }, "📝 Quizzes");
document.body.append(fab);
function button() {
  const d = map(), hide = !d || !$("#mv") || !!$("#panel.o");
  if (fab.hidden !== hide) fab.hidden = hide;
  if (hide) return;
  const n = mine(d).length, text = "📝 Quizzes" + (n ? " (" + n + ")" : "");
  if (fab.textContent !== text) fab.textContent = text;
}

// open the Quizzes window, then press Start on the chosen quiz
function start(q) {
  const d = map(); if (!d) return;
  openList(d).then(() => {
    const card = $$("#qz .qc").find(c => c.querySelector("b")?.textContent === q.title && c.querySelector(".pk"));
    card?.querySelector(".pk").click();
  });
}

function paint() {
  const d = map(); if (!d) return;
  const root = rootOf(d);
  $$("#world button.n").forEach(b => {
    const lab = b.getAttribute("aria-label") || "", sm = b.querySelector("small") || b;
    const n = d.nodes.filter(x => lab.startsWith(x.t + " ")).sort((a, c) => c.t.length - a.t.length)[0];
    if (!n) return;
    const has = forNode(d, n, b.classList.contains("rt")).length > 0, tag = sm.querySelector(".qm-tag");
    if (has && !tag) sm.prepend(h("span", { class: "mc p qm-tag" }, "📝"));
    else if (!has && tag) tag.remove();
  });
  const p = $("#panel"), t = p?.querySelector("h3"), n = t && d.nodes.find(x => x.t === t.textContent);
  if (!n) return;
  const list = forNode(d, n, n === root), sig = n.t + "|" + list.map(q => q.id).join();
  let box = p.querySelector(".nq");
  if (box && box.dataset.sig === sig) return;
  box?.remove();
  box = h("div", { class: "nq" }, list.map(q => h("button", { class: "ghost", dir: "auto", style: "display:block;width:100%;margin:8px 0", onclick: () => start(q) }, "📝 " + q.title)));
  box.dataset.sig = sig;
  t.after(box);
}

// inside the Quizzes window: say where each quiz belongs, and let the admin change it
function label() {
  const d = map(), head = $("#qz header b");
  if (!d || !head || !head.textContent.startsWith("Quizzes · ")) return;
  $$("#qz .qc").forEach(card => {
    const q = mine(d).find(x => x.title === card.querySelector("b")?.textContent);
    if (!q || card.querySelector(".nq-at") || !card.querySelector(".pk")) return;
    const now = known(d, q) ? q.node_title : "";
    let el;
    if (admin) {
      el = h("select", { class: "nq-at", "aria-label": "Title this quiz belongs to", style: "margin-top:8px" },
        h("option", { value: "" }, "📌 Whole map"), d.nodes.slice(1).map(n => h("option", { value: n.t }, "📌 " + n.t)));
      el.value = now;
      el.onchange = async () => {
        const r = await sb.from("quizzes").update({ node_title: el.value || null }).eq("id", q.id).select("id");
        if (r.error || !r.data.length) return alert("Could not save: " + (r.error ? r.error.message : "not allowed"));
        q.node_title = el.value || null;
        paint();
      };
    } else el = h("small", { class: "nq-at", dir: "auto", style: "display:block" }, "📌 " + (now || "Whole map"));
    card.querySelector(".qr").before(el);
  });
}

async function load() {
  const r = await sb.from("quizzes").select("id,title,target_id,node_title").eq("target_type", "map").eq("status", "approved").order("created_at");
  if (r.error) return console.warn("Title quizzes:", r.error.message);
  all = r.data || [];
  const { data: { session } } = await sb.auth.getSession();
  admin = false;
  if (session) {
    const a = await sb.from("admins").select("user_id").eq("user_id", session.user.id);
    admin = !!(a.data && a.data.length);
  }
  paint(); label();
}
addEventListener("hashchange", load);
new MutationObserver(paint).observe(app, { childList: true, subtree: true });
setInterval(() => { button(); paint(); label(); }, 500);
load();
})();
