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
const EMOJI = ["❤️", "😂", "🔥", "👍", "😮", "😢"], STICKERS = ["😀", "🥹", "😍", "😎", "🥳", "🙏", "👏", "🤍", "💜", "🌸", "✨", "🎉"];
const BG = "data:image/jpeg;base64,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";
const ic = d => { const t = document.createElement("span"); t.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>'; return t.firstChild; };
const I = { back: "M15 5l-7 7 7 7", search: "M11 4a7 7 0 100 14 7 7 0 000-14zm5 12l4 4", smile: "M12 3a9 9 0 100 18 9 9 0 000-18zM8 14q4 4 8 0M9 9v1M15 9v1", clip: "M20 11l-8 8a5 5 0 01-7-7l9-9a3.5 3.5 0 015 5l-9 9a2 2 0 01-3-3l8-8", mic: "M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3", send: "M4 12l16-8-6 16-3-6z", stop: "M7 7h10v10H7z", down: "M6 9l6 6 6-6" };
document.head.append(el("style", {}, `
#chatbtn{position:fixed;right:0;bottom:92px;z-index:60;border:0;border-radius:999px 0 0 999px;padding:12px 16px 12px 8px;background:#171138;color:#fff;font-weight:700;white-space:nowrap;cursor:pointer;transform:translateX(calc(100% - 34px));transition:transform .25s}
#chatbtn.out,#chatbtn:focus-visible{transform:none}
#chat [hidden]{display:none!important}
#chat{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;gap:8px;padding:10px;color:#fff;background:#171138 url(${BG}) center/cover}
#chat>*{width:100%;max-width:700px;margin-inline:auto;box-sizing:border-box}
#chat header,#chat .row,#chat .send,#chat .acts{display:flex;gap:8px;align-items:center}
#chat .acts{flex-wrap:wrap}
#chat .grow,#chat .send input{flex:1;min-width:0}
#chat .body{flex:1;overflow:auto;display:flex;flex-direction:column;gap:10px}
#chat input,#chat button{font:inherit;color:inherit;background:#2a2150e6;border:1px solid #ffffff33;border-radius:18px;padding:9px 12px;cursor:pointer}
#chat img.av,#chat .av{width:34px;height:34px;border-radius:50%;object-fit:cover;flex:none;display:grid;place-items:center;background:#5b4673}
#chat .msg{display:flex;gap:8px;align-items:flex-end;animation:warp .35s ease-out}
#chat .msg.mine{flex-direction:row-reverse}
#chat .bub{max-width:78%;padding:8px 12px;border-radius:18px;background:#171138e8;border:1px solid #ffffff22;overflow-wrap:anywhere;cursor:pointer}
#chat .msg.mine .bub{background:#5b4673f2}
#chat .bub img{max-width:100%;border-radius:12px;display:block}
#chat audio{max-width:100%}
#chat .big{font-size:56px}
#chat small{opacity:.75;display:block}
#chat .quote{border-inline-start:3px solid #7df9ff;padding-inline-start:8px}
@keyframes warp{from{opacity:0;transform:translateY(8px)}}
#chat header,#chat .send{background:#171138d9;border-radius:26px;padding:6px}
#chat button{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:42px;min-height:42px;box-shadow:0 2px 8px #0003;transition:transform .12s}
#chat button:active{transform:scale(.9)}
#chat .send button{border-radius:50%;padding:0;width:42px;flex:none}
#chat .send .go{background:#a8889f;color:#171138}
#chat .day{text-align:center;align-self:center;background:#171138cc;border-radius:12px;padding:2px 12px}
#chat .down{position:absolute;right:16px;bottom:80px;width:42px;border-radius:50%;background:#171138}
#chat a{color:#ffd9ef}
#chat .view{position:absolute;inset:0;max-width:none;background:#000e;display:grid;place-items:center}
#chat .view img{max-width:100%;max-height:100%}
@media (prefers-reduced-motion:reduce){#chat *,#chatbtn{animation:none!important;transition:none!important}}`));

let box, me, isAdmin, members = new Map(), msgs = new Map(), rx = [], channel, timer, list, panel, pinBar, hint, ctx, input, mode = null, open_ = null, rec, typed = 0;
const hue = id => parseInt(id.slice(0, 6), 16) % 360;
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
  hint = el("small", {}, "");
  box.replaceChildren(el("header", {}, btn(ic(I.back), close, "Close"), el("div", { class: "grow" }, el("b", {}, "Community"), hint)), ...kids);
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
  return el("div", { class: "acts" }, EMOJI.map(e => btn(e, () => react(m, e))),
    btn("Reply", () => setMode("reply", m)),
    m.kind === "text" && btn("Copy", () => navigator.clipboard.writeText(m.body)),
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
    el("small", {}, who(s)),
    m.reply_to && el("small", { class: "quote", dir: "auto" }, preview(msgs.get(m.reply_to))),
    data && m.kind === "image" && el("img", { src: m.media, alt: "Shared photo", onclick: () => { const v = el("div", { class: "view", onclick: () => v.remove() }, el("img", { src: m.media, alt: "" })); box.append(v); } }),
    data && m.kind === "voice" && el("audio", { src: m.media, controls: "" }),
    m.kind !== "voice" && el("div", { dir: "auto", class: m.kind === "sticker" ? "big" : "" }, m.body.split(/(https?:\/\/\S+)/).map((p, i) => i % 2 ? el("a", { href: p, target: "_blank", rel: "noopener noreferrer" }, p) : p)),
    el("small", {}, (m.pinned ? "📌 " : "") + new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) + (m.edited_at ? " · edited" : "")),
    Object.keys(counts).length > 0 && el("div", { class: "acts" }, Object.entries(counts).map(([e, n]) => btn(e + " " + n, () => react(m, e)))),
    open_ === m.id && actions(m));
  const toggle = e => { if (e.target.closest("button,audio,a,img")) return; open_ = open_ === m.id ? null : m.id; draw(); };
  bub.onclick = toggle;
  let x0, y0;
  bub.ontouchstart = e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; };
  bub.ontouchend = e => { const t = e.changedTouches[0]; if (Math.abs(t.clientX - x0) > 60 && Math.abs(t.clientY - y0) < 30) setMode("reply", m); };
  bub.onkeydown = e => { if (e.key === "Enter") toggle(e); };
  const day = new Date(m.created_at).toDateString();
  const first = ![...msgs.values()].some(o => o.id < m.id && new Date(o.created_at).toDateString() === day);
  if (first) bub.prepend(el("small", { class: "day" }, day));
  return el("div", { class: "msg" + (mine ? " mine" : ""), style: "--h:" + hue(m.user_id), "data-id": m.id }, avatar(s), bub);
}
// Only changed rows are replaced, so a playing voice note is not interrupted.
function draw() {
  if (!list) return;
  const atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
  const old = new Map([...list.children].map(n => [+n.dataset.id, n]));
  [...msgs.values()].sort((a, b) => a.id - b.id).forEach((m, i) => {
    const sig = JSON.stringify([i === 0, m.body, m.edited_at, m.pinned, open_ === m.id, rx.filter(x => x.message_id === m.id), m.reply_to && preview(msgs.get(m.reply_to))]);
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
  const b = e.currentTarget;
  if (rec) return rec.stop();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const r = new MediaRecorder(stream, { audioBitsPerSecond: 24000 }), parts = []; let tick;
    const limit = setTimeout(() => r.state === "recording" && r.stop(), 45000);
    r.ondataavailable = x => parts.push(x.data);
    r.onstop = () => {
      clearTimeout(limit); stream.getTracks().forEach(t => t.stop()); clearInterval(tick); b.replaceChildren(ic(I.mic)); input.placeholder = "Message"; if (rec === r) rec = null;
      if (r.cancel) return;
      const f = new FileReader();
      f.onload = () => f.result.length < 300000 ? post("voice", "Voice message", f.result) : alert("That recording is too large. Try a shorter one.");
      f.readAsDataURL(new Blob(parts, { type: r.mimeType.split(";")[0] }));
    };
    rec = r; r.start(); b.replaceChildren(ic(I.stop));
    let sec = 0;
    tick = setInterval(() => input.placeholder = "Recording 0:" + String(++sec).padStart(2, "0"), 1000);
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
  search.hidden = true;
  const down = el("button", { class: "down", "aria-label": "Newest messages", onclick: () => list.scrollTop = list.scrollHeight }, ic(I.down));
  down.hidden = true;
  list.onscroll = () => down.hidden = list.scrollHeight - list.scrollTop - list.clientHeight < 200;
  const tray = el("div", { class: "acts" }, STICKERS.map(s => btn(s, () => { if (input.value) { input.value += s; input.focus(); } else { tray.hidden = true; post("sticker", s); } })));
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
  input = el("input", { placeholder: "Message", maxlength: 1000, dir: "auto",
    onkeydown: e => { if (e.key === "Enter" && !e.isComposing) send(); },
    oninput: () => { if (Date.now() - typed > 2000) { typed = Date.now(); channel.send({ type: "broadcast", event: "typing", payload: { id: me.user_id } }); } } });
  shell(search, ...(panel ? [panel] : []), pinBar, list, tray, ctx, file,
    el("div", { class: "send" }, btn(ic(I.smile), () => tray.hidden = !tray.hidden, "Emoji and stickers"), btn(ic(I.clip), () => file.click(), "Send photo"), input, btn(ic(I.mic), voice, "Record voice message"), el("button", { class: "go", onclick: send, "aria-label": "Send" }, ic(I.send))));
  box.querySelector("header").append(btn(ic(I.search), () => { search.hidden = !search.hidden; if (search.hidden) { search.value = ""; search.oninput(); } else search.focus(); }, "Search"));
  box.append(down);
  if (isAdmin) manage();
  let quiet, online = "";
  channel = sb.channel("community-chat", { config: { presence: { key: me.user_id } } })
    .on("postgres_changes", { event: "*", schema: "public", table: "chat_messages" }, refresh)
    .on("postgres_changes", { event: "*", schema: "public", table: "chat_reactions" }, refresh)
    .on("presence", { event: "sync" }, () => { online = Object.keys(channel.presenceState()).length + " online"; hint.textContent = online; })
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
const chatBtn = el("button", { id: "chatbtn", "aria-label": "Community", onclick: e => {
  clearTimeout(tuck);
  if (chatBtn.classList.contains("out") || e.detail === 0) {
    chatBtn.classList.remove("out");
    chatBtn.blur();
    return open();
  }
  chatBtn.classList.add("out");
  tuck = setTimeout(() => chatBtn.classList.remove("out"), 4000);
} }, "💬 Community");
document.body.append(chatBtn);
})();
