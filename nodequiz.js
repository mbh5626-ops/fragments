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

// open the normal Quizzes window, then press Start on the chosen quiz
function start(q) {
  const fab = $("#mv .qfab");
  if (!fab) return;
  fab.click();
  let tries = 0;
  const t = setInterval(() => {
    const card = $$("#qz .qc").find(c => c.querySelector("b")?.textContent === q.title && c.querySelector(".pk"));
    if (card) card.querySelector(".pk").click();
    if (card || ++tries > 60 || !$("#qz")) clearInterval(t);
  }, 150);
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
setInterval(() => { paint(); label(); }, 700);
load();
})();
