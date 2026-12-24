// Fragments database connection (public publishable key; security is enforced by database policies).
window.FRAGMENTS_CONFIG = { url: "https://bfjaqnminxfgjscuvqxd.supabase.co", key: "sb_publishable_aldpuZKXmQGWk7TmI7qGCw_pZh5nAAj" };
// Loads the add-ons (accounts, drafts, dark mode, PDF viewer, fire highlight, themes) after the page script has run.
addEventListener("DOMContentLoaded", () => {
  ["features.js?v=11", "r2.js?v=2", "chat.js?v=1", "fire.js?v=3", "theme.js?v=4", "theme-fixes.js?v=4", "voice.js?v=3", "cover.js?v=2", "qtitles.js?v=1", "navfx.js?v=3"].forEach(src => {
    const s = document.createElement("script");
    s.src = src;
    s.async = false;
    document.head.appendChild(s);
  });
});
