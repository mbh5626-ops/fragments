// Owner dashboard (#/dash): visitors graph, reviews, map controls. Also counts visits.
(() => {
const css = document.createElement("style");
css.textContent = `
.db{display:flex;flex-direction:column;gap:12px}.db .tabs{display:flex;gap:6px;flex-wrap:wrap}
.db .on{background:var(--pk)!important;color:#fff!important}
.db .kp{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.db .kp button{border:0;border-radius:18px;padding:12px 8px;background:var(--pl);color:var(--tx);text-align:left}
.db .kp b{display:block;font-size:24px}
.db svg{width:100%;display:block;touch-action:pan-y;overflow:visible}
.db .it{padding:12px;border-radius:16px;background:var(--pl);color:var(--tx);display:flex;flex-direction:column;gap:6px;overflow-wrap:anywhere}
.db .bar{height:8px;border-radius:9px;overflow:hidden;flex:1}.db .it .bar{flex:none}.db .bar i{display:block;height:100%;background:var(--pk)}`;
document.head.append(css);

// features.js keeps its own helpers private, so the dashboard has its own.
const me = async () => {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return null;
  const a = await sb.from("admins").select("user_id").eq("user_id", session.user.id);
  return { admin: !!(a.data && a.data.length) };
};
const page = (title, ...k) => mount(h("div", { class: "bento" }, h("section", { class: "card wide cr" }, h("h2", {}, title), ...k)));

// ---- count visits (the owner's own device is left out) ----
const ls = k => { try { return localStorage.getItem(k); } catch { return null; } };
let device = ls("fr-device");
if (!device) { device = crypto.randomUUID(); try { localStorage.setItem("fr-device", device); } catch {} }
const keyOf = d => d.key ? "k:" + d.key : "b:" + d.tree.t;
let lastPage = "";
const track = () => {
  if (!sb || ls("fr-owner")) return;
  const m = location.hash.match(/^#\/s\/(\d+)/);
  if (/^#\/(admin|dash|mine)/.test(location.hash) || (m && !DATA[+m[1]])) return;
  const p = m ? "map:" + keyOf(DATA[+m[1]]) : location.hash || "home";
  if (p !== lastPage) sb.rpc("log_visit", { d: device, p: lastPage = p }).then(() => {});
};
addEventListener("hashchange", track); setTimeout(track, 1500);

const names = {};
const nameOf = k => names[k] || (k.startsWith("b:") ? k.slice(2) : "Removed map");
let tab = "Visitors", range = 28, metric = "views", filter = 0, find = "";

function graph(days) {
  const W = 320, H = 150, vals = days.map(d => d[metric]), max = Math.max(4, ...vals);
  const pts = vals.map((v, i) => [i * W / (vals.length - 1), H - v / max * (H - 10)]);
  const line = pts.reduce((s, [x, y], i) => { if (!i) return `M${x} ${y}`; const [a, b] = pts[i - 1], c = (a + x) / 2; return s + `C${c} ${b} ${c} ${y} ${x} ${y}`; }, "");
  const tip = h("p", { class: "mu", style: "min-height:20px;margin:6px 0" }, "Touch the graph to see a day.");
  const box = h("div", {});
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H + 18}"><defs><linearGradient id="dg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--pk)" stop-opacity=".55"/><stop offset="1" stop-color="var(--pk)" stop-opacity="0"/></linearGradient></defs>
${[0, .5, 1].map(f => `<path d="M0 ${H - f * (H - 10)}H${W}" stroke="var(--mu)" stroke-opacity=".25"/><text x="0" y="${H - f * (H - 10) - 3}" font-size="9" fill="var(--mu)">${Math.round(max * f)}</text>`).join("")}
<path d="${line}V${H}H0Z" fill="url(#dg)"/><path d="${line}" fill="none" stroke="var(--pk)" stroke-width="3" stroke-linecap="round"/>
<line y1="0" y2="${H}" stroke="var(--tx)" stroke-dasharray="3" opacity="0"/><circle r="5" fill="var(--cd)" stroke="var(--pk)" stroke-width="3" opacity="0"/>
<text y="${H + 14}" font-size="9" fill="var(--mu)">${days[0].day}</text><text x="${W}" y="${H + 14}" text-anchor="end" font-size="9" fill="var(--mu)">${days.at(-1).day}</text></svg>`;
  const svg = box.firstChild, rule = svg.querySelector("line"), dot = svg.querySelector("circle");
  svg.onpointermove = svg.onpointerdown = e => {
    const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(vals.length - 1, Math.round((e.clientX - r.left) / r.width * (vals.length - 1))));
    const [x, y] = pts[i], d = days[i];
    for (const [el, a] of [[rule, { x1: x, x2: x, opacity: .5 }], [dot, { cx: x, cy: y, opacity: 1 }]]) for (const k in a) el.setAttribute(k, a[k]);
    tip.textContent = `${d.day}: ${d.views} views, ${d.visitors} visitors, ${d.ratings} ratings`;
  };
  return [box, tip];
}

async function dash() {
  const u = await me();
  if (location.hash !== "#/dash") return;
  if (!u) return page("Dashboard", h("p", {}, "Sign in first, then open the dashboard again."), h("a", { class: "ch", href: "#/admin" }, "Go to admin sign in"));
  if (!u.admin) return page("Dashboard", h("p", {}, "This account is not an admin."));
  try { localStorage.setItem("fr-owner", "1"); } catch {}
  const [st, rt, mp] = await Promise.all([
    sb.rpc("dash_stats", { n: range, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }),
    sb.from("ratings").select("*").order("updated_at", { ascending: false }).limit(1000),
    sb.from("community_maps").select("*").order("updated_at", { ascending: false })]);
  if (location.hash !== "#/dash") return;
  const bad = st.error || rt.error || mp.error;
  if (bad) return page("Dashboard", h("p", {}, bad.message));
  const S = st.data, R = rt.data, M = mp.data;
  M.forEach(x => names["k:" + x.id] = x.title);
  const stars = n => "★".repeat(n) + "☆".repeat(5 - n);
  const score = k => { const a = R.filter(r => r.map === k); return a.length ? `★ ${(a.reduce((s, r) => s + r.stars, 0) / a.length).toFixed(1)} (${a.length})` : "no ratings"; };
  const chip = (text, on, fn) => h("button", { class: "ch" + (on ? " on" : ""), onclick: fn }, text);
  const act = async q => { const r = await q; r.error ? alert(r.error.message) : dash(); };

  const visitors = () => {
    const sum = k => S.days.reduce((s, d) => s + d[k], 0);
    const top = Object.entries(S.pages || {}).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const card = (k, label, n) => h("button", { class: metric === k ? "on" : "", onclick: () => { metric = k; dash(); } }, h("b", {}, String(n)), label);
    return [h("div", { class: "tabs" }, [7, 28, 90].map(n => chip(n + " days", range === n, () => { range = n; dash(); }))),
      h("div", { class: "kp" }, card("views", "Page views", sum("views")), card("visitors", "Visitors", S.visitors), card("ratings", "Ratings", sum("ratings"))),
      ...graph(S.days), h("h3", {}, "Most visited"),
      top.length ? top.map(([p, c]) => h("div", { class: "it" }, h("span", {}, (p.startsWith("map:") ? nameOf(p.slice(4)) : p) + " · " + c), h("div", { class: "bar" }, h("i", { style: `width:${c / top[0][1] * 100}%` })))) : h("p", { class: "mu" }, "No visits recorded yet.")];
  };
  const reviews = () => [
    [5, 4, 3, 2, 1].map(n => { const c = R.filter(r => r.stars === n).length; return h("div", { style: "display:flex;gap:8px;align-items:center" }, h("small", {}, n + "★"), h("div", { class: "bar", style: "background:var(--pl)" }, h("i", { style: `width:${R.length ? c / R.length * 100 : 0}%` })), h("small", {}, String(c))); }),
    h("div", { class: "tabs" }, [0, 5, 4, 3, 2, 1].map(n => chip(n ? n + "★" : "All", filter === n, () => { filter = n; dash(); }))),
    R.filter(r => !filter || r.stars === filter).map(r => h("div", { class: "it" }, h("b", {}, nameOf(r.map)), h("span", {}, stars(r.stars) + " · " + new Date(r.updated_at).toLocaleDateString()),
      r.note && h("span", {}, r.note),
      h("button", { class: "sm dn", onclick: () => confirm("Delete this review?") && act(sb.from("ratings").delete().eq("map", r.map).eq("device", r.device)) }, "Delete"))),
    !R.length && h("p", { class: "mu" }, "No reviews yet.")];
  const maps = () => {
    const list = h("div", { class: "db" });
    const views = k => (S.pages || {})["map:" + k] || 0;
    const row = (title, k, info, ...btns) => h("div", { class: "it" }, h("b", {}, title), h("small", {}, `${info} · ${views(k)} views in ${range} days · ${score(k)}`), h("div", { class: "tabs" }, btns));
    const open = k => { const i = DATA.findIndex(d => keyOf(d) === k); i < 0 ? alert("Publish this map first, then reload to open it.") : location.hash = "#/s/" + i; };
    const fill = () => {
      const match = t => t.toLowerCase().includes(find.toLowerCase());
      list.replaceChildren(...M.filter(x => match(x.title + " " + x.subject)).map(x => {
        const k = "k:" + x.id, live = x.status === "approved";
        return row(x.title, k, (live ? "Published" : x.status === "pending" ? "Waiting for review" : "Draft") + (x.pending_revision?.state === "pending" ? ", changes waiting" : ""),
          chip("Open", false, () => open(k)), chip("Edit", false, () => location.hash = "#/mine"),
          chip(live ? "Unpublish" : "Publish", false, () => confirm((live ? "Hide “" : "Publish “") + x.title + "”?") && act(sb.from("community_maps").update({ status: live ? "draft" : "approved" }).eq("id", x.id))),
          h("button", { class: "sm dn", onclick: () => confirm("Delete “" + x.title + "” for good?") && act(sb.from("community_maps").delete().eq("id", x.id)) }, "Delete"));
      }), ...DATA.filter(d => !d.key && match(d.tree.t)).map(d => row(d.tree.t, keyOf(d), "Built-in", chip("Open", false, () => open(keyOf(d))))));
    };
    fill();
    return [h("input", { placeholder: "Search maps", value: find, oninput: e => { find = e.target.value; fill(); } }),
      h("a", { class: "ch", href: "#/mine" }, "Review submitted changes"), list];
  };
  page("Dashboard", h("div", { class: "db" },
    h("div", { class: "tabs" }, ["Visitors", "Reviews", "Maps"].map(t => chip(t, tab === t, () => { tab = t; dash(); }))),
    (tab === "Visitors" ? visitors : tab === "Reviews" ? reviews : maps)().flat()));
}

const prevRoute = route;
removeEventListener("hashchange", prevRoute);
route = () => location.hash === "#/dash" ? dash() : prevRoute();
addEventListener("hashchange", route);
// The admin page can be drawn before this file loads, and redraws after sign-in, so watch for it.
let checking = false;
const addButton = async () => {
  if (checking || location.hash !== "#/admin" || $("#dbl") || !$("#app .card")) return;
  checking = true;
  const u = await me().catch(() => null), card = $("#app .card");
  if (u?.admin && card && location.hash === "#/admin" && !$("#dbl")) card.querySelector("h2").after(h("a", { id: "dbl", href: "#/dash", style: "display:block;text-align:center;margin:12px 0;padding:14px;border-radius:99px;background:var(--pk);color:#fff;font-weight:700;text-decoration:none" }, "📊 Open dashboard"));
  checking = false;
};
new MutationObserver(addButton).observe(app, { childList: true, subtree: true });
addButton();
if (location.hash === "#/dash") route();
})();
