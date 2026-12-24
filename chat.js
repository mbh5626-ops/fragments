// Community chat: members join, the admin approves or removes them.
(() => {
if (typeof sb === "undefined" || !sb) return;
const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k.startsWith("on") ? (e[k] = v) : e.setAttribute(k, v);
  e.append(...kids.flat().filter(x => x !== null && x !== false && x !== undefined));
  return e;
};
const NOTICE = "This is a moderated group. The admin approves members, can read messages and can remove anyone.";
document.head.append(el("style", {}, `
#chatbtn{position:fixed;right:0;bottom:92px;z-index:60;border:0;border-radius:999px 0 0 999px;padding:12px 16px 12px 8px;background:var(--pk,#b83d69);color:#fff;font-weight:700;white-space:nowrap;cursor:pointer;transform:translateX(calc(100% - 34px));opacity:.8;transition:transform .25s ease,opacity .25s}
#chatbtn.out,#chatbtn:focus-visible{transform:none;opacity:1}
@media (prefers-reduced-motion:reduce){#chatbtn{transition:none}}
#chat{position:fixed;inset:0;z-index:90;background:var(--bg,#faf4f5);display:flex;flex-direction:column;padding:10px;gap:8px}
#chat>*{width:100%;max-width:700px;margin-inline:auto;box-sizing:border-box}
#chat header,#chat .cr1,#chat .send{display:flex;gap:8px;align-items:center}
#chat header b,#chat .cr1 span,#chat .send input{flex:1;min-width:0}
#chat .body{flex:1;overflow:auto;display:flex;flex-direction:column;gap:8px}
#chat input,#chat button{font:inherit;padding:9px 12px;border-radius:14px;border:1px solid var(--pl,#f7e1e8)}
#chat button{cursor:pointer}
#chat img,#chat .av{width:36px;height:36px;border-radius:50%;object-fit:cover;flex:none;background:var(--pl,#f7e1e8);display:grid;place-items:center}
#chat .msg{overflow-wrap:anywhere}
#chat small{opacity:.7}`));
let box, me, members = new Map(), channel, timer, list, state;
const admin = async () => !!(await sb.rpc("is_community_map_admin")).data;
const avatar = m => m && m.photo ? el("img", { src: m.photo, alt: "" }) : el("span", { class: "av" }, ((m && m.name) || "?")[0].toUpperCase());
const who = m => m ? m.name + (m.real_name ? " (" + m.real_name + ")" : "") : "Former member";

function stop() { if (channel) sb.removeChannel(channel); clearInterval(timer); channel = null; state = null; }
function close() { stop(); box.remove(); box = null; }
function shell(...kids) {
  box.replaceChildren(el("header", {}, el("b", {}, "Community chat"), el("button", { onclick: close }, "Close")), ...kids);
}
function open() {
  if (box) return;
  box = el("div", { id: "chat" });
  document.body.append(box);
  load();
}
async function load() {
  stop();
  const session = (await sb.auth.getSession()).data.session;
  if (!box) return;
  if (!session) return signIn();
  const uid = session.user.id, isAdmin = await admin();
  const r = await sb.from("chat_members").select("*").eq("user_id", uid).maybeSingle();
  if (!box) return;
  if (r.error) return shell(el("p", {}, r.error.message));
  me = r.data;
  if (!me) return join(uid, isAdmin, session.user.user_metadata.username);
  state = me.status;
  timer = setInterval(async () => {
    const s = await sb.from("chat_members").select("status").eq("user_id", uid).maybeSingle();
    if (!box || s.error) return;
    if ((s.data && s.data.status) !== state) load();
    else if (isAdmin) manage();
  }, 15000);
  if (me.status !== "approved" && !isAdmin) return shell(el("p", {}, me.status === "pending" ? "Your request was sent. You can chat once the admin approves it." : "The admin removed you from this group."));
  if (me.status !== "approved") {
    const a = await sb.from("chat_members").update({ status: "approved" }).eq("user_id", uid);
    return a.error ? shell(el("p", {}, a.error.message)) : load();
  }
  room(isAdmin);
}
function signIn() {
  const un = el("input", { placeholder: "username", maxlength: 24 });
  const pw = el("input", { type: "password", placeholder: "password (8 or more)" });
  const msg = el("small", {});
  const go = async isNew => {
    const name = un.value.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(name) || pw.value.length < 8) return msg.textContent = "Use 3–24 letters, numbers or _, and a password of 8+ characters.";
    const cred = { email: name + "@users.mbh5626-ops.github.io", password: pw.value };
    const r = isNew ? await sb.auth.signUp({ ...cred, options: { data: { username: name } } }) : await sb.auth.signInWithPassword(cred);
    if (r.error) return msg.textContent = isNew ? r.error.message : "Wrong username or password.";
    load();
  };
  shell(el("p", {}, NOTICE), un, pw, el("button", { onclick: () => go(false) }, "Sign in"), el("button", { onclick: () => go(true) }, "Create account"), msg);
}
const shrink = async file => {
  const img = await createImageBitmap(file), c = el("canvas", { width: 96, height: 96 });
  const s = Math.min(img.width, img.height);
  c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 96, 96);
  return c.toDataURL("image/jpeg", 0.8);
};
function join(uid, isAdmin, username) {
  const name = el("input", { placeholder: "name or nickname", maxlength: 30, value: username || "" });
  const real = el("input", { placeholder: "real name (optional, members can see it)", maxlength: 60 });
  const pic = el("input", { type: "file", accept: "image/*" });
  const msg = el("small", {});
  shell(el("p", {}, NOTICE), name, real, el("small", {}, "Photo (optional)"), pic, el("button", { onclick: async e => {
    if (name.value.trim().length < 2) return msg.textContent = "Enter a name of 2 or more characters.";
    e.target.disabled = true;
    try {
      const r = await sb.from("chat_members").insert({ user_id: uid, name: name.value.trim(), real_name: real.value.trim() || null,
        photo: pic.files[0] ? await shrink(pic.files[0]) : null, status: isAdmin ? "approved" : "pending" });
      if (r.error) throw r.error;
      load();
    } catch (err) { msg.textContent = err.message; e.target.disabled = false; }
  } }, isAdmin ? "Join" : "Ask to join"), msg);
}
async function loadMembers() {
  const r = await sb.from("chat_members").select("*").order("created_at");
  if (r.data) members = new Map(r.data.map(m => [m.user_id, m]));
}
function add(m, isAdmin) {
  if (!list || list.querySelector('[data-id="' + m.id + '"]')) return;
  const s = members.get(m.user_id);
  const row = el("div", { class: "cr1", "data-id": m.id }, avatar(s),
    el("span", { class: "msg" }, el("small", {}, who(s) + " · " + new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })), el("div", { dir: "auto" }, m.body)),
    isAdmin && el("button", { "aria-label": "Delete message", onclick: async () => { const r = await sb.from("chat_messages").delete().eq("id", m.id); if (!r.error) row.remove(); } }, "✕"));
  list.append(row);
  list.scrollTop = list.scrollHeight;
}
let panel;
async function manage() {
  await loadMembers();
  if (!panel) return;
  const set = async (m, status) => { const r = await sb.from("chat_members").update({ status }).eq("user_id", m.user_id); if (r.error) alert(r.error.message); manage(); };
  const all = [...members.values()].filter(m => m.user_id !== me.user_id);
  panel.querySelector("summary").textContent = "Members · " + all.filter(m => m.status === "pending").length + " waiting";
  panel.querySelector("div").replaceChildren(...all.map(m => el("div", { class: "cr1" }, avatar(m), el("span", {}, who(m), el("small", {}, " · " + m.status)),
    m.status !== "approved" && el("button", { onclick: () => set(m, "approved") }, "Approve"),
    m.status !== "removed" && el("button", { onclick: () => set(m, "removed") }, "Remove"))));
}
async function room(isAdmin) {
  await loadMembers();
  if (!box) return;
  list = el("div", { class: "body" });
  panel = isAdmin ? el("details", { style: "max-height:40%;overflow:auto" }, el("summary", {}, "Members"), el("div", {})) : null;
  const input = el("input", { placeholder: "Write a message", maxlength: 1000, dir: "auto" });
  const send = async () => {
    const body = input.value.trim();
    if (!body) return;
    input.value = "";
    const r = await sb.from("chat_messages").insert({ user_id: me.user_id, body }).select().single();
    if (r.error) { input.value = body; return alert(r.error.message); }
    add(r.data, isAdmin);
  };
  input.onkeydown = e => { if (e.key === "Enter" && !e.isComposing) send(); };
  shell(el("small", {}, NOTICE), ...(panel ? [panel] : []), list, el("div", { class: "send" }, input, el("button", { onclick: send }, "Send")));
  if (isAdmin) manage();
  const refresh = async () => {
    const r = await sb.from("chat_messages").select("*").order("id", { ascending: false }).limit(100);
    if (r.data) r.data.reverse().forEach(m => add(m, isAdmin));
  };
  channel = sb.channel("community-chat")
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages" }, async p => { if (!members.has(p.new.user_id)) await loadMembers(); add(p.new, isAdmin); })
    .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_messages" }, p => { const n = list.querySelector('[data-id="' + p.old.id + '"]'); if (n) n.remove(); })
    .subscribe(s => { if (s === "SUBSCRIBED") refresh(); });
  refresh();
}
// The button hides at the screen edge: first tap slides it out, second tap opens the chat.
let tuck;
const chatBtn = el("button", { id: "chatbtn", "aria-label": "Community chat", onclick: e => {
  clearTimeout(tuck);
  if (chatBtn.classList.contains("out") || e.detail === 0) { // detail 0 = keyboard
    chatBtn.classList.remove("out");
    chatBtn.blur();
    return open();
  }
  chatBtn.classList.add("out");
  tuck = setTimeout(() => chatBtn.classList.remove("out"), 4000);
} }, "💬 Chat");
document.body.append(chatBtn);
})();
