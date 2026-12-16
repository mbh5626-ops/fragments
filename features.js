// Fragments add-on: dark mode, username accounts, drafts, editing, PDF viewer.
// Loaded after the main script in index.html; it extends the existing functions.
(() => {
const css = document.createElement("style");
css.textContent = `
.thm{border:0;border-radius:50%;width:38px;height:38px;flex:none;background:var(--pl);color:var(--pk);cursor:pointer;display:grid;place-items:center}
html.dark{--bg:#22141c;--pl:#4a2a39;--tx:#f8e4ec;--mu:#c89fb1;--cd:rgba(54,32,44,.85);color-scheme:dark}
html.dark body{background:var(--bg)}
html.dark :is(#top,.tile,.srch,.n:not(.rt):not(.done):not(.started),.tool button:not(.pkb),.tool input,.tool select,.stt,#mm,#panel,.rw,.stack input,.stack select,#panel textarea,.more>*,.rw .ti){background:#36202c}
html.dark .n.started{background:#5a2f43}
html.dark .card{border-color:#5a3949}
html.dark :is(.aur,.zone){opacity:.25}
#pdf{position:fixed;inset:0;z-index:100;background:var(--bg);display:flex;flex-direction:column}
#pdf header{display:flex;gap:8px;align-items:center;padding:10px}
#pdf header b{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#pdf .pg{flex:1;overflow:auto;padding:0 10px}
#pdf canvas{display:block;width:100%;max-width:900px;height:auto;margin:0 auto 10px;background:#fff}
:root{--bg:#faf4f5;--pk:#b83d69;--mu:#76586a;--pl:#f7e1e8}
body{background:var(--bg);line-height:1.5}
#bg,.aur{display:none}
#vp{background-image:radial-gradient(circle,rgba(184,61,105,.13) 1px,transparent 1.5px)}
.n.next{animation:none;box-shadow:0 0 0 4px rgba(184,61,105,.3)}
.zone.cl{box-shadow:none}
.tile:hover{transform:none}
.pk:hover,.ic:not(.ghost):hover{background:var(--pk);filter:brightness(.93)}
:focus-visible{outline:3px solid var(--pk);outline-offset:2px}
html.dark{--pk:#eea0bb}
html.dark :is(.pk,.ic:not(.ghost),.badge,.tool .pkb,.n.rt,.n.done){color:#2a1620}
html.dark :is(.n.done,.n.rt) small{color:#2a1620}
@keyframes asm{from{opacity:0;transform:scale(.85)}}
.pc{animation-delay:calc(var(--dl)*.4)}
.wpt,.rv,.rh,.bw,#intro b,#intro i{animation-delay:.8s}
#top{flex-wrap:wrap}
@media(max-width:520px){#top .lg{font-size:0}#top nav{gap:2px}.pl{padding:7px 8px;font-size:13px}}`;
document.head.append(css);

// ---- moon / sun ----
const ico = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${d}</svg>`;
const MOON = ico('<path d="M20 14.5A8.5 8.5 0 019.500 4a8.500 8.500 0 1010.500 10.500z"/>');
const SUN = ico('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.500M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19"/>');
const tb = h("button", { class: "thm" });
const theme = d => {
  document.documentElement.classList.toggle("dark", d);
  tb.innerHTML = d ? SUN : MOON;
  tb.setAttribute("aria-label", d ? "Switch to light mode" : "Switch to dark mode");
};
let dark = matchMedia("(prefers-color-scheme:dark)").matches;
try { const s = localStorage.getItem("fr_theme"); if (s) dark = s === "1"; } catch (e) {}
tb.onclick = () => { dark = !dark; theme(dark); try { localStorage.setItem("fr_theme", dark ? "1" : "0"); } catch (e) {} };
theme(dark);
$("#top").append(tb);
setTimeout(() => { const i = $("#intro"); if (i) i.click(); }, 2200);
$("#top nav").append(h("a", { class: "pl", href: "#/mine" }, "My maps"));

// ---- PDF viewer ----
const script = src => new Promise((ok, no) => document.head.append(h("script", { src, onload: ok, onerror: no })));
async function showPdf(url, name) {
  const pages = h("div", { class: "pg" }, "Opening…");
  const dl = h("button", { class: "pk" }, "Download");
  const box = h("div", { id: "pdf" }, h("header", {}, h("b", {}, name), dl,
    h("button", { class: "ghost", onclick: () => box.remove() }, "Close")), pages);
  document.body.append(box);
  addEventListener("hashchange", () => box.remove(), { once: true });
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("file not found");
    const blob = await res.blob();
    dl.onclick = () => { const u = URL.createObjectURL(blob); h("a", { href: u, download: name }).click(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
    const base = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
    if (!window.pdfjsLib) await script(base + "pdf.min.js");
    pdfjsLib.GlobalWorkerOptions.workerSrc = base + "pdf.worker.min.js";
    // isEvalSupported:false blocks script execution from a malicious uploaded PDF
    const doc = await pdfjsLib.getDocument({ data: await blob.arrayBuffer(), isEvalSupported: false }).promise;
    pages.textContent = "";
    const seen = new IntersectionObserver(list => list.forEach(async en => {
      if (!en.isIntersecting) return;
      seen.unobserve(en.target);
      const c = en.target, p = await doc.getPage(+c.dataset.page);
      await p.render({ canvasContext: c.getContext("2d"), viewport: p.getViewport({ scale: 1.5 }) }).promise;
    }), { root: pages, rootMargin: "500px" });
    for (let i = 1; i <= doc.numPages && box.isConnected; i++) {
      const vp = (await doc.getPage(i)).getViewport({ scale: 1.5 });
      const c = h("canvas", { width: vp.width, height: vp.height, "data-page": i });
      pages.append(c);
      seen.observe(c);
    }
  } catch (e) { pages.textContent = "Could not show this PDF: " + e.message; }
}
const signed = async (bucket, path) => {
  const r = await sb.storage.from(bucket).createSignedUrl(path, 300);
  if (r.error) { alert(r.error.message); return null; }
  return r.data.signedUrl;
};
const oldOpen = openFile;
openFile = async f => {
  if (!/\.pdf$/i.test(f.path)) return oldOpen(f);
  const u = await signed("mapfiles", f.path);
  if (u) showPdf(u, f.name);
};
document.addEventListener("click", e => {
  const a = e.target.closest("a[download]");
  if (a && !a.href.startsWith("blob:") && /\.pdf($|\?)/i.test(a.href)) { e.preventDefault(); showPdf(a.href, a.download || "file.pdf"); }
});
community = el => {
  if (!sb) return;
  sb.from("submissions").select("*").eq("status", "approved").order("created_at", { ascending: false }).then(({ data }) =>
    fill(el, (data || []).length ? data.map(x => h("div", { class: "row", style: "margin:10px 0" },
      h("span", { class: "ch" }, x.subject), h("b", {}, x.title), h("small", {}, "by " + x.contributor),
      h("button", { class: "ch sp2", onclick: async () => { const u = await signed("submissions", x.path); if (u) showPdf(u, x.title + ".pdf"); } }, "View PDF")))
      : h("small", {}, "No community summaries yet. Be the first to share one.")));
};

// ---- accounts (username only) ----
async function me() {
  if (!sb) return null;
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return null;
  const a = await sb.from("admins").select("user_id").eq("user_id", session.user.id);
  return { id: session.user.id, name: session.user.user_metadata.username || "admin", admin: !!(a.data && a.data.length) };
}
const page = (title, ...k) => mount(h("div", { class: "bento" }, h("section", { class: "card wide cr" }, h("h2", {}, title), ...k)));
function login(then) {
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
  page("Sign in to save your maps", h("p", { class: "mu" }, "Studying needs no account. There is no password reset, so keep your password safe."),
    h("div", { class: "stack" }, un, pw,
      h("button", { class: "pk", onclick: () => go(false) }, "Sign in"),
      h("button", { class: "ghost", onclick: () => go(true) }, "Create account"), msg));
}

// ---- save draft / publish ----
async function store(D, status, msg) {
  const u = await me();
  if (!u) return login(route);
  const title = D.title.trim(), ups = [], paths = [];
  if (!title) return msg.textContent = "Give your map a title.";
  if (flat(D.root).length > 120) return msg.textContent = "Too many fragments (max 120).";
  const conv = n => {
    const o = { t: n.t.trim() || "Untitled" };
    if (n.n.trim()) o.n = n.n.trim();
    if (+n.m > 0) o.m = Math.round(+n.m);
    if (n.d) o.d = n.d;
    const f = [];
    if (n.file) {
      let path = n.file.path;
      if (!path) {
        const ext = n.file.name.split(".").pop().toLowerCase();
        path = "pending/" + crypto.randomUUID() + "." + ext;
        ups.push([n, path, MT[ext]]);
      }
      f.push({ name: n.file.name.slice(0, 80), path });
    }
    f.push(...(n.extra || []));
    if (f.length) { o.f = f; paths.push(...f.map(x => x.path)); }
    const c = n.c.filter(x => x.t.trim() || x.c.length || x.file).map(conv);
    if (c.length) o.c = c;
    return o;
  };
  const c = D.root.filter(x => x.t.trim() || x.c.length || x.file).map(conv);
  if (status === "pending" && !c.length) return msg.textContent = "Add at least one fragment with a title.";
  if (paths.length > 30) return msg.textContent = "Max 30 files per map.";
  msg.textContent = "Saving…";
  for (const [n, path, type] of ups) {
    const r = await sb.storage.from("mapfiles").upload(path, n.file, { contentType: type });
    if (r.error) return msg.textContent = "Upload failed: " + r.error.message;
    n.file = { name: n.file.name, size: n.file.size, path };
  }
  const body = { title, subject: D.subject.trim() || "Community", contributor: D.who.trim() || u.name, tree: { t: title, c } };
  const T = sb.from("community_maps"), E = D.edit;
  let r;
  if (!E) r = await T.insert({ ...body, file_paths: paths, owner_id: u.id, status }).select("id,status");
  else if (E.status !== "approved") r = await T.update({ ...body, file_paths: paths, status }).eq("id", E.id).select("id,status");
  else if (u.admin && status === "pending") r = await T.update({ ...body, file_paths: paths, pending_revision: null, pending_revision_file_paths: [] }).eq("id", E.id).select("id,status");
  else r = await T.update({ pending_revision: { ...body, state: status }, pending_revision_file_paths: paths }).eq("id", E.id).select("id,status");
  if (r.error || !r.data.length) return msg.textContent = "Could not save: " + (r.error ? r.error.message : "you cannot edit this map.");
  D.edit = r.data[0];
  msg.textContent = status === "draft" ? "Draft saved. Find it under My maps."
    : E && E.status === "approved" && u.admin ? "Published." : "Sent for review. It goes live when the admin approves it.";
}

const oldCreate = create;
create = async () => {
  const u = await me();
  if (location.hash !== "#/create") return;
  if (!u) return login(route);
  oldCreate();
  const D = DRAFT, old = $$("#app .cr .row .pk").pop(), msg = $("#app .cr").lastElementChild;
  const act = status => async e => { const b = e.target; b.disabled = true; try { await store(D, status, msg); } finally { b.disabled = false; } };
  old.replaceWith(h("button", { class: "ghost", onclick: act("draft") }, "Save draft"), h("button", { class: "pk", onclick: act("pending") }, "Publish"));
  if (D.edit) {
    $("#app .cr h2").textContent = "Edit mindmap";
    $("#app .cr h2").after(h("button", { class: "ch", onclick: () => { DRAFT = null; create(); } }, "Start a new map"));
  }
};

const toDraft = n => ({ t: n.t || "", n: n.n || "", m: n.m || "", d: n.d || "", open: false,
  file: n.f && n.f[0] ? { ...n.f[0], size: 0 } : null, extra: (n.f || []).slice(1), c: (n.c || []).map(toDraft) });
function edit(x) {
  const s = x.pending_revision || x;
  DRAFT = { title: s.title, subject: s.subject, who: s.contributor, root: (s.tree.c || []).map(toDraft), edit: { id: x.id, status: x.status } };
  location.hash === "#/create" ? create() : location.hash = "#/create";
}

// ---- my maps (the admin sees all maps) ----
async function mine() {
  const u = await me();
  if (location.hash !== "#/mine") return;
  if (!u) return login(route);
  let q = sb.from("community_maps").select("*").order("updated_at", { ascending: false });
  if (!u.admin) q = q.eq("owner_id", u.id);
  const { data, error } = await q;
  if (location.hash !== "#/mine") return;
  const done = r => r.error ? alert(r.error.message) : mine();
  const label = { draft: "Draft", pending: "Waiting for review", approved: "Published" };
  page(u.admin ? "All maps" : "My maps", h("button", { class: "ch", onclick: () => sb.auth.signOut().then(route) }, "Sign out " + u.name),
    error ? h("p", {}, error.message) : data.length ? data.map(x => {
      const p = x.pending_revision;
      return h("div", { class: "row", style: "margin:12px 0" }, h("b", {}, x.title),
        h("span", { class: "ch" }, label[x.status] + (p ? (p.state === "draft" ? ", draft changes" : ", changes waiting") : "")),
        h("button", { class: "sm sp2", onclick: () => edit(x) }, "Edit"),
        u.admin && p && p.state === "pending" && h("button", { class: "sm", onclick: async () => done(await sb.from("community_maps").update({
          title: p.title, subject: p.subject, contributor: p.contributor, tree: p.tree, file_paths: x.pending_revision_file_paths,
          pending_revision: null, pending_revision_file_paths: [] }).eq("id", x.id)) }, "Approve changes"),
        u.admin && p && p.state === "pending" && h("button", { class: "sm", onclick: async () => done(await sb.from("community_maps").update({ pending_revision: { ...p, state: "draft" } }).eq("id", x.id)) }, "Decline changes"),
        (u.admin || x.status === "draft") && h("button", { class: "sm dn", onclick: async () => {
          if (!confirm("Delete this map?")) return;
          done(await sb.from("community_maps").delete().eq("id", x.id));
        } }, "Delete"));
    }) : h("p", { class: "mu" }, "No maps yet. Press Create to start one."));
}

// Edit button on a map, only for its owner or the admin
const oldView = view;
view = d => {
  oldView(d);
  if (!d.key || d.key.length !== 36) return;
  const tool = $("#app .tool");
  me().then(async u => {
    if (!u) return;
    const { data } = await sb.from("community_maps").select("*").eq("id", d.key).maybeSingle();
    if (data && (u.admin || data.owner_id === u.id)) tool.append(h("button", { onclick: () => edit(data) }, "✎ edit"));
  });
};
const oldAdmin = admin;
admin = async () => {
  const u = await me();
  if (location.hash !== "#/admin") return;
  if (u && !u.admin) return page("Admin", h("p", {}, "Signed in as " + u.name + ". This account is not an admin."),
    h("button", { class: "ghost", onclick: () => sb.auth.signOut().then(route) }, "Sign out"));
  oldAdmin();
  $("#app .card").append(h("a", { class: "ch", href: "#/mine" }, "Edit all maps and review changes"));
};
const oldCard = mapCard;
mapCard = (x, refresh) => {
  const card = oldCard(x, refresh);
  if (x.owner_id) [...card.querySelectorAll("button")].pop().replaceWith(h("button", { class: "ghost", onclick: async () => {
    const r = await sb.from("community_maps").update({ status: "draft" }).eq("id", x.id);
    r.error ? alert(r.error.message) : refresh();
  } }, "Send back to draft"));
  return card;
};

const oldRoute = route;
removeEventListener("hashchange", oldRoute);
route = () => location.hash === "#/mine" ? mine() : oldRoute();
addEventListener("hashchange", route);
new MutationObserver(() => $$("#app .rw .ch").forEach(c => {
  if (c.textContent.endsWith(" · 0 KB")) c.textContent = c.textContent.slice(0, -7);
})).observe(app, { childList: true, subtree: true });
route();
})();
