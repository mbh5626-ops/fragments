// Multiverse chat: members join, the admin approves or removes them.
(() => {
if (typeof sb === "undefined" || !sb) return;
const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k.startsWith("on") ? (e[k] = v) : e.setAttribute(k, v);
  e.append(...kids.flat().filter(x => x !== null && x !== false && x !== undefined));
  return e;
};
const NOTICE = "This is a moderated group. The admin approves members, can read messages and can remove anyone.";
const EMOJI = ["❤️", "😂", "🔥", "👍", "😮", "😢"], STICKERS = ["🪐", "🚀", "👽", "🌌", "✨", "🐇", "🌀", "🛸"];
const stars = "radial-gradient(1px 1px at 20px 30px,#fff,transparent),radial-gradient(1px 1px at 90px 120px,#9ff,transparent),radial-gradient(1.5px 1.5px at 150px 70px,#fbd,transparent)";
document.head.append(el("style", {}, `
#chatbtn{position:fixed;right:0;bottom:92px;z-index:60;border:0;border-radius:999px 0 0 999px;padding:12px 16px 12px 8px;background:linear-gradient(120deg,#6d3bd1,#d1438a);color:#fff;font-weight:700;white-space:nowrap;cursor:pointer;transform:translateX(calc(100% - 34px));transition:transform .25s}
#chatbtn.out,#chatbtn:focus-visible{transform:none}
#chat [hidden]{display:none!important}
#chat{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;gap:8px;padding:10px;color:#f1ecff;background:${stars},radial-gradient(circle at 85% 8%,#4b1f7a,transparent 45%),radial-gradient(circle at 0 90%,#0d4a63,transparent 50%),#0b0720;background-size:170px 170px,230px 230px,130px 130px,auto,auto,auto}
#chat>*{width:100%;max-width:700px;margin-inline:auto;box-sizing:border-box}
#chat header,#chat .row,#chat .send,#chat .bar{display:flex;gap:8px;align-items:center}
#chat .bar{flex-wrap:wrap}
#chat .grow,#chat .send input{flex:1;min-width:0}
#chat .portal{width:38px;height:38px;border-radius:50%;flex:none;background:conic-gradient(#7df9ff,#8a4dff,#ff5fa8,#7df9ff);-webkit-mask:radial-gradient(circle,transparent 30%,#000 34%);mask:radial-gradient(circle,transparent 30%,#000 34%);animation:spin 6s linear infinite}
#chat .body{flex:1;overflow:auto;display:flex;flex-direction:column;gap:10px}
#chat input,#chat button{font:inherit;color:inherit;background:#ffffff14;border:1px solid #ffffff2e;border-radius:18px;padding:9px 12px;cursor:pointer}
#chat img.av,#chat .av{width:34px;height:34px;border-radius:50%;object-fit:cover;flex:none;display:grid;place-items:center;box-shadow:0 0 10px hsl(var(--h,270) 90% 65%)}
#chat .msg{display:flex;gap:8px;align-items:flex-end;animation:warp .35s ease-out}
#chat .msg.mine{flex-direction:row-reverse}
#chat .bub{max-width:78%;padding:8px 12px;border-radius:18px;background:hsl(var(--h) 60% 22%/.85);border:1px solid hsl(var(--h) 90% 65%/.6);overflow-wrap:anywhere;cursor:pointer}
#chat .bub img{max-width:100%;border-radius:12px;display:block}
#chat audio{max-width:100%}
#chat .big{font-size:56px}
#chat small{opacity:.75;display:block}
#chat .quote{border-inline-start:3px solid #7df9ff;padding-inline-start:8px}
@keyframes spin{to{transform:rotate(1turn)}}
@keyframes warp{from{opacity:0;transform:scale(.6) rotate(-3deg)}}
@media (prefers-reduced-motion:reduce){#chat *,#chatbtn{animation:none!important;transition:none!important}}`));

let box, me, isAdmin, members = new Map(), msgs = new Map(), rx = [], channel, timer, list, panel, pinBar, hint, ctx, input, mode = null, open_ = null, rec, typed = 0;
const hue = id => parseInt(id.slice(0, 6), 16) % 360;
const universe = id => "Universe " + (parseInt(id.slice(-4), 16) % 900 + 100);
const who = m => m ? m.name + (m.real_name ? " (" + m.real_name + ")" : "") : "Former member";
const avatar = m => m && m.photo ? el("img", { class: "av", src: m.photo, alt: "" }) : el("span", { class: "av" }, ((m && m.name) || "?")[0].toUpperCase());
const btn = (label, fn, name) => el("button", { onclick: fn, "aria-label": name || label }, label);
const preview = m => m ? (m.kind === "image" ? "📷 " : m.kind === "voice" ? "🎤 " : "") + m.body.slice(0, 60) : "deleted message";

function stop() {
  if (channel) sb.removeChannel(channel);
  clearInterval(timer); channel = null;
  if (rec) { rec.cancel = true; rec.stop(); rec = null; }
}
function close() { stop(); box.remove(); box = null; }
function shell(...kids) {
  hint = el("small", {}, "A portal between universes");
  box.replaceChildren(el("header", {}, el("span", { class: "portal" }), el("div", { class: "grow" }, el("b", {}, "Multiverse chat"), hint), btn("Close", close)), ...kids);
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
  const uid = session.user.id;
  isAdmin = !!(await sb.rpc("is_community_map_admin")).data;
  const r = await sb.from("chat_members").select("*").eq("user_id", uid).maybeSingle();
  if (!box) return;
  if (r.error) return shell(el("p", {}, r.error.message));
  me = r.data;
  if (!me) return join(uid, session.user.user_metadata.username);
  if (me.status !== "approved" && isAdmin) {
    const a = await sb.from("chat_members").update({ status: "approved" }).eq("user_id", uid);
    return a.error ? shell(el("p", {}, a.error.message)) : load();
  }
  const state = me.status;
  timer = setInterval(async () => {
    const s = await sb.from("chat_members").select("status").eq("user_id", uid).maybeSingle();
    if (!box || s.error) return;
    if ((s.data && s.data.status) !== state) load();
    else if (isAdmin) manage();
  }, 15000);
  if (state !== "approved") return shell(el("p", {}, state === "pending" ? "Your request was sent. You can chat once the admin approves it." : "The admin removed you from this group."));
  room();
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
  shell(el("p", {}, NOTICE), un, pw, btn("Sign in", () => go(false)), btn("Create account", () => go(true)), msg);
}
const shrink = async (file, max, square) => {
  const img = await createImageBitmap(file), s = Math.min(img.width, img.height);
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = el("canvas", { width: square ? max : Math.round(img.width * k), height: square ? max : Math.round(img.height * k) });
  const g = c.getContext("2d");
  if (square) g.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, max, max);
  else g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.75);
};
function join(uid, username) {
  const name = el("input", { placeholder: "name or nickname", maxlength: 30, value: username || "" });
  const real = el("input", { placeholder: "real name (optional, members can see it)", maxlength: 60 });
  const pic = el("input", { type: "file", accept: "image/*" });
  const msg = el("small", {});
  shell(el("p", {}, NOTICE), name, real, el("small", {}, "Photo (optional)"), pic, btn(isAdmin ? "Join" : "Ask to join", async e => {
    if (name.value.trim().length < 2) return msg.textContent = "Enter a name of 2 or more characters.";
    e.target.disabled = true;
    try {
      const r = await sb.from("chat_members").insert({ user_id: uid, name: name.value.trim(), real_name: real.value.trim() || null,
        photo: pic.files[0] ? await shrink(pic.files[0], 96, true) : null, status: isAdmin ? "approved" : "pending" });
      if (r.error) throw r.error;
      load();
    } catch (err) { msg.textContent = err.message; e.target.disabled = false; }
  }), msg);
}
async function loadMembers() {
  const r = await sb.from("chat_members").select("*").order("created_at");
  if (r.data) members = new Map(r.data.map(m => [m.user_id, m]));
}
async function run(query) {
  const r = await query;
  if (r.error) alert(r.error.message);
  return !r.error;
}
async function react(m, emoji) {
  const row = { message_id: m.id, user_id: me.user_id, emoji };
  const has = rx.some(x => x.message_id === m.id && x.user_id === me.user_id && x.emoji === emoji);
  if (await run(has ? sb.from("chat_reactions").delete().match(row) : sb.from("chat_reactions").insert(row))) refresh();
}
function actions(m) {
  const mine = m.user_id === me.user_id, t = sb.from("chat_messages");
  return el("div", { class: "bar" }, EMOJI.map(e => btn(e, () => react(m, e))),
    btn("Reply", () => setMode("reply", m)),
    mine && (m.kind === "text" || m.kind === "image") && btn("Edit", () => setMode("edit", m)),
    isAdmin && btn(m.pinned ? "Unpin" : "Pin", async () => { if (await run(t.update({ pinned: !m.pinned }).eq("id", m.id))) refresh(); }),
    (mine || isAdmin) && btn("Delete", async () => { if (await run(t.delete().eq("id", m.id))) { msgs.delete(m.id); draw(); } }));
}
function bubble(m) {
  const s = members.get(m.user_id), mine = m.user_id === me.user_id;
  const counts = {};
  rx.filter(x => x.message_id === m.id).forEach(x => counts[x.emoji] = (counts[x.emoji] || 0) + 1);
  const data = m.media && m.media.startsWith("data:");
  const bub = el("div", { class: "bub", tabindex: 0 },
    el("small", {}, who(s) + " · " + universe(m.user_id)),
    m.reply_to && el("small", { class: "quote", dir: "auto" }, preview(msgs.get(m.reply_to))),
    data && m.kind === "image" && el("img", { src: m.media, alt: "Shared photo" }),
    data && m.kind === "voice" && el("audio", { src: m.media, controls: "" }),
    m.kind !== "voice" && el("div", { dir: "auto", class: m.kind === "sticker" ? "big" : "" }, m.body),
    el("small", {}, (m.pinned ? "📌 " : "") + new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) + (m.edited_at ? " · edited" : "")),
    Object.keys(counts).length > 0 && el("div", { class: "bar" }, Object.entries(counts).map(([e, n]) => btn(e + " " + n, () => react(m, e)))),
    open_ === m.id && actions(m));
  const toggle = e => { if (e.target.closest("button,audio")) return; open_ = open_ === m.id ? null : m.id; draw(); };
  bub.onclick = toggle;
  bub.onkeydown = e => { if (e.key === "Enter") toggle(e); };
  return el("div", { class: "msg" + (mine ? " mine" : ""), style: "--h:" + hue(m.user_id), "data-id": m.id }, avatar(s), bub);
}
// Only changed rows are replaced, so a playing voice note is not interrupted.
function draw() {
  if (!list) return;
  const atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
  const old = new Map([...list.children].map(n => [+n.dataset.id, n]));
  [...msgs.values()].sort((a, b) => a.id - b.id).forEach((m, i) => {
    const sig = JSON.stringify([m.body, m.edited_at, m.pinned, open_ === m.id, rx.filter(x => x.message_id === m.id), m.reply_to && preview(msgs.get(m.reply_to))]);
    let n = old.get(m.id);
    old.delete(m.id);
    if (!n || n.sig !== sig) { const fresh = bubble(m); fresh.sig = sig; if (n) { fresh.style.animation = "none"; n.replaceWith(fresh); } n = fresh; }
    if (list.children[i] !== n) list.insertBefore(n, list.children[i] || null);
  });
  old.forEach(n => n.remove());
  if (atEnd) list.scrollTop = list.scrollHeight;
  const pin = [...msgs.values()].filter(m => m.pinned).sort((a, b) => b.id - a.id)[0];
  pinBar.hidden = !pin;
  if (pin) pinBar.textContent = "📌 " + preview(pin);
  pinBar.onclick = () => list.querySelector('[data-id="' + pin.id + '"]').scrollIntoView({ block: "center" });
}
async function refresh() {
  const r = await sb.from("chat_messages").select("*").order("id", { ascending: false }).limit(50);
  if (!r.data) return;
  const ids = r.data.map(m => m.id);
  const x = await sb.from("chat_reactions").select("*").in("message_id", ids);
  if (r.data.some(m => !members.has(m.user_id))) await loadMembers();
  msgs = new Map(r.data.map(m => [m.id, m]));
  rx = x.data || [];
  draw();
}
function setMode(type, m) {
  mode = type ? { type, m } : null;
  ctx.hidden = !mode;
  if (mode) ctx.replaceChildren(el("span", { class: "grow quote" }, (type === "edit" ? "Editing: " : "Replying: ") + preview(m)), btn("✕", () => { if (type === "edit") input.value = ""; setMode(); }, "Cancel"));
  if (type === "edit") input.value = m.body;
  open_ = null; draw(); input.focus();
}
async function post(kind, body, media) {
  const reply_to = mode && mode.type === "reply" ? mode.m.id : null;
  const ok = await run(sb.from("chat_messages").insert({ user_id: me.user_id, kind, body, media: media || null, reply_to }));
  if (ok) { setMode(); await refresh(); list.scrollTop = list.scrollHeight; }
  return ok;
}
async function send() {
  const body = input.value.trim();
  if (!body) return;
  input.value = "";
  if (mode && mode.type === "edit") {
    if (await run(sb.from("chat_messages").update({ body, edited_at: new Date().toISOString() }).eq("id", mode.m.id))) { setMode(); refresh(); }
    else input.value = body;
  } else if (!(await post("text", body))) input.value = body;
}
async function voice(e) {
  const b = e.target;
  if (rec) return rec.stop();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const r = new MediaRecorder(stream, { audioBitsPerSecond: 24000 }), parts = [];
    const limit = setTimeout(() => r.state === "recording" && r.stop(), 45000);
    r.ondataavailable = x => parts.push(x.data);
    r.onstop = () => {
      clearTimeout(limit); stream.getTracks().forEach(t => t.stop()); b.textContent = "🎤"; if (rec === r) rec = null;
      if (r.cancel) return;
      const f = new FileReader();
      f.onload = () => f.result.length < 300000 ? post("voice", "Voice message", f.result) : alert("That recording is too large. Try a shorter one.");
      f.readAsDataURL(new Blob(parts, { type: r.mimeType.split(";")[0] }));
    };
    rec = r; r.start(); b.textContent = "⏹";
  } catch (err) { alert("Could not record: " + err.message); }
}
async function manage() {
  await loadMembers();
  if (!panel) return;
  const set = async (m, status) => { await run(sb.from("chat_members").update({ status }).eq("user_id", m.user_id)); manage(); };
  const all = [...members.values()].filter(m => m.user_id !== me.user_id);
  panel.querySelector("summary").textContent = "Members · " + all.filter(m => m.status === "pending").length + " waiting";
  panel.querySelector("div").replaceChildren(...all.map(m => el("div", { class: "row" }, avatar(m), el("span", { class: "grow" }, who(m) + " · " + m.status),
    m.status !== "approved" && btn("Approve", () => set(m, "approved")),
    m.status !== "removed" && btn("Remove", () => set(m, "removed")))));
}
async function room() {
  await loadMembers();
  if (!box) return;
  mode = open_ = null; msgs = new Map(); rx = [];
  list = el("div", { class: "body" });
  panel = isAdmin && el("details", { style: "max-height:40%;overflow:auto" }, el("summary", {}, "Members"), el("div", {}));
  pinBar = el("button", {}); ctx = el("div", { class: "row" }); pinBar.hidden = ctx.hidden = true;
  const search = el("input", { placeholder: "Search recent messages", dir: "auto", oninput: () => {
    const q = search.value.toLowerCase();
    [...list.children].forEach(n => n.hidden = !(msgs.get(+n.dataset.id).body.toLowerCase().includes(q)));
  } });
  const tray = el("div", { class: "bar" }, STICKERS.map(s => btn(s, () => { tray.hidden = true; post("sticker", s); })));
  tray.hidden = true;
  const file = el("input", { type: "file", accept: "image/*", hidden: "", onchange: async () => {
    const f = file.files[0];
    file.value = "";
    if (!f) return;
    try {
      const data = await shrink(f, 900);
      if (data.length >= 300000) return alert("That photo is too detailed to send.");
      post("image", input.value.trim() || "Photo", data);
      input.value = "";
    } catch (err) { alert("Could not read that photo."); }
  } });
  input = el("input", { placeholder: "Send a signal…", maxlength: 1000, dir: "auto",
    onkeydown: e => { if (e.key === "Enter" && !e.isComposing) send(); },
    oninput: () => { if (Date.now() - typed > 2000) { typed = Date.now(); channel.send({ type: "broadcast", event: "typing", payload: { id: me.user_id } }); } } });
  shell(search, ...(panel ? [panel] : []), pinBar, list, tray, ctx, file,
    el("div", { class: "send" }, btn("✨", () => tray.hidden = !tray.hidden, "Stickers"), btn("📷", () => file.click(), "Send photo"), input, btn("🎤", voice, "Record voice message"), btn("🌀", send, "Send")));
  if (isAdmin) manage();
  let quiet, online = "";
  channel = sb.channel("community-chat", { config: { presence: { key: me.user_id } } })
    .on("postgres_changes", { event: "*", schema: "public", table: "chat_messages" }, refresh)
    .on("postgres_changes", { event: "*", schema: "public", table: "chat_reactions" }, refresh)
    .on("presence", { event: "sync" }, () => { online = Object.keys(channel.presenceState()).length + " travellers online"; hint.textContent = online; })
    .on("broadcast", { event: "typing" }, ({ payload }) => {
      const m = members.get(payload.id);
      if (!m) return;
      hint.textContent = m.name + " is typing…";
      clearTimeout(quiet); quiet = setTimeout(() => hint.textContent = online, 3000);
    })
    .subscribe(s => { if (s === "SUBSCRIBED") { channel.track({}); refresh(); } });
  refresh();
}
// The button hides at the screen edge: first tap slides it out, second tap opens the chat.
let tuck;
const chatBtn = el("button", { id: "chatbtn", "aria-label": "Community chat", onclick: e => {
  clearTimeout(tuck);
  if (chatBtn.classList.contains("out") || e.detail === 0) {
    chatBtn.classList.remove("out");
    chatBtn.blur();
    return open();
  }
  chatBtn.classList.add("out");
  tuck = setTimeout(() => chatBtn.classList.remove("out"), 4000);
} }, "🌀 Chat");
document.body.append(chatBtn);
})();
