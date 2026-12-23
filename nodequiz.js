// Quizzes attached to mind-map titles, and one list of every quiz in a map.
// Saved as target_type "map" with target_id "<map>::<title id>". Needs window.FQ from quiz.js.
(() => {
if (typeof sb === "undefined" || !sb) return;
let all = [], box = null;
const map = () => { const m = location.hash.match(/^#\/s\/(\d+)/); return m ? DATA[+m[1]] : null; };
const key = d => String(d.key || d.subject);
const tid = (d, n) => (key(d) + "::" + n.id).slice(0, 200);
const at = id => all.filter(q => q.target_id === id);
const inMap = d => all.filter(q => q.target_id === key(d) || q.target_id.startsWith(key(d) + "::"));
const close = () => { if (box) box.remove(); box = null; };
const ready = () => window.FQ || (alert("Add the FQ line to quiz.js first."), null);

function hub(d) {
  close();
  const F = ready(); if (!F) return;
  const card = q => h("div", { class: "qc" }, h("b", {}, q.title),
    h("div", {}, h("small", {}, "by " + q.contributor + " · " + q.questions.length + " question" + (q.questions.length == 1 ? "" : "s"))),
    h("div", { class: "qr" }, h("button", { class: "pk", onclick: () => { close(); F.takeView(q, () => hub(d)); } }, "Start")));
  const group = (name, id, list) => list.length ? h("div", {}, h("h3", { dir: "auto", style: "margin:16px 0 0" }, name), list.map(card),
    id && h("button", { class: "ch", onclick: () => { close(); F.listView("map", id, name); } }, "Manage / add here")) : null;
  const sel = h("select", { "aria-label": "Attach the new quiz to" }, h("option", { value: "" }, "Whole map"), d.nodes.map((n, i) => h("option", { value: i }, n.t)));
  const known = [key(d), ...d.nodes.map(n => tid(d, n))];
  box = h("div", { id: "qz", onclick: e => { if (e.target === box) close(); } }, h("div", { class: "qb" },
    h("header", {}, h("b", {}, "Quizzes · " + d.subject), h("button", { class: "ic ghost", "aria-label": "Close", onclick: close }, "✕")),
    inMap(d).length ? null : h("p", { class: "mu" }, "No quizzes in this map yet."),
    group("Whole map", key(d), at(key(d))),
    d.nodes.map(n => group(n.t, tid(d, n), at(tid(d, n)))),
    group("Removed titles", null, inMap(d).filter(q => !known.includes(q.target_id))),
    h("p", { class: "mu", style: "margin-top:16px" }, "Make a quiz, or see your drafts, for:"),
    h("div", { class: "stack" }, sel, h("button", { class: "pk", onclick: () => {
      const n = d.nodes[sel.value]; close();
      F.listView("map", sel.value === "" ? key(d) : tid(d, n), sel.value === "" ? d.subject : n.t);
    } }, "Continue"))));
  document.body.append(box);
}

function paint() {
  // readable names in the admin review list
  $$("#qz-admin small").forEach(s => {
    const m = s.textContent.match(/for: (.+)::(.+)$/);
    if (!m) return;
    const d = DATA.find(x => key(x) === m[1]), n = d?.nodes.find(x => String(x.id) === m[2]);
    s.textContent = s.textContent.slice(0, m.index) + "for: " + (d ? d.subject : "a map") + " · " + (n ? n.t : "a removed title");
  });
  const d = map(); if (!d) return;
  $$("#world button.n").forEach(b => {
    const lab = b.getAttribute("aria-label") || "", sm = b.querySelector("small");
    const n = d.nodes.filter(x => lab.startsWith(x.t + " ")).sort((a, c) => c.t.length - a.t.length)[0];
    if (!sm || !n) return;
    const has = at(tid(d, n)).length > 0, tag = sm.querySelector(".qm-tag");
    if (has && !tag) sm.prepend(h("span", { class: "mc p qm-tag" }, "📝"));
    else if (!has && tag) tag.remove();
  });
  const fab = $("#mv .qfab"), total = inMap(d).length;
  const text = "📝 Quizzes" + (total ? " (" + total + ")" : "");
  if (fab && fab.textContent !== text) fab.textContent = text;
  const p = $("#panel"), t = p?.querySelector("h3"), n = t && d.nodes.find(x => x.t === t.textContent);
  if (!n) return;
  const id = tid(d, n), label = "📝 Quizzes for this title" + (at(id).length ? " (" + at(id).length + ")" : "");
  let b = p.querySelector(".nq");
  if (b && b.dataset.id !== id) { b.remove(); b = null; }
  if (!b) {
    b = h("button", { class: "ghost nq", style: "display:block;width:100%;margin:8px 0", onclick: () => ready()?.listView("map", id, n.t) });
    b.dataset.id = id;
    t.after(b);
  }
  if (b.textContent !== label) b.textContent = label;
}

async function load() {
  const r = await sb.from("quizzes").select("id,title,contributor,questions,target_id").eq("target_type", "map").eq("status", "approved").order("created_at");
  if (!r.error) { all = r.data || []; paint(); }
}
// the map's Quizzes button now opens the collected list
addEventListener("click", e => {
  const d = e.target.closest?.(".qfab") && map();
  if (!d) return;
  e.stopImmediatePropagation();
  load().then(() => hub(d));
}, true);
addEventListener("hashchange", () => { close(); load(); });
new MutationObserver(paint).observe(app, { childList: true, subtree: true });
setInterval(paint, 900);
load();
})();
