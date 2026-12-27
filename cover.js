// Map pictures: curved covers on the map cards, and a picture picker on the create screen.
(() => {
const CLOUD = "rpcynvph", PRESET = "fragments preset name";
const css = document.createElement("style");
css.textContent = `
.tiles{align-items:start}
.tile .th{height:auto!important;aspect-ratio:4/5;margin:-10px 4px 12px!important;border-radius:0 0 999px 999px!important;overflow:hidden;position:relative;box-shadow:0 12px 20px rgba(20,10,40,.28)}
html body .tile .th.ph{background:linear-gradient(#2b1020,#a43f68)!important}
html.mb body .tile .th.ph{background:linear-gradient(#050a38,#2454C7)!important}
.th.ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.th.ph img.cut{object-fit:contain;object-position:bottom;inset:8% 6% 4%;width:88%;height:88%;filter:drop-shadow(0 8px 10px rgba(0,0,0,.45))}
.cvp{display:flex;flex-wrap:wrap;align-items:center;gap:14px;margin-top:12px}
.cvp>div:nth-child(2){flex:1;min-width:140px}
.cvt{width:100%;display:flex;flex-wrap:wrap;align-items:center;gap:8px}.cvt[hidden]{display:none}.cvt label{flex:1 0 100%;display:flex;gap:8px;align-items:center}.cvt input{flex:1;accent-color:var(--pk)}
.vp-cv{position:relative;overflow:hidden;isolation:isolate}
.vp-cv img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}
.vp-cv img.cut{object-fit:contain;object-position:bottom}
.th.ph img.fit,.vp-cv img.fit{object-fit:contain;object-position:center}
.vp-cv.has::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(transparent 30%,rgba(5,8,30,.8))}
.vp-cv.has .st{visibility:hidden}
.cvp .pv{width:130px;cursor:grab;touch-action:none;aspect-ratio:4/5;flex:none;border-radius:0 0 999px 999px;overflow:hidden;position:relative;background:linear-gradient(#141428,#3b3b66)}`;
document.head.append(css);

// Edits are kept after "#" in the picture's address; the original upload is never changed.
const parts = url => { const [src, q = ""] = url.split("#"); return { src, q: new URLSearchParams(q) }; };
const place = (img, q) => {
  const num = (k, d) => Number(q.get(k)) || d, z = num("z", 1);
  img.style.transform = `translate(${num("x", 0)}%,${num("y", 0)}%) scale(${q.has("fx") ? -z : z},${z}) rotate(${num("r", 0)}deg)`;
};
// The whole picture is shown, never cropped on its own. Pictures you already moved or zoomed stay as you left them.
const whole = q => q.has("fit") || ![..."zxy"].some(k => q.has(k));
const picture = url => {
  const { src, q } = parts(url);
  const img = h("img", { src: src.replace("/image/upload/", "/image/upload/c_limit,w_900,f_auto,q_auto/"), alt: "", draggable: "false", class: q.has("cut") ? "cut" : whole(q) ? "fit" : "" });
  place(img, q);
  return img;
};

async function seeThrough(file) {
  const img = await createImageBitmap(file), c = h("canvas", { width: 40, height: 40 }), g = c.getContext("2d");
  g.drawImage(img, 0, 0, 40, 40);
  const px = g.getImageData(0, 0, 40, 40).data;
  let clear = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i] < 40) clear++;
  return clear > 80; // more than 5% of the picture is empty
}

