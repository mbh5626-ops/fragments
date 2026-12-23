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
.cvp{display:flex;align-items:center;gap:14px;margin-top:12px}
.cvp .pv{width:84px;aspect-ratio:4/5;flex:none;border-radius:0 0 999px 999px;overflow:hidden;position:relative;background:linear-gradient(#141428,#3b3b66)}`;
document.head.append(css);

// smaller, faster copy of the uploaded picture; "#cut" marks a picture with no background
const picture = url => h("img", { src: url.replace("/image/upload/", "/image/upload/c_limit,w_600,f_auto,q_auto/"), alt: "", loading: "lazy", class: url.endsWith("#cut") ? "cut" : "" });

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
  const show = () => {
    pv.replaceChildren(...(D.img ? [picture(D.img)] : []));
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
      D.img = r.secure_url + (cut ? "#cut" : "");
      show();
    } catch (e) { msg.textContent = "Picture upload failed: " + e.message; }
    lock(false); add.disabled = false;
  };
  show();
  return h("div", { class: "cvp" }, pv, h("div", {}, add, " ", remove, h("br"), msg, input));
}

function dress() {
  $$("#app a.tile").forEach(a => {
    const m = a.getAttribute("href").match(/^#\/s\/(\d+)/), url = m && DATA[+m[1]]?.tree.img, th = a.querySelector(".th");
    if (!url || !th || th.classList.contains("ph")) return;
    th.classList.add("ph");
    th.replaceChildren(picture(url));
  });
  const ol = $("#app .cr .ol");
  if (ol && DRAFT && !$("#app .cvp")) ol.before(picker(DRAFT));
}
new MutationObserver(dress).observe(app, { childList: true, subtree: true });
dress();
})();
