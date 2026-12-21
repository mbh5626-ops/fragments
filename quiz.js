// Fragments quizzes: multiple choice, true/false and written questions for maps and summaries.
// Anyone with an account can make a quiz; it appears only after the owner approves it.
// Also adds the Summaries page and its link in the header. Loaded by the loader at the bottom of data.js.
(() => {
if (typeof sb === "undefined" || !sb) return;

const css = document.createElement("style");
css.textContent = `
#qz{position:fixed;inset:0;z-index:70;background:rgba(90,57,71,.45);display:flex;padding:10px;overflow:auto}
#qz .qb{margin:auto;width:100%;max-width:640px;background:var(--bg);color:var(--tx);border-radius:26px;padding:18px;box-shadow:0 20px 60px rgba(0,0,0,.25)}
#qz header{display:flex;align-items:center;gap:8px;margin-bottom:10px}
#qz header b{flex:1;font-size:18px}
#qz .stack{display:flex;flex-direction:column;gap:8px}
#qz input,#qz textarea,#qz select{font:inherit;color:var(--tx);background:var(--cd);border:2px solid var(--pl);border-radius:14px;padding:10px 12px;width:100%;box-sizing:border-box}
#qz input[type=radio]{width:auto;flex:none;accent-color:var(--pk)}
#qz .qc>b,#qz .qm div{white-space:pre-line}
#qz .qc{background:var(--cd);border:1px solid var(--pl);border-radius:20px;padding:14px;margin:10px 0}
#qz .qo{display:flex;align-items:center;gap:10px;padding:10px 12px;margin-top:8px;border:2px solid var(--pl);border-radius:14px;cursor:pointer}
#qz .qo.ok{border-color:#3cb371;background:rgba(60,179,113,.16)}
#qz .qo.bad{border-color:#e0457f;background:rgba(224,69,127,.13)}
#qz .qm{margin-top:8px;padding:10px 12px;border-radius:14px;background:var(--pl)}
#qz .qres{margin:12px 0;font-weight:700;color:var(--pk)}
#qz .qr{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
#qz .qf{width:100%;height:70vh;border:0;border-radius:14px}
#qz video.qf{height:auto;max-height:70vh;background:#000}
.qfab{position:absolute;left:12px;bottom:52px;z-index:4;padding:8px 14px;font-size:13px}
.sm-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.sm-banner{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.sm-banner .sm-ic{width:48px;height:48px;border-radius:16px;display:grid;place-items:center;font-size:22px;color:#fff;background:linear-gradient(135deg,#9d7cf4,#f06e9c)}
.sm-banner div.sm-tx{flex:1;min-width:180px}
@media(max-width:480px){#top .pl{padding:8px 10px}}
`;
document.head.append(css);

const clip = (s, n) => String(s == null ? "" : s).trim().slice(0, n);
const CLOUD_VIDEO = /^https:\/\/res\.cloudinary\.com\/rpcynvph\/video\/upload\/[\w\-./%~+@:,]+$/;
const getUser = async () => { const { data: { session } } = await sb.auth.getSession(); return session ? session.user : null; };
const isAdmin = async u => { const a = await sb.from("admins").select("user_id").eq("user_id", u.id); return !!(a.data && a.data.length); };

// ---- the pop-up window ----
let OV = null;
const close = () => { if (OV) OV.remove(); OV = null; };
const show = (title, ...k) => {
  close();
  OV = h("div", { id: "qz", onclick: e => { if (e.target === OV) close(); } },
    h("div", { class: "qb" }, h("header", {}, h("b", {}, title), h("button", { class: "ic ghost", "aria-label": "Close", onclick: close }, "✕")), ...k));
  document.body.append(OV);
};
addEventListener("hashchange", close);

function loginView(then) {
  const un = h("input", { placeholder: "username (letters, numbers, _)", autocomplete: "username", maxlength: 24 });
  const pw = h("input", { type: "password", placeholder: "password (8 characters or more)", autocomplete: "current-password" });
  const msg = h("small", {});
  const go = async isNew => {
    const name = un.value.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(name) || pw.value.length < 8) return msg.textContent = "Use 3–24 letters, numbers or _, and a password of 8+ characters.";
    const cred = { email: name + "@users.mbh5626-ops.github.io", password: pw.value };
    const r = isNew ? await sb.auth.signUp({ ...cred, options: { data: { username: name } } }) : await sb.auth.signInWithPassword(cred);
    if (r.error) return msg.textContent = isNew ? r.error.message : "Wrong username or password.";
    if (!r.data.session) return msg.textContent = "Account created, but sign-in is blocked. The site owner must turn off email confirmation.";
    then();
  };
  show("Sign in to make a quiz", h("p", { class: "mu" }, "Studying needs no account, but making a quiz does. There is no password reset, so keep your password safe."),
    h("div", { class: "stack" }, un, pw, h("button", { class: "pk", onclick: () => go(false) }, "Sign in"), h("button", { class: "ghost", onclick: () => go(true) }, "Create account"), msg));
}

// ---- list of approved quizzes ----
const count = async (type, id) => {
  const r = await sb.from("quizzes").select("id", { count: "exact", head: true }).eq("target_type", type).eq("target_id", String(id)).eq("status", "approved");
  return r.error ? 0 : (r.count || 0);
};
async function listView(type, id, label) {
  show("Quizzes", h("p", { class: "mu" }, "Loading…"));
  const r = await sb.from("quizzes").select("id,title,contributor,questions").eq("target_type", type).eq("target_id", String(id)).eq("status", "approved").order("created_at");
  const list = r.error ? [] : r.data || [];
  const u = await getUser();
  const adm = u ? await isAdmin(u) : false;
  const dr = u ? await sb.from("quizzes").select("id,title,questions").eq("owner_id", u.id).eq("status", "draft").eq("target_type", type).eq("target_id", String(id)).order("created_at") : null;
  const drafts = dr && !dr.error ? dr.data || [] : [];
  show("Quizzes · " + clip(label, 40),
    r.error ? h("p", { class: "mu" }, "Could not load quizzes: " + r.error.message) : null,
    list.length ? list.map(q => h("div", { class: "qc" }, h("b", {}, q.title),
      h("div", {}, h("small", {}, "by " + q.contributor + " · " + q.questions.length + " question" + (q.questions.length == 1 ? "" : "s"))),
      h("div", { class: "qr" }, h("button", { class: "pk", onclick: () => takeView(q, () => listView(type, id, label)) }, "Start"),
        adm ? h("button", { class: "ghost", onclick: () => makeView(type, id, label, { ...q, status: "approved" }) }, "✎ Edit") : null,
        adm ? h("button", { class: "ghost", onclick: async () => { if (!confirm("Delete the quiz “" + q.title + "”? Students will lose it.")) return; const d = await sb.from("quizzes").delete().eq("id", q.id); d.error ? alert(d.error.message) : listView(type, id, label); } }, "Delete") : null)))
      : h("p", { class: "mu" }, "No quizzes yet. Be the first to make one!"),
    h("button", { class: "ghost", onclick: () => makeView(type, id, label) }, "➕ Make a quiz"),
    drafts.length ? h("h3", { style: "margin:16px 0 0" }, "Your drafts") : null,
    drafts.map(x => draftCard(x, () => makeView(type, id, label, x), () => listView(type, id, label))),
    h("p", { class: "mu" }, "Quizzes made by students appear here after the site owner approves them."));
}

const draftCard = (x, cont, refresh, where) => h("div", { class: "qc" }, h("b", {}, x.title),
  h("div", {}, h("small", {}, "Draft · " + x.questions.length + " question" + (x.questions.length == 1 ? "" : "s") + (where ? " · for: " + where : ""))),
  h("div", { class: "qr" }, h("button", { class: "pk", onclick: cont }, "Continue"),
    h("button", { class: "ghost", onclick: async () => { if (!confirm("Delete this draft?")) return; const d = await sb.from("quizzes").delete().eq("id", x.id); d.error ? alert(d.error.message) : refresh(); } }, "Delete")));

// ---- taking a quiz ----
function takeView(q, back) {
  const picks = {};
  const body = q.questions.map((x, i) => {
    const card = h("div", { class: "qc" }, h("b", {}, (i + 1) + ". " + x.q));
    if (x.type === "open") {
      const model = h("div", { class: "qm", style: "display:none" }, h("small", {}, "Model answer"), h("div", {}, x.model || "No model answer was given."));
      card.append(h("textarea", { rows: 3, placeholder: "Write your answer…", style: "margin-top:8px" }),
        h("button", { class: "ghost", style: "margin-top:8px", onclick: () => model.style.display = "" }, "Show model answer"), model);
      card.modelBox = model;
    } else {
      (x.options || []).forEach((o, j) => {
        const r = h("input", { type: "radio", name: "q" + i, onchange: () => picks[i] = j });
        card.append(h("label", { class: "qo" }, r, h("span", {}, o)));
      });
    }
    return card;
  });
  const res = h("div", { class: "qres" });
  const check = () => {
    let ok = 0, tot = 0;
    q.questions.forEach((x, i) => {
      if (x.exp && !body[i].expDone) { body[i].expDone = 1; body[i].append(h("div", { class: "qm", dir: "auto" }, h("small", {}, "Explanation"), h("div", {}, x.exp))); }
      if (x.type === "open") { body[i].modelBox.style.display = ""; return; }
      tot++;
      body[i].querySelectorAll("label.qo").forEach((l, j) => {
        l.querySelector("input").disabled = true;
        if (j === x.answer) l.classList.add("ok"); else if (picks[i] === j) l.classList.add("bad");
      });
      if (picks[i] === x.answer) ok++;
    });
    const hasOpen = q.questions.some(x => x.type === "open");
    res.textContent = (tot ? "Score: " + ok + " / " + tot + " on the choice questions. " : "") + (hasOpen ? "Compare your written answers with the model answers." : "");
  };
  show(q.title, h("small", {}, "by " + q.contributor), ...body, res,
    h("div", { class: "qr" }, h("button", { class: "pk", onclick: check }, "Check answers"), h("button", { class: "ghost", onclick: () => takeView(q, back) }, "Try again"), h("button", { class: "ghost", onclick: back }, "Back")));
}

// ---- making a quiz ----
const toState = x => {
  const exp = x.exp || "";
  if (x.type === "open") return { type: "open", q: x.q || "", model: x.model || "", exp };
  if (x.type === "tf" || (x.options && x.options.length === 2 && x.options[0] === "True" && x.options[1] === "False")) return { type: "tf", q: x.q || "", answer: x.answer === 1 ? 1 : 0, exp };
  return { type: "mc", q: x.q || "", options: [...(x.options || ["", "", "", ""])], answer: x.answer | 0, exp };
};
const newQ = t => t === "mc" ? { type: "mc", q: "", options: ["", "", "", ""], answer: 0 } : t === "tf" ? { type: "tf", q: "", answer: 0 } : { type: "open", q: "", model: "" };
async function makeView(type, id, label, draft) {
  const u = await getUser();
  if (!u) return loginView(() => makeView(type, id, label));
  const name = clip((u.user_metadata && u.user_metadata.username) || "admin", 40);
  const editing = !!draft && (draft.status === "approved" || draft.status === "pending");
  const state = draft ? { id: draft.id, title: draft.title === "Untitled draft" ? "" : draft.title, qs: (draft.questions.length ? draft.questions : [newQ("mc")]).map(toState) } : { title: "", qs: [newQ("mc")] };
  const msg = h("small", {});
  const draw = () => {
    const ti = h("input", { placeholder: "Quiz title, e.g. Chapter 2 check", maxlength: 120, oninput: e => state.title = e.target.value });
    ti.value = state.title;
    const cards = state.qs.map((x, i) => {
      const kind = { mc: "Multiple choice", tf: "True / False", open: "Written question" }[x.type];
      const qt = h("textarea", { rows: 2, maxlength: 300, placeholder: "Question", oninput: e => x.q = e.target.value });
      qt.value = x.q;
      const parts = [h("div", { class: "row" }, h("span", { class: "ch" }, (i + 1) + ". " + kind), h("button", { class: "ch sp2", onclick: () => { state.qs.splice(i, 1); draw(); } }, "Remove")), qt];
      if (x.type === "mc") {
        parts.push(h("small", {}, "Tap the circle next to the correct option."));
        x.options.forEach((o, j) => {
          const r = h("input", { type: "radio", name: "ans" + i, onchange: () => x.answer = j });
          r.checked = x.answer === j;
          const t = h("input", { placeholder: "Option " + (j + 1), maxlength: 150, oninput: e => x.options[j] = e.target.value });
          t.value = o;
          parts.push(h("div", { class: "row", style: "gap:6px;margin-top:6px" }, r, t, x.options.length > 2 ? h("button", { class: "ch", "aria-label": "Remove option", onclick: () => { x.options.splice(j, 1); if (x.answer === j) x.answer = 0; else if (x.answer > j) x.answer--; draw(); } }, "✕") : null));
        });
        if (x.options.length < 6) parts.push(h("button", { class: "ch", style: "margin-top:6px", onclick: () => { x.options.push(""); draw(); } }, "+ option"));
      } else if (x.type === "tf") {
        const s = h("select", { onchange: e => x.answer = +e.target.value }, h("option", { value: "0" }, "Correct answer: True"), h("option", { value: "1" }, "Correct answer: False"));
        s.value = String(x.answer);
        parts.push(s);
      } else {
        const m = h("textarea", { rows: 2, maxlength: 600, placeholder: "Model answer (shown to students after they try)", oninput: e => x.model = e.target.value });
        m.value = x.model;
        parts.push(m);
      }
      const ex = h("textarea", { rows: 2, maxlength: 400, placeholder: "Explanation shown after answering (optional)", oninput: e => x.exp = e.target.value, style: "margin-top:8px" });
      ex.value = x.exp || "";
      parts.push(ex);
      return h("div", { class: "qc" }, ...parts);
    });
    const btn = h("button", { class: "pk" }, editing ? "Save changes" : "Send for review");
    const dbtn = h("button", { class: "ghost" }, "💾 Save draft");
    dbtn.onclick = async () => {
      if (!state.qs.length) state.qs.push(newQ("mc"));
      const row = { title: clip(state.title, 120) || "Untitled draft", status: "draft", questions: state.qs.map(x => ({ ...(x.type === "open" ? { type: "open", q: clip(x.q, 300), model: clip(x.model, 600) } : x.type === "tf" ? { type: "tf", q: clip(x.q, 300), answer: x.answer === 1 ? 1 : 0 } : { type: "mc", q: clip(x.q, 300), options: x.options.slice(0, 6).map(o => clip(o, 150)), answer: x.answer | 0 }), ...(clip(x.exp, 400) ? { exp: clip(x.exp, 400) } : {}) })) };
      dbtn.disabled = true; msg.textContent = "Saving draft…";
      const r = state.id ? await sb.from("quizzes").update(row).eq("id", state.id).select("id")
        : await sb.from("quizzes").insert({ owner_id: u.id, target_type: type, target_id: String(id), contributor: name, ...row }).select("id");
      dbtn.disabled = false;
      if (r.error) return msg.textContent = "Could not save the draft: " + r.error.message;
      if (!state.id && r.data && r.data[0]) state.id = r.data[0].id;
      msg.textContent = "Draft saved. You can finish it any time from the Quizzes window.";
    };
    btn.onclick = async () => {
      const title = clip(state.title, 120);
      if (!title) return msg.textContent = "Give your quiz a title.";
      const out = [];
      for (const [i, x] of state.qs.entries()) {
        const q = clip(x.q, 300);
        if (!q) return msg.textContent = "Question " + (i + 1) + " is empty.";
        const ex = clip(x.exp, 400) ? { exp: clip(x.exp, 400) } : {};
        if (x.type === "open") out.push({ type: "open", q, model: clip(x.model, 600), ...ex });
        else if (x.type === "tf") out.push({ type: "mc", q, options: ["True", "False"], answer: x.answer === 1 ? 1 : 0, ...ex });
        else {
          const keep = x.options.map((o, j) => [clip(o, 150), j]).filter(p => p[0]);
          if (keep.length < 2) return msg.textContent = "Question " + (i + 1) + " needs at least 2 options.";
          const ai = keep.findIndex(p => p[1] === x.answer);
          if (ai < 0) return msg.textContent = "Question " + (i + 1) + ": mark the correct option.";
          out.push({ type: "mc", q, options: keep.map(p => p[0]), answer: ai, ...ex });
        }
      }
      if (editing) {
        btn.disabled = true; msg.textContent = "Saving…";
        const e = await sb.from("quizzes").update({ title, questions: out }).eq("id", state.id).select("id");
        btn.disabled = false;
        if (e.error || !(e.data && e.data.length)) return msg.textContent = "Could not save: " + (e.error ? e.error.message : "you are not allowed to change this quiz.");
        return show("Saved", h("p", {}, "Your changes are saved."), h("button", { class: "pk", onclick: () => listView(type, id, label) }, "Back to quizzes"));
      }
      btn.disabled = true; msg.textContent = "Sending…";
      const r = state.id
        ? await sb.from("quizzes").update({ title, questions: out, status: "pending" }).eq("id", state.id).select("id")
        : await sb.from("quizzes").insert({ owner_id: u.id, target_type: type, target_id: String(id), title, contributor: name, questions: out, status: "pending" }).select("id");
      btn.disabled = false;
      if (r.error) return msg.textContent = "Could not send: " + r.error.message;
      let live = false;
      if (await isAdmin(u) && r.data && r.data[0]) live = !(await sb.from("quizzes").update({ status: "approved" }).eq("id", r.data[0].id)).error;
      show("Thank you!", h("p", {}, live ? "Your quiz is live." : "Your quiz was sent. It will appear after the site owner approves it."),
        h("button", { class: "pk", onclick: () => listView(type, id, label) }, "Back to quizzes"));
    };
    show((editing ? "Edit quiz · " : "Make a quiz · ") + clip(label, 30), h("div", { class: "stack" }, ti), ...cards,
      h("div", { class: "qr" }, h("button", { class: "ghost", onclick: () => { state.qs.push(newQ("mc")); draw(); } }, "+ Multiple choice"),
        h("button", { class: "ghost", onclick: () => { state.qs.push(newQ("tf")); draw(); } }, "+ True/False"),
        h("button", { class: "ghost", onclick: () => { state.qs.push(newQ("open")); draw(); } }, "+ Written question")),
      h("div", { class: "qr" }, btn, editing ? null : dbtn, h("button", { class: "ghost", onclick: () => listView(type, id, label) }, "Close")), msg);
  };
  draw();
}

// ---- quiz button inside every map ----
const prevView = view;
view = d => {
  prevView(d);
  if (location.hash === "#/preview") return;
  const mv = $("#mv");
  if (!mv) return;
  const id = d.key || d.subject, btn = h("button", { class: "pk qfab", onclick: () => listView("map", id, d.subject) }, "📝 Quizzes");
  mv.append(btn);
  count("map", id).then(n => { if (n) btn.textContent = "📝 Quizzes (" + n + ")"; });
};

// ---- Summaries page ----
const viewer = (title, url, isVideo) => show(title, isVideo ? h("video", { class: "qf", src: url, controls: "", autoplay: "", playsinline: "" }) : h("iframe", { class: "qf", src: url, title }));
async function summariesPage() {
  $$("#top .pl").forEach(x => x.classList.toggle("on", x.dataset.qz == "1"));
  app.scrollTop = 0;
  const q = h("input", { placeholder: "search summaries…", "aria-label": "Search summaries" }), subj = h("select", { "aria-label": "Subject" }), list = h("div", { class: "stack" }, h("p", { class: "mu" }, "Loading…"));
  mount(h("div", { class: "bento" },
    h("section", { class: "card wide" }, h("h2", {}, "Summaries"), h("p", { class: "mu" }, "Notes and videos shared by students. Open one, then test yourself with its quizzes."),
      h("div", { class: "srch" }, q), subj, list), shareCard()));
  const [s, z] = await Promise.all([
    sb.from("submissions").select("id,subject,title,description,contributor,path,size,created_at").eq("status", "approved").order("created_at", { ascending: false }),
    sb.from("quizzes").select("target_id").eq("target_type", "summary").eq("status", "approved")]);
  if (location.hash !== "#/summaries") return;
  if (s.error) return list.replaceChildren(h("p", { class: "mu" }, "Could not load summaries: " + s.error.message));
  const rows = s.data || [], counts = {};
  getUser().then(async u => {
    if (!u) return;
    const dr = await sb.from("quizzes").select("id,title,target_type,target_id,questions").eq("owner_id", u.id).eq("status", "draft").order("created_at");
    if (dr.error || !(dr.data || []).length || location.hash !== "#/summaries") return;
    const where = x => x.target_type === "map" ? ((DATA.find(d => (d.key || d.subject) === x.target_id) || {}).subject || "a map") : ((rows.find(r => r.id === x.target_id) || {}).title || "a summary");
    const box = h("section", { class: "card wide" }, h("h2", {}, "Your quiz drafts"), h("p", { class: "mu" }, "Unfinished quizzes. Continue them any time."));
    dr.data.forEach(x => box.append(draftCard(x, () => makeView(x.target_type, x.target_id, where(x), x), () => { close(); summariesPage(); }, where(x))));
    $("#app .bento").append(box);
  });
  (z.data || []).forEach(x => counts[x.target_id] = (counts[x.target_id] || 0) + 1);
  const subjects = [...new Set(rows.map(x => x.subject))].sort();
  subj.replaceChildren(h("option", { value: "" }, "All subjects"), ...subjects.map(x => h("option", { value: x }, x)));
  const draw = () => {
    const t = q.value.trim().toLowerCase();
    const f = rows.filter(x => (!subj.value || x.subject === subj.value) && (!t || (x.title + " " + (x.description || "") + " " + x.contributor).toLowerCase().includes(t)));
    list.replaceChildren(...(f.length ? f.map(x => {
      const vid = typeof x.path === "string" && x.path.startsWith("pending/https://");
      const open = h("button", { class: "pk", onclick: async () => {
        if (vid) { const u = x.path.slice(8); return CLOUD_VIDEO.test(u) ? viewer(x.title, u, true) : alert("This video link is not valid."); }
        const r = await sb.storage.from("submissions").createSignedUrl(x.path, 3600);
        r.data ? viewer(x.title, r.data.signedUrl, false) : alert(r.error ? r.error.message : "Could not open this file.");
      } }, vid ? "▶ Watch video" : "Read PDF");
      const n = counts[x.id] || 0;
      return h("div", { class: "card", style: "margin:0" }, h("span", { class: "ch" }, x.subject), h("b", { style: "display:block;font-size:17px" }, x.title),
        h("small", {}, "by " + x.contributor + (x.description ? " · " + x.description : "")),
        h("div", { class: "sm-row" }, open, h("button", { class: "ghost", onclick: () => listView("summary", x.id, x.title) }, "📝 Quizzes" + (n ? " (" + n + ")" : ""))));
    }) : [h("p", { class: "mu" }, rows.length ? "Nothing matches your search." : "No summaries yet. Share the first one below!")]));
  };
  q.oninput = draw; subj.onchange = draw; draw();
}
const prevRoute = route;
removeEventListener("hashchange", prevRoute);
route = () => location.hash === "#/summaries" ? summariesPage() : prevRoute();
addEventListener("hashchange", route);

// ---- header link + home page entry points ----
$("#top nav").append(h("a", { class: "pl sm-pill", href: "#/summaries", "data-qz": "1" }, "Summaries"));
const prevHome = home;
home = () => {
  prevHome();
  const hero = $("#app .hero");
  if (!hero) return;
  const btns = hero.querySelectorAll("button.pk");
  if (btns[0]) btns[0].after(h("a", { class: "ghost", href: "#/summaries", style: "margin-left:8px" }, "Summaries"));
  hero.after(h("section", { class: "card wide sm-banner" }, h("div", { class: "sm-ic" }, "📚"),
    h("div", { class: "sm-tx" }, h("h2", { style: "margin:0" }, "Summaries & quizzes"), h("small", {}, "Notes and video summaries from students, with quizzes to test yourself.")),
    h("a", { class: "pk", href: "#/summaries" }, "Open")));
  [...document.querySelectorAll("#app h2")].filter(x => x.textContent === "Community summaries").forEach(x => x.append(h("a", { class: "ch", href: "#/summaries", style: "margin-left:8px" }, "See all ›")));
};

// ---- admin: approve or reject quizzes ----
const prevAdmin = admin;
admin = async () => {
  await prevAdmin();
  if (location.hash !== "#/admin") return;
  const bento = $("#app .bento");
  if (!bento || bento.querySelector("#qz-admin")) return;
  const out = h("div");
  const load = async () => {
    const u = await getUser();
    if (!u || !(await isAdmin(u))) return out.replaceChildren(h("p", { class: "mu" }, "Sign in as admin above, then press Refresh."));
    const r = await sb.from("quizzes").select("*").eq("status", "pending").order("created_at");
    if (r.error) return out.replaceChildren(h("p", { class: "mu" }, "Could not load quizzes: " + r.error.message));
    const L = r.data || [], names = {};
    if (L.length) {
      const ids = [...new Set(L.map(x => x.target_id))];
      const [a, b] = await Promise.all([sb.from("community_maps").select("id,title").in("id", ids.filter(x => /^[0-9a-f-]{36}$/.test(x))), sb.from("submissions").select("id,title").in("id", ids.filter(x => /^[0-9a-f-]{36}$/.test(x)))]);
      [...(a.data || []), ...(b.data || [])].forEach(x => names[x.id] = x.title);
    }
    out.replaceChildren(h("b", {}, L.length + " waiting"), ...L.map(x => {
      const detail = h("div", { style: "display:none" }, ...x.questions.map((q, i) => h("div", { class: "qc", style: "padding:10px;margin:8px 0" },
        h("b", {}, (i + 1) + ". " + q.q),
        q.type === "open" ? h("div", {}, h("small", {}, "Model answer: " + (q.model || "none"))) : h("ul", { style: "margin:6px 0 0;padding-left:20px" }, ...q.options.map((o, j) => h("li", {}, (j === q.answer ? "✓ " : "") + o))))));
      return h("div", { class: "card", style: "margin:12px 0" }, h("span", { class: "ch" }, x.target_type === "map" ? "map" : "summary"), h("h2", {}, x.title),
        h("small", {}, x.contributor + " · " + x.questions.length + " questions · for: " + (names[x.target_id] || x.target_id)), detail,
        h("div", { class: "row", style: "margin-top:10px;gap:8px;flex-wrap:wrap" },
          h("button", { class: "ghost", onclick: () => detail.style.display = detail.style.display ? "" : "none" }, "Preview"),
          h("button", { class: "ghost", onclick: () => makeView(x.target_type, x.target_id, names[x.target_id] || x.title, { ...x, status: "pending" }) }, "✎ Edit"),
          h("button", { class: "pk", onclick: async () => { const u = await sb.from("quizzes").update({ status: "approved" }).eq("id", x.id); u.error ? alert(u.error.message) : load(); } }, "Approve"),
          h("button", { class: "ghost", onclick: async () => { if (!confirm("Reject and delete this quiz?")) return; const d = await sb.from("quizzes").delete().eq("id", x.id); d.error ? alert(d.error.message) : load(); } }, "Reject")));
    }), L.length ? null : h("p", { class: "mu" }, "No quizzes waiting. ✦"));
  };
  bento.append(h("section", { class: "card wide", id: "qz-admin" }, h("div", { class: "row" }, h("h2", { style: "margin:0" }, "Quizzes waiting for review"), h("button", { class: "ghost sp2", onclick: load }, "Refresh")), out));
  load();
};

route();
})();
