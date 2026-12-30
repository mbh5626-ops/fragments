// Fragments database connection (public publishable key; security is enforced by database policies).
window.FRAGMENTS_CONFIG = { url: "https://bfjaqnminxfgjscuvqxd.supabase.co", key: "sb_publishable_aldpuZKXmQGWk7TmI7qGCw_pZh5nAAj" };
// Loads the add-ons (accounts, drafts, dark mode, PDF viewer, fire highlight, themes) after the page script has run.
addEventListener("DOMContentLoaded", () => {
  // sb.storage is new on every read, which silently dropped the add-ons changes (so files never reached R2). Keep one copy.
  if (typeof sb !== "undefined" && sb) { const storage = sb.storage; Object.defineProperty(sb, "storage", { value: storage }); }
  const add = (key, value) => {
    const s = document.createElement("script");
    s[key] = value;
    s.async = false;
    document.head.appendChild(s);
  };
  // features.js runs with the files-per-map limit raised from 30 to 100.
  // It is read without waiting, so it still runs first and only once.
  try {
    const r = new XMLHttpRequest();
    r.open("GET", "features.js?v=11", false);
    r.send();
    if (r.status !== 200) throw new Error("features.js " + r.status);
    // data.js loads features.js again unless it sees a script tag with this name (this one does not run).
    const mark = document.createElement("script");
    mark.type = "text/plain";
    mark.setAttribute("src", "features.js");
    document.head.appendChild(mark);
    add("textContent", r.responseText
      .replace("paths.length > 30", "paths.length > 100")
      .replace("Max 30 files per map.", "Max 100 files per map.")
      // keep the lock setting when a map is saved or edited
      .replace("if (n.d) o.d = n.d;", "if (n.d) o.d = n.d; if (n.lk) o.lk = 1;")
      .replace('d: n.d || "", open: false,', 'd: n.d || "", lk: n.lk, open: false,'));
  } catch (e) { add("src", "features.js?v=11"); }
  ["r2.js?v=2", "chat.js?v=2", "fire.js?v=3", "theme.js?v=4", "theme-fixes.js?v=4", "voice.js?v=3", "cover.js?v=3", "qtitles.js?v=1", "navfx.js?v=3", "multifile.js?v=1", "lock.js?v=2", "loading.js?v=1", "rating.js?v=1", "dashboard.js?v=3", "side.js?v=1"].forEach(src => add("src", src));
});