function picker(D) {
  const pv = h("div", { class: "pv th ph" }), msg = h("small", { class: "mu" });
  const input = h("input", { type: "file", accept: "image/png,image/jpeg,image/webp", style: "display:none" });
  const add = h("button", { class: "sm", onclick: () => input.click() });
  const remove = h("button", { class: "sm dn", onclick: () => { D.img = undefined; show(); } }, "remove");
  // ---- editing tools: drag to move, slider to zoom, flip, rotate, reset ----
  const zoom = h("input", { type: "range", min: "0.5", max: "4", step: "0.05", "aria-label": "Zoom" });
  const change = fn => {
    if (!D.img) return;
    const { src, q } = parts(D.img);
    if (whole(q)) q.set("fit", 1);
    fn(q);
    D.img = src + "#" + q;
    const img = pv.querySelector("img");
    if (img) place(img, q);
  };
  zoom.oninput = () => change(q => q.set("z", zoom.value));
  const tool = (text, fn) => h("button", { class: "sm", type: "button", onclick: () => change(fn) }, text);
  const tools = h("div", { class: "cvt" }, h("label", {}, "Zoom ", zoom),
    tool("⇋ flip", q => q.has("fx") ? q.delete("fx") : q.set("fx", 1)),
    tool("⟳ rotate", q => q.set("r", (Number(q.get("r")) + 90) % 360)),
    tool("reset", q => { ["z", "x", "y", "r", "fx"].forEach(k => q.delete(k)); zoom.value = 1; }),
    h("small", { class: "mu" }, "Drag the picture to move it."));
  let from = null;
  pv.onpointerdown = e => { from = [e.clientX, e.clientY]; pv.setPointerCapture(e.pointerId); };
  pv.onpointerup = pv.onpointercancel = () => from = null;
  pv.onpointermove = e => {
    if (!from) return;
    const dx = (e.clientX - from[0]) / pv.clientWidth * 100, dy = (e.clientY - from[1]) / pv.clientHeight * 100;
    from = [e.clientX, e.clientY];
    change(q => [["x", dx], ["y", dy]].forEach(([k, v]) => q.set(k, Math.max(-100, Math.min(100, (Number(q.get(k)) || 0) + v)).toFixed(1))));
  };
  const show = () => {
    pv.replaceChildren(...(D.img ? [picture(D.img)] : []));
    tools.hidden = !D.img;
    zoom.value = D.img ? Number(parts(D.img).q.get("z")) || 1 : 1;
    add.textContent = D.img ? "🖼 change picture" : "🖼 add map picture";
    remove.hidden = !D.img;
    msg.textContent = "JPG, PNG or WebP, up to 10 MB. Pictures with no background work too.";
  };
  input.onchange = async () => {
    const f = input.files[0]; input.value = "";
    if (!f) return;
    if (f.size > 10 * 1048576) return alert("Pictures can be up to 10 MB.");
    const lock = on => $$("#app .cr .row button").forEach(b => b.disabled = on);
    lock(true); add.disabled = true; msg.textContent = "Uploading picture…";
    try {
      const cut = await seeThrough(f), body = new FormData();
      body.append("file", f);
      body.append("upload_preset", PRESET);
      const r = await (await fetch("https://api.cloudinary.com/v1_1/" + CLOUD + "/image/upload", { method: "POST", body })).json();
      if (!r.secure_url) throw new Error(r.error ? r.error.message : "upload refused");
      D.img = r.secure_url + (cut ? "#cut=1" : "#fit=1");
      show();
    } catch (e) { msg.textContent = "Picture upload failed: " + e.message; }
    lock(false); add.disabled = false;
  };
  show();
  return h("div", { class: "cvp" }, pv, h("div", {}, add, " ", remove, h("br"), msg, input), tools);
}

function dress() {
  $$("#app a.tile").forEach(a => {
    const m = a.getAttribute("href").match(/^#\/s\/(\d+)/), url = m && DATA[+m[1]]?.tree.img, th = a.querySelector(".th");
    if (!url || !th || th.classList.contains("ph")) return;
    th.classList.add("ph");
    th.replaceChildren(picture(url));
  });
  // the same picture inside the audio player's shape
  $$("#app .vp-cv").forEach(cv => {
    const url = DATA[+cv.dataset.map]?.tree.img || "";
    if ((cv.dataset.img || "") === url) return;
    cv.dataset.img = url;
    cv.querySelector("img")?.remove();
    cv.classList.toggle("has", !!url);
    if (url) cv.prepend(picture(url));
  });
  const ol = $("#app .cr .ol");
  if (ol && DRAFT && !$("#app .cvp")) ol.before(picker(DRAFT));
}
new MutationObserver(dress).observe(app, { childList: true, subtree: true });
dress();
})();
