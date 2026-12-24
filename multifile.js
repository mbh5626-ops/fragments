// Several files under one title (up to 12), the same way videos work.
(() => {
if (typeof sb === "undefined" || !sb) return;
const MAX = 12;
let busy = 0;

// The page only showed the first 3 files of a title.
const base = cleanNode;
cleanNode = (n, dp, cnt) => {
  const o = base(n, dp, cnt);
  const all = ((n && n.f) || []).filter(x => x && /^pending\/[0-9a-f-]{36}\.[a-z0-9]{2,5}$/.test(x.path || ""))
    .slice(0, MAX).map(x => ({ name: String(x.name || "file").slice(0, 80), path: x.path }));
  if (all.length > 3) o.f = [...all, ...(o.f || []).filter(x => !x.path)];
  return o;
};
(async () => {
  const r = await sb.from("community_maps").select("*").eq("status", "approved");
  let changed = false;
  (r.data || []).forEach(x => {
    const d = DATA.find(z => z.key === x.id);
    if (d) { Object.assign(d, mapToData(x)); prep(d, d.i); changed = true; }
  });
  if (changed && !/^#\/(create|admin|preview|mine)/.test(location.hash)) route();
})();

const count = n => (n.file ? 1 : 0) + (n.extra || []).filter(x => x.path).length;
const lock = on => $$("#app .cr > .row button").forEach(b => b.disabled = on);

async function addFiles(n, files) {
  const msg = $("#app .cr").lastElementChild;
  busy++; lock(true);
  const failed = [];
  for (const f of files) {
    const ext = f.name.split(".").pop().toLowerCase();
    const limit = /^(pdf|docx|pptx)$/.test(ext) ? 40 : 15;
    if (!MT[ext]) failed.push(f.name + ": this file type is not allowed");
    else if (f.size > limit * 1048576) failed.push(f.name + ": over " + limit + " MB");
    else if (count(n) >= MAX) failed.push(f.name + ": a title can hold " + MAX + " files");
    else {
      msg.textContent = "Uploading " + f.name + "… keep this page open.";
      const path = "pending/" + crypto.randomUUID() + "." + ext;
      const r = await sb.storage.from("mapfiles").upload(path, f, { contentType: MT[ext] });
      if (r.error) failed.push(f.name + ": " + r.error.message);
      else (n.extra = n.extra || []).push({ name: f.name.slice(0, 80), path });
      if (n.show) n.show();
    }
  }
  if (!--busy) lock(false);
  msg.textContent = failed.length ? failed.join(" · ") : "Files added. Now press Save draft or Publish.";
}

function decorate(els, list) {
  list.forEach((n, i) => {
    const w = els[i];
    if (!w) return;
    const rw = w.firstElementChild;
    const old = [...rw.querySelectorAll("button.sm")].find(b => b.textContent === "📎 file");
    if (old) {
      const pick = h("input", { type: "file", multiple: "", accept: ".pdf,.docx,.pptx,.txt,.png,.jpg,.jpeg", style: "display:none" });
      pick.onchange = () => {
        const files = [...pick.files];
        pick.value = "";
        if (!n.t.trim()) return alert("Write the title first, then add the files.");
        addFiles(n, files);
      };
      old.textContent = "📎 add files";
      old.onclick = () => pick.click();
      const chips = h("div", { style: "margin-top:6px" });
      n.show = () => chips.replaceChildren(...(n.extra || []).filter(x => x.path).map(x => h("button", { class: "ch", onclick: () => {
        if (!confirm("Remove " + x.name + "?")) return;
        n.extra.splice(n.extra.indexOf(x), 1);
        n.show();
      } }, "📎 " + x.name + " ✕")));
      n.show();
      rw.append(pick, chips);
    }
    if (n.c.length && w.children[1]) decorate(w.children[1].children, n.c);
  });
}
new MutationObserver(() => {
  const ol = $("#app .ol");
  if (ol && DRAFT) decorate(ol.children, DRAFT.root);
}).observe(app, { childList: true, subtree: true });
})();
