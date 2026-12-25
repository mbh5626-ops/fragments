// Locked fragments: a locked title opens after every earlier (non-optional) fragment is collected.
(() => {
const svg = open => '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="3.5"/><path d="' + (open ? "M8 10.5V7.5a4 4 0 017.7-1.5" : "M8 10.5V7.5a4 4 0 018 0v3") + '"/><path d="M12 14.5v2"/></svg>';
const icon = (el, open, text) => { el.innerHTML = svg(open); el.append(text); };
const MASK = 'url("data:image/svg+xml,' + encodeURIComponent(svg(false).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ').replace("currentColor", "#000")) + '") center/contain no-repeat';

const css = document.createElement("style");
css.textContent = `
.n.locked::after{content:"";position:absolute;right:9px;bottom:7px;width:15px;height:15px;background:var(--pk);-webkit-mask:${MASK};mask:${MASK}}
.n.locked.done::after,.n.locked.rt::after{background:currentColor}
.frbtn,.ch[data-lock]{display:inline-flex;align-items:center;gap:5px}
.frbtn[aria-pressed=true]{background:var(--pk);color:var(--bg)}
#panel.frlk>:not(.row:first-child):not(h3):not(h3+div):not(.frmsg){display:none!important}
.frmsg{display:none}#panel.frlk>.frmsg{display:block}`;
document.head.append(css);

const base = cleanNode;
cleanNode = (n, dp, cnt) => {
  const o = base(n, dp, cnt);
  if (n && n.lk) o.lk = 1;
  return o;
};

// A lock on a title also covers everything inside it.
const gate = n => { let g = null; for (let q = n; q; q = q.par) if (q.lk) g = q; return g; };
const oldView = view;
view = d => {
  if (!d.frLock) {
    const before = d.lk;
    d.frLock = true;
    d.lk = n => {
      if (before(n)) return true;
      const g = gate(n);
      if (!g) return false;
      const at = d.nodes.indexOf(g);
      return d.fr.some(f => !f.o && d.nodes.indexOf(f) < at && S.st[f.id] !== "done");
    };
  }
  oldView(d);
};

// prep() rebuilds d.lk, so the flag has to be cleared when maps are reloaded.
(async () => {
  if (typeof sb === "undefined" || !sb) return;
  const r = await sb.from("community_maps").select("*").eq("status", "approved");
  let changed = false;
  (r.data || []).forEach(x => {
    const d = DATA.find(z => z.key === x.id);
    if (d && JSON.stringify(x.tree).includes('"lk"')) {
      Object.assign(d, mapToData(x));
      prep(d, d.i);
      d.frLock = false;
      changed = true;
    }
  });
  if (changed && !/^#\/(create|admin|preview|mine)/.test(location.hash)) route();
})();

function decorate(els, list) {
  list.forEach((n, i) => {
    const w = els[i];
    if (!w) return;
    const acts = w.firstElementChild.querySelector(".acts");
    if (!acts.querySelector(".frbtn")) {
      const b = h("button", { class: "sm frbtn", type: "button" });
      const label = () => { icon(b, !n.lk, n.lk ? "Locked" : "Lock"); b.setAttribute("aria-pressed", !!n.lk); };
      b.onclick = () => { n.lk = n.lk ? 0 : 1; label(); };
      label();
      acts.prepend(b);
    }
    if (n.c.length && w.children[1]) decorate(w.children[1].children, n.c);
  });
}

new MutationObserver(() => {
  const ol = $("#app .ol");
  if (ol && DRAFT) decorate(ol.children, DRAFT.root);
  const p = $("#panel");
  if (!p) return;
  p.querySelectorAll("span.ch").forEach(c => {
    if (c.textContent === "🔒 locked") { c.dataset.lock = 1; icon(c, false, "Locked"); }
  });
  const locked = !!p.querySelector("[data-lock]");
  p.classList.toggle("frlk", locked);
  if (locked && !p.querySelector(".frmsg"))
    p.append(h("p", { class: "frmsg mu" }, "Collect all the fragments before this one to unlock it."));
}).observe(app, { childList: true, subtree: true });
})();
