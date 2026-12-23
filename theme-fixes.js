// Small fixes on top of theme.js
(() => {
const css = document.createElement("style");
css.textContent = `
body>small[style*="position:fixed"]{display:none!important}
html.mb .badge{background:#5f8dff;color:#fff}
html.dark.mb #mv{background:none}
html.dark.mb .aur{display:none}
html.dark.mb .zone{opacity:1!important}
html.dark.mb .zone b{background:#2454C7!important;color:#fff!important}
html.mb .card.hero{padding-top:36px}
html.mb #mm{filter:none}
/* voice player: the same 9:16 shape on the home page and inside the map */
html body .vp{--w:min(250px,66vw,34vh)}
html body .vp.vp-map{--w:min(210px,56vw,30vh)}
html body .vp .vp-cv{box-sizing:border-box;width:var(--w);max-width:none;height:auto;min-height:0;aspect-ratio:9/16;margin:0 auto;padding:18px 14px calc(var(--w) * .24);border-radius:0 0 999px 999px}
html body .vp svg{width:calc(var(--w) + 36px);max-width:100%;margin:calc(var(--w) * -.13) auto 0}`;
document.head.append(css);

// the small overview map is painted in pink by the page, so repaint it in blue
const P = CanvasRenderingContext2D.prototype;
["fillStyle", "strokeStyle"].forEach(k => {
  const d = Object.getOwnPropertyDescriptor(P, k);
  Object.defineProperty(P, k, { configurable: true, get: d.get, set(v) {
    const c = document.documentElement.classList;
    if (this.canvas.id === "mm" && c.contains("mb")) {
      const dark = c.contains("dark");
      v = { "#f06e9c": dark ? "#ffffff" : "#142FA8", "#f9b8cf": "#6f9bff", "#fcd9e6": dark ? "#6f8ff5" : "#7f9df0", "#a47a8c": "#2454C7" }[v] || v;
    }
    d.set.call(this, v);
  } });
});
})();
