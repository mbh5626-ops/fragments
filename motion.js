// Page motion: cards open like book covers and content rises in. Switches itself off on weak devices.
(() => {
const app = document.getElementById("app");
if (!app || !app.animate) return;
const KEY = "fr-motion";
let saved; try { saved = localStorage.getItem(KEY); } catch (e) {}
const weak = matchMedia("(prefers-reduced-motion: reduce)").matches ||
  (navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 4 ||
  !!(navigator.connection && navigator.connection.saveData);
let on = saved ? saved === "on" : !weak;

const css = document.createElement("style");
css.textContent = `
html.calm *,html.calm *::before,html.calm *::after{animation-duration:.001s!important;animation-delay:0s!important;animation-iteration-count:1!important;transition:none!important;scroll-behavior:auto!important}
html:not(.calm) #app .card{transition:scale .2s}
html:not(.calm) #app .card:active{scale:.98}
#motionbtn{display:block;margin:20px auto 40px;flex:none;align-self:center;grid-column:1/-1;border:0;border-radius:999px;padding:12px 20px;font:inherit;font-weight:700;background:var(--pl,#f7e1e8);color:inherit;cursor:pointer}
`;
document.head.appendChild(css);

const btn = document.createElement("button");
btn.id = "motionbtn";
const home = () => ["", "#", "#/"].includes(location.hash);
// The page scrolls inside #app, so the button has to be its last item on the homepage.
const place = () => {
  if (!home()) return btn.remove();
  if (app.lastElementChild !== btn) app.append(btn);
};
new MutationObserver(place).observe(app, { childList: true });
const paint = () => {
  document.documentElement.classList.toggle("calm", !on);
  btn.textContent = on ? "⏸ Stop animations" : "▶ Play animations";
  place();
};

const play = () => {
  if (!on || document.hidden) return;
  const items = app.querySelectorAll(".card, .bento > *");
  let n = 0;
  items.forEach(el => {
    if (el.parentElement.closest(".card")) return;
    const r = el.getBoundingClientRect();
    if (r.top > innerHeight || r.bottom < 0 || n > 7) return;
    const book = el.parentElement.classList.contains("bento") && n % 2 === 0;
    el.animate(book
      ? [{ opacity: 0, transform: "perspective(900px) rotateY(-35deg) translateX(30px)" }, { opacity: 1, transform: "perspective(900px) rotateY(0deg)" }]
      : [{ opacity: 0, transform: "translateY(36px) scale(.96)" }, { opacity: 1, transform: "none" }],
      { duration: 520, delay: n++ * 80, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
  });
};

btn.onclick = () => {
  on = !on;
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch (e) {}
  paint(); play();
};
addEventListener("hashchange", () => { paint(); setTimeout(play, 80); });
paint(); setTimeout(play, 300);
})();
