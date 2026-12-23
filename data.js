// All maps now live in the database, so you can edit or delete them from "My maps".
const DATA=[];

// ===== Loads the extra scripts after the page has started (keep this at the bottom) =====
addEventListener("DOMContentLoaded", () => {
  ["features.js", "design.js", "quiz.js", "mobile.js", "offline.js"].forEach(src => {
    if (document.querySelector('script[src*="' + src + '"]')) return;
    const s = document.createElement("script");
    s.src = src === "design.js" ? "design.js?v=2" : src === "quiz.js" ? "quiz.js?v=5" : src === "mobile.js" ? "mobile.js?v=1" : src === "offline.js" ? "offline.js?v=3" : src; // change a number to force a refresh
    s.async = false;
    document.body.append(s);
  });
});
