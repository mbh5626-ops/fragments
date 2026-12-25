// Fragments database connection (public publishable key; security is enforced by database policies).
window.FRAGMENTS_CONFIG = { url: "https://bfjaqnminxfgjscuvqxd.supabase.co", key: "sb_publishable_aldpuZKXmQGWk7TmI7qGCw_pZh5nAAj" };
// Loads the add-ons (accounts, drafts, dark mode, PDF viewer, fire highlight, themes) after the page script has run.
// Draw the page behind the phone's bottom gesture bar, so it takes the color of the current theme.
(() => { const v = document.querySelector('meta[name="viewport"]'); if (v && !v.content.includes("viewport-fit")) v.content += ", viewport-fit=cover";
  const s = document.createElement("style"); s.textContent = "body{padding-top:env(safe-area-inset-top,0px)}"; document.head.appendChild(s); })();
addEventListener("DOMContentLoaded", () => {
  // sb.storage is new on every read, which silently dropped the add-ons changes (so files never reached R2). Keep one copy.
  if (typeof sb !== "undefined" && sb) { const storage = sb.storage; Object.defineProperty(sb, "storage", { value: storage }); }
  const add = (key, value) => {
    const s = document.createElement("script");
    s[key] = value;
    s.async = false;
    document.head.appendChild(s);
  };
  ["features.js?v=12", "r2.js?v=2", "chat.js?v=2", "fire.js?v=3", "theme.js?v=4", "theme-fixes.js?v=4", "voice.js?v=3", "cover.js?v=2", "qtitles.js?v=1", "navfx.js?v=3", "multifile.js?v=1"].forEach(src => add("src", src));
});
