// Fragments database connection (public publishable key; security is enforced by database policies).
window.FRAGMENTS_CONFIG = { url: "https://bfjaqnminxfgjscuvqxd.supabase.co", key: "sb_publishable_aldpuZKXmQGWk7TmI7qGCw_pZh5nAAj" };
// Loads the add-on (accounts, drafts, dark mode, PDF viewer) after the page script has run.
addEventListener("DOMContentLoaded", () => {
  const s = document.createElement("script");
  s.src = "features.js?v=8";
  document.head.appendChild(s);
});
