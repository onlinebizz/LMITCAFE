/* Quick edits: click anything on the sheet to edit it in place, plus one click
   tools for the whole menu. Loaded after app.js and uses its state. */

const quick = { kind: null, ci: -1, ii: -1, page: null };

const money = (v) => Math.max(0, Math.round(Number(v) * 100) / 100);
const hasPrice = (it) => it.price !== "" && it.price !== null && it.price !== undefined;

function refreshContent() {
  renderCatsEditor();
  renderItemsEditor();
  renderCanvas();
}

/* ---------------- the floating bar ---------------- */

function qItemHTML(it, ci, ii) {
  const tag = TAGS[it.tag] ? TAGS[it.tag].en : "No label";
  const list = CATEGORIES[ci].items;
  const duo = state.menuFormat === "duo";
  const hasPhoto = duo && isDesserts(CATEGORIES[ci]) && itemPhoto(it);
  const options = (labels, current) => Object.entries(labels).map(([value, label]) =>
    `<option value="${value}"${value === current ? " selected" : ""}>${label}</option>`).join("");
  const photoFields = hasPhoto ? `<div class="qbar__row qbar__row--wrap">
      <button class="qbar__b" data-q="photoVisibility">${it.photoHidden ? "Show photo" : "Hide photo"}</button>
      <button class="qbar__b" data-q="resetPhoto">Reset photo</button>
    </div>${it.photoHidden ? "" : `<div class="qbar__fields qbar__fields--photo">
      <label>Photo framing<select class="qbar__in" data-qf="photoFrame">${options(PHOTO_FRAME, it.photoFrame || "inherit")}</select></label>
      <label>Crop focus<select class="qbar__in" data-qf="photoFocus" title="Where to anchor the photo when using Fill frame">${options(PHOTO_FOCUS, it.photoFocus || "center")}</select></label>
    </div>`}` : "";
  return `<div class="qbar__head"><span>${esc(CATEGORIES[ci].en)}</span><button class="qbar__x" data-q="close" aria-label="Close">×</button></div>
    <div class="qbar__fields">
      <input class="qbar__in" data-qf="en" value="${esc(it.en)}" placeholder="Name" aria-label="Name">
      <input class="qbar__in qbar__in--ar" data-qf="ar" value="${esc(it.ar)}" placeholder="الاسم" dir="rtl" aria-label="Arabic name">
    </div>
    <div class="qbar__row">
      <button class="qbar__b" data-q="price" data-step="-1" aria-label="Price down one">−1</button>
      <input class="qbar__in qbar__in--p" data-qf="price" value="${hasPrice(it) ? esc(it.price) : ""}" inputmode="decimal" aria-label="Price">
      <button class="qbar__b" data-q="price" data-step="1" aria-label="Price up one">+1</button>
      <button class="qbar__b" data-q="price" data-step="5" aria-label="Price up five">+5</button>
    </div>
    ${duo ? `<div class="qbar__fields qbar__fields--descriptions">
      <textarea class="qbar__in" data-qf="descEn" rows="2" maxlength="320" placeholder="Description" aria-label="English description">${esc(it.descEn ?? "")}</textarea>
      <textarea class="qbar__in qbar__in--ar" data-qf="descAr" rows="2" maxlength="320" placeholder="الوصف" dir="rtl" aria-label="Arabic description">${esc(it.descAr ?? "")}</textarea>
    </div>` : ""}
    ${photoFields}
    <div class="qbar__row qbar__row--wrap">
      <button class="qbar__b${it.tag ? " is-on" : ""}" data-q="tag">★ ${esc(tag)}</button>
      <button class="qbar__b${it.variant ? " is-on" : ""}" data-q="variant" title="Shows the name in the softer colour, for an option of the item above">Option</button>
      <button class="qbar__b" data-q="up" ${ii === 0 ? "disabled" : ""} aria-label="Move up">↑</button>
      <button class="qbar__b" data-q="down" ${ii === list.length - 1 ? "disabled" : ""} aria-label="Move down">↓</button>
      <button class="qbar__b" data-q="dup">Duplicate</button>
      <button class="qbar__b" data-q="below">+ Below</button>
      <button class="qbar__b" data-q="hide">Hide</button>
      <button class="qbar__b qbar__b--del" data-q="del">Delete</button>
    </div>`;
}

function qPageHTML(page) {
  const [en, ar] = duoTitleDefaults(page);
  const desc = state[`${page}Descriptions`];
  return `<div class="qbar__head"><span>${page === "beverages" ? "Beverages" : "Desserts"} page</span><button class="qbar__x" data-q="close" aria-label="Close">×</button></div>
    <div class="qbar__fields">
      <input class="qbar__in" data-qf="pageTitleEn" value="${esc(state[`${page}TitleEn`] || en)}" maxlength="60" aria-label="English page title">
      <input class="qbar__in qbar__in--ar" data-qf="pageTitleAr" value="${esc(state[`${page}TitleAr`] || ar)}" maxlength="60" dir="rtl" aria-label="Arabic page title">
    </div>
    <div class="qbar__row qbar__row--wrap">
      <button class="qbar__b${desc ? " is-on" : ""}" data-q="toggle" data-key="${page}Descriptions" aria-pressed="${desc}">Show descriptions</button>
      <button class="qbar__b" data-q="resetPageTitles">Reset headings</button>
    </div>`;
}

function qCatHTML(cat, ci) {
  return `<div class="qbar__head"><span>Category</span><button class="qbar__x" data-q="close" aria-label="Close">×</button></div>
    <div class="qbar__fields">
      <input class="qbar__in" data-qf="cen" value="${esc(cat.en)}" placeholder="Category" aria-label="Category name">
      <input class="qbar__in qbar__in--ar" data-qf="car" value="${esc(cat.ar)}" placeholder="القسم" dir="rtl" aria-label="Arabic category name">
    </div>
    <div class="qbar__row qbar__row--wrap">
      <button class="qbar__b" data-q="sortName">Sort A to Z</button>
      <button class="qbar__b" data-q="sortPrice">Sort by price</button>
      <button class="qbar__b" data-q="catUp" ${ci === 0 ? "disabled" : ""}>Move earlier</button>
      <button class="qbar__b" data-q="catDown" ${ci === CATEGORIES.length - 1 ? "disabled" : ""}>Move later</button>
      <button class="qbar__b" data-q="catAdd">+ Item</button>
      <button class="qbar__b" data-q="catPlus">All +1</button>
      <button class="qbar__b" data-q="catMinus">All −1</button>
      <button class="qbar__b" data-q="catHide">Hide category</button>
    </div>`;
}

function qTopHTML() {
  return `<div class="qbar__head"><span>Masthead</span><button class="qbar__x" data-q="close" aria-label="Close">×</button></div>
    <div class="qbar__fields qbar__fields--one">
      <input class="qbar__in" data-qf="tagline" value="${esc(state.taglineText || TAGLINE)}" placeholder="Tagline" aria-label="Tagline">
    </div>
    <div class="qbar__row qbar__row--wrap">
      <button class="qbar__b${state.tagline ? " is-on" : ""}" data-q="toggle" data-key="tagline">Tagline</button>
      <button class="qbar__b${state.head === "center" ? " is-on" : ""}" data-q="center">Centred</button>
      <button class="qbar__b" data-q="logo">Logo ${esc({ s: "small", m: "standard", l: "large" }[state.logo])}</button>
      <button class="qbar__b${state.frame !== "none" ? " is-on" : ""}" data-q="frame">Border ${esc(state.frame === "none" ? "off" : state.frame)}</button>
    </div>`;
}

function qFootHTML() {
  return `<div class="qbar__head"><span>Foot of the page</span><button class="qbar__x" data-q="close" aria-label="Close">×</button></div>
    <div class="qbar__fields">
      <input class="qbar__in" data-qf="noteEn" value="${esc(BRAND.noteEn || "")}" placeholder="Note, e.g. Prices include VAT" aria-label="Note">
      <input class="qbar__in qbar__in--ar" data-qf="noteAr" value="${esc(BRAND.noteAr || "")}" placeholder="ملاحظة" dir="rtl" aria-label="Arabic note">
    </div>
    <div class="qbar__row qbar__row--wrap">
      <button class="qbar__b" data-q="vat">VAT note</button>
      <button class="qbar__b${state.noteOn ? " is-on" : ""}" data-q="toggle" data-key="noteOn">Note</button>
      <button class="qbar__b${state.showPlace ? " is-on" : ""}" data-q="toggle" data-key="showPlace">Address</button>
      <button class="qbar__b${state.socialIG ? " is-on" : ""}" data-q="toggle" data-key="socialIG">Instagram</button>
      <button class="qbar__b${state.socialTT ? " is-on" : ""}" data-q="toggle" data-key="socialTT">TikTok</button>
      <button class="qbar__b${state.qr ? " is-on" : ""}" data-q="toggle" data-key="qr">QR code</button>
      <button class="qbar__b${state.showHours ? " is-on" : ""}" data-q="toggle" data-key="showHours">Hours</button>
    </div>`;
}

const QR_LABEL = {
  qrLook: { square: "squares", soft: "soft", dots: "dots" },
  qrSize: { s: "small", m: "medium", l: "large" },
  qrColor: { ink: "ink", eyes: "accent corners", accent: "accent" },
  qrPos: { start: "start", mid: "middle", end: "end" }
};

function qQrHTML() {
  const cyc = (key, title) =>
    `<button class="qbar__b" data-q="cycle" data-key="${key}" data-vals="${Object.keys(QR_LABEL[key]).join(",")}">${title} ${esc(QR_LABEL[key][state[key]] || "")}</button>`;
  return `<div class="qbar__head"><span>QR code</span><button class="qbar__x" data-q="close" aria-label="Close">×</button></div>
    <div class="qbar__fields qbar__fields--one">
      <input class="qbar__in" data-qf="qrUrl" value="${esc(BRAND.qrUrl || "")}" placeholder="Link" aria-label="QR link" dir="ltr">
    </div>
    <div class="qbar__fields">
      <input class="qbar__in" data-qf="qrCapEn" value="${esc(BRAND.qrCapEn || "")}" placeholder="Caption" aria-label="Caption">
      <input class="qbar__in qbar__in--ar" data-qf="qrCapAr" value="${esc(BRAND.qrCapAr || "")}" placeholder="التعليق" dir="rtl" aria-label="Arabic caption">
    </div>
    <div class="qbar__row qbar__row--wrap">
      ${cyc("qrLook", "Shape")}
      ${cyc("qrColor", "Colour")}
      ${cyc("qrSize", "Size")}
      ${cyc("qrPos", "Place")}
      <button class="qbar__b${state.qrLogo ? " is-on" : ""}" data-q="toggle" data-key="qrLogo">Centre mark</button>
      <button class="qbar__b${state.qrCap ? " is-on" : ""}" data-q="toggle" data-key="qrCap">Caption</button>
      <button class="qbar__b" data-q="toggle" data-key="qr">Remove</button>
    </div>`;
}

function targetEl() {
  const c = byId("canvas");
  if (quick.kind === "item") return c.querySelector(`.s-item[data-ci="${quick.ci}"][data-ii="${quick.ii}"]`);
  if (quick.kind === "cat") return c.querySelector(`.s-cat[data-ci="${quick.ci}"] .s-cat-head`);
  if (quick.kind === "top") return c.querySelector(".s-top");
  if (quick.kind === "foot") return c.querySelector(".s-foot") || c.querySelector(".s-note");
  if (quick.kind === "qr") return c.querySelector(".s-qr");
  if (quick.kind === "page") return c.querySelector(`.sheet[data-duo="${quick.page}"] .s-duo-title`);
  return null;
}

function placeBar() {
  const bar = byId("qbar");
  if (bar.hidden) return;
  byId("canvas").querySelectorAll(".is-picked").forEach((e) => e.classList.remove("is-picked"));
  const el = targetEl();
  if (!el) return;
  el.classList.add("is-picked");
  const r = el.getBoundingClientRect();
  const bw = bar.offsetWidth;
  const bh = bar.offsetHeight;
  let x = Math.min(window.innerWidth - bw - 10, Math.max(10, r.left));
  let y = r.bottom + 8;
  if (y + bh > window.innerHeight - 10) y = Math.max(10, r.top - bh - 8);
  bar.style.left = `${Math.round(x)}px`;
  bar.style.top = `${Math.round(y)}px`;
}

function renderBar(focusField) {
  const bar = byId("qbar");
  let html = "";
  if (quick.kind === "item") {
    const it = (CATEGORIES[quick.ci] || { items: [] }).items[quick.ii];
    if (!it) return closeBar();
    html = qItemHTML(it, quick.ci, quick.ii);
  } else if (quick.kind === "cat") {
    const cat = CATEGORIES[quick.ci];
    if (!cat) return closeBar();
    html = qCatHTML(cat, quick.ci);
  } else if (quick.kind === "top") html = qTopHTML();
  else if (quick.kind === "foot") html = qFootHTML();
  else if (quick.kind === "qr" && state.qr) html = qQrHTML();
  else if (quick.kind === "page" && state.menuFormat === "duo") html = qPageHTML(quick.page);
  else return closeBar();
  // a way from the bar to every related setting in the panel
  const fold = { item: "cats", cat: "cats", top: "head", foot: "foot", qr: "foot", page: "layout" }[quick.kind];
  html = html.replace('<button class="qbar__x"', `<button class="qbar__more" data-q="more" data-fold="${fold}" title="Open the matching section of the panel">More options</button><button class="qbar__x"`);
  bar.innerHTML = html;
  bar.hidden = false;
  placeBar();
  if (focusField) {
    const f = bar.querySelector(`[data-qf="${focusField}"]`);
    if (f) f.focus();
  }
}

function openBar(kind, ci = -1, ii = -1, page = null) {
  Object.assign(quick, { kind, ci, ii, page });
  renderBar();
}

function closeBar() {
  byId("qbar").hidden = true;
  quick.kind = null;
  byId("canvas").querySelectorAll(".is-picked").forEach((e) => e.classList.remove("is-picked"));
}

/* After a change: redraw everything and keep the bar on the same thing. */
function afterQuick(msg) {
  refreshContent();
  renderBar();
  if (msg) toast(msg);
}

function onBarClick(e) {
  const b = e.target.closest("[data-q]");
  if (!b || b.disabled) return;
  const q = b.dataset.q;
  if (q === "close") return closeBar();
  if (q === "more") {
    closeBar();
    if (window.goToFold) window.goToFold(b.dataset.fold);
    return;
  }
  const cat = CATEGORIES[quick.ci];
  const list = cat ? cat.items : [];
  const it = list[quick.ii];

  switch (q) {
    case "resetPageTitles":
      state[`${quick.page}TitleEn`] = state[`${quick.page}TitleAr`] = "";
      return afterQuick();
    case "photoVisibility":
      it.photoHidden = !it.photoHidden;
      return afterQuick();
    case "resetPhoto":
      delete it.photoHidden;
      delete it.photoFrame;
      delete it.photoFocus;
      return afterQuick();
    case "price": {
      it.price = money((hasPrice(it) ? Number(it.price) : 0) + Number(b.dataset.step));
      return afterQuick();
    }
    case "tag":
      it.tag = TAG_ORDER[(TAG_ORDER.indexOf(it.tag || "") + 1) % TAG_ORDER.length];
      return afterQuick();
    case "variant":
      it.variant = !it.variant;
      return afterQuick();
    case "up":
    case "down": {
      const j = quick.ii + (q === "up" ? -1 : 1);
      if (j < 0 || j >= list.length) return;
      [list[quick.ii], list[j]] = [list[j], list[quick.ii]];
      quick.ii = j;
      return afterQuick();
    }
    case "dup":
      list.splice(quick.ii + 1, 0, { ...it });
      quick.ii += 1;
      return afterQuick("Duplicated. The copy is selected.");
    case "below":
      list.splice(quick.ii + 1, 0, { en: "New item", ar: "صنف جديد", price: hasPrice(it) ? it.price : "" });
      quick.ii += 1;
      refreshContent();
      renderBar("en");
      byId("qbar").querySelector('[data-qf="en"]').select();
      return toast("New item added below. Type its name.");
    case "hide":
      it.off = true;
      refreshContent();
      closeBar();
      return toast(`${it.en || "Item"} is hidden. Show it again from Content or Quick edits.`);
    case "del": {
      const [gone] = list.splice(quick.ii, 1);
      refreshContent();
      closeBar();
      return toast(`${gone.en || "Item"} deleted. Undo brings it back.`);
    }
    case "sortName":
      list.sort((a, b2) => String(a.en).localeCompare(String(b2.en)));
      return afterQuick(`${cat.en} sorted A to Z.`);
    case "sortPrice":
      list.sort((a, b2) => (hasPrice(a) ? Number(a.price) : 1e9) - (hasPrice(b2) ? Number(b2.price) : 1e9));
      return afterQuick(`${cat.en} sorted by price, lowest first.`);
    case "catUp":
    case "catDown": {
      const j = quick.ci + (q === "catUp" ? -1 : 1);
      if (j < 0 || j >= CATEGORIES.length) return;
      [CATEGORIES[quick.ci], CATEGORIES[j]] = [CATEGORIES[j], CATEGORIES[quick.ci]];
      quick.ci = j;
      return afterQuick();
    }
    case "catAdd":
      list.push({ en: "New item", ar: "صنف جديد", price: "" });
      Object.assign(quick, { kind: "item", ii: list.length - 1 });
      refreshContent();
      renderBar("en");
      byId("qbar").querySelector('[data-qf="en"]').select();
      return toast("New item added at the end. Type its name.");
    case "catPlus":
    case "catMinus":
      list.forEach((x) => {
        if (hasPrice(x)) x.price = money(Number(x.price) + (q === "catPlus" ? 1 : -1));
      });
      return afterQuick(`Every ${cat.en} price ${q === "catPlus" ? "up" : "down"} one.`);
    case "catHide":
      cat.hidden = true;
      refreshContent();
      closeBar();
      return toast(`${cat.en} is hidden. Categories in Content brings it back.`);
    case "toggle":
      state[b.dataset.key] = !state[b.dataset.key];
      syncUI();
      return renderBar();
    case "center":
      state.head = state.head === "center" ? "split" : "center";
      syncUI();
      return renderBar();
    case "logo":
      state.logo = { s: "m", m: "l", l: "s" }[state.logo] || "m";
      syncUI();
      return renderBar();
    case "frame":
      state.frame = { none: "line", line: "double", double: "corners", corners: "none" }[state.frame] || "none";
      syncUI();
      return renderBar();
    case "cycle": {
      const vals = b.dataset.vals.split(",");
      state[b.dataset.key] = vals[(vals.indexOf(String(state[b.dataset.key])) + 1) % vals.length];
      syncUI();
      return renderBar();
    }
    case "vat":
      BRAND.noteEn = "Prices include VAT";
      BRAND.noteAr = "الأسعار شاملة ضريبة القيمة المضافة";
      state.noteOn = true;
      renderSocialFields();
      syncUI();
      return renderBar();
    default:
  }
}

function onBarInput(e) {
  const f = e.target.closest("[data-qf]");
  if (!f) return;
  const k = f.dataset.qf;
  const cat = CATEGORIES[quick.ci];
  const it = cat && cat.items[quick.ii];
  if (["en", "ar", "descEn", "descAr"].includes(k)) it[k] = f.value;
  else if (k === "photoFrame" || k === "photoFocus") {
    if (f.value === "inherit" || f.value === "center") delete it[k];
    else it[k] = f.value;
  } else if (k === "pageTitleEn" || k === "pageTitleAr") {
    state[`${quick.page}${k.slice(4)}`] = f.value;
  }
  else if (k === "price") it.price = f.value.trim() === "" ? "" : Number(f.value) || 0;
  else if (k === "cen") cat.en = f.value;
  else if (k === "car") cat.ar = f.value;
  else if (k === "tagline") state.taglineText = f.value;
  else if (k === "qrUrl") BRAND.qrUrl = f.value.trim();
  else if (k === "qrCapEn" || k === "qrCapAr") {
    BRAND[k] = f.value;
    if (f.value.trim()) state.qrCap = true;
  } else if (k === "noteEn" || k === "noteAr") {
    BRAND[k] = f.value;
    if (f.value.trim()) state.noteOn = true;
    renderSocialFields();
  }
  clearTimeout(onBarInput.t);
  onBarInput.t = setTimeout(() => {
    if (k === "cen" || k === "car") renderCatsEditor();
    renderItemsEditor();
    renderCanvas();
    placeBar();
  }, 240);
}

/* ---------------- whole menu, one click ---------------- */

const pageCount = () => (buildPages().match(/<article class="sheet"/g) || []).length;

function fitOnePage() {
  if (state.menuFormat === "duo") return toast("The two-page set keeps beverages and desserts separate.");
  if (pageCount() === 1) return toast("The menu already fits one page.");
  const steps = [
    ["flow", "stack"],
    ["density", "tight"],
    ["logo", "s"],
    ["scale", "s"],
    ["arpos", "beside"],
    ["ar", "s"]
  ];
  const before = { ...state };
  const changed = [];
  for (const [k, v] of steps) {
    if (state[k] === v) continue;
    state[k] = v;
    changed.push(k);
    if (pageCount() === 1) break;
  }
  if (pageCount() === 1) {
    syncUI();
    const names = { flow: "categories follow on", density: "compact spacing", logo: "small logo", scale: "small type", arpos: "Arabic beside English", ar: "smaller Arabic" };
    toast(`Fits one page now: ${changed.map((k) => names[k]).join(", ")}. Undo reverses it.`);
  } else {
    Object.assign(state, before);
    syncUI();
    toast("The menu is too long for one page at a readable size. Try three columns or hide a category.");
  }
}

function stepText(dir) {
  const scales = ["s", "m", "l"];
  const ars = ["s", "m", "l", "xl"];
  const si = scales.indexOf(state.scale) + dir;
  const ai = ars.indexOf(state.ar) + dir;
  if (si < 0 || si >= scales.length) return toast(dir > 0 ? "Text is already at its largest." : "Text is already at its smallest.");
  state.scale = scales[si];
  state.ar = ars[Math.max(0, Math.min(ars.length - 1, ai))];
  syncUI();
  const n = (byId("canvas").children || []).length;
  toast(`Text ${dir > 0 ? "larger" : "smaller"}. ${n} page${n > 1 ? "s" : ""}.`);
}

function inkSaver() {
  Object.assign(state, { ground: "white", accent: "ink", tint: false, frame: "none" });
  if (state.catStyle === "band" || state.catStyle === "panel") state.catStyle = "caps";
  if (state.head === "banner") state.head = "split";
  if (state.chip === "solid") state.chip = "pill";
  syncUI();
  toast("Ink saver: white paper, no filled bands or coloured accents.");
}

/* paper and accent pairs chosen to read well together, light and dark */
const PAIRS = [
  ["cream", "brass"], ["cream", "forest"], ["cream", "clay"], ["cream", "teal"], ["cream", "navy"],
  ["white", "navy"], ["white", "teal"], ["white", "rose"], ["white", "forest"],
  ["sand", "clay"], ["sand", "olive"], ["sand", "forest"],
  ["blush", "rose"], ["blush", "plum"], ["sage", "olive"], ["sage", "forest"], ["sage", "teal"],
  ["stone", "ink"], ["stone", "teal"], ["stone", "clay"],
  ["dark", "brass"], ["navy", "brass"], ["navy", "teal"], ["coal", "brass"], ["coal", "clay"],
  ["plum", "rose"], ["plum", "brass"]
];

function colours() {
  const now = `${state.ground}/${state.accent}`;
  const choices = PAIRS.filter((p) => p.join("/") !== now);
  const [ground, accent] = choices[Math.floor(Math.random() * choices.length)];
  Object.assign(state, { ground, accent, tint: true });
  syncUI();
  const label = (opt, v) => document.querySelector(`.seg[data-opt="${opt}"] button[data-value="${v}"]`)?.textContent.trim() || v;
  toast(`${label("ground", ground)} paper with ${label("accent", accent)}. Press again for another, Undo goes back.`);
}

/* English and Arabic faces that share a mood: contrast, weight and width */
const FONT_PAIRS = [
  ["bodoni", "plex", "Bodoni with Plex"], ["bodoni", "markazi", "Bodoni with Markazi"],
  ["marcellus", "amiri", "Marcellus with Amiri"], ["marcellus", "messiri", "Marcellus with El Messiri"],
  ["cormorant", "markazi", "Cormorant with Markazi"], ["cormorant", "amiri", "Cormorant with Amiri"],
  ["playfair", "messiri", "Playfair with El Messiri"], ["playfair", "naskh", "Playfair with Naskh"],
  ["fraunces", "tajawal", "Fraunces with Tajawal"], ["fraunces", "markazi", "Fraunces with Markazi"],
  ["jost", "tajawal", "Jost with Tajawal"], ["jost", "cairo", "Jost with Cairo"],
  ["josefin", "kufi", "Josefin with Reem Kufi"], ["josefin", "tajawal", "Josefin with Tajawal"]
];

function fonts() {
  const now = `${state.latin}/${state.arfont}`;
  const choices = FONT_PAIRS.filter((p) => `${p[0]}/${p[1]}` !== now);
  const [latin, arfont, name] = choices[Math.floor(Math.random() * choices.length)];
  Object.assign(state, { latin, arfont });
  syncUI();
  toast(`${name}. Press again for another pairing, Undo goes back.`);
}

/* the structural settings, picked so they sit together */
function randomLayout() {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  return {
    catStyle: pick(["caps", "ornament", "band", "box", "number", "panel"]),
    head: pick(["split", "center", "banner"]),
    chip: pick(["none", "none", "pill", "solid"]),
    nameCase: pick(["normal", "normal", "caps"]),
    colRule: Math.random() < 0.4
  };
}

const LAYOUT_KEYS = ["catStyle", "head", "chip", "nameCase", "colRule"];
function newLayout() {
  const now = LAYOUT_KEYS.map((k) => state[k]).join("/");
  let next = randomLayout();
  for (let i = 0; i < 6 && LAYOUT_KEYS.map((k) => next[k]).join("/") === now; i++) next = randomLayout();
  Object.assign(state, next);
  syncUI();
  const names = { split: "logo left", center: "centred", banner: "banner" };
  toast(`New layout: ${names[state.head]} masthead, ${{ caps: "capital", ornament: "ornament", band: "band", box: "framed", number: "numbered", panel: "panel" }[state.catStyle]} titles. Press again for another, Undo goes back.`);
}

function surprise() {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const base = pick(PRESETS);
  Object.assign(state, lookOf(base.id), {
    preset: base.id,
    ...(() => {
      const [ground, accent] = pick(PAIRS);
      return { ground, accent };
    })(),
    ...randomLayout(),
    ...(() => {
      const [latin, arfont] = pick(FONT_PAIRS);
      return { latin, arfont };
    })(),
    leaders: Math.random() < 0.5,
    tint: Math.random() < 0.6
  });
  syncUI();
  toast(`A mix built on ${base.name}. Undo goes back, Keep in My designs saves it.`);
}

function resetLook() {
  Object.assign(state, lookOf(state.preset));
  syncUI();
  toast(`${PRESETS.find((p) => p.id === state.preset).name} is back to its starting look.`);
}

function allPrices(fn, msg) {
  let n = 0;
  CATEGORIES.forEach((c) =>
    c.items.forEach((it) => {
      if (!hasPrice(it)) return;
      const next = fn(Number(it.price));
      if (next !== Number(it.price)) n += 1;
      it.price = next;
    })
  );
  refreshContent();
  toast(n ? `${msg} ${n} price${n > 1 ? "s" : ""} changed.` : "No price needed changing.");
}

function allItems(fn, msg) {
  let n = 0;
  CATEGORIES.forEach((c) => c.items.forEach((it) => (n += fn(it) ? 1 : 0)));
  CATEGORIES.forEach((c) => {
    if (msg.cats && c.hidden) {
      c.hidden = false;
      n += 1;
    }
  });
  refreshContent();
  toast(n ? `${msg.text} (${n}).` : msg.none);
}

const QUICK = {
  fit: fitOnePage,
  bigger: () => stepText(1),
  smaller: () => stepText(-1),
  ink: inkSaver,
  swap: () => {
    state.lead = state.lead === "ar" ? "en" : "ar";
    syncUI();
    toast(state.lead === "ar" ? "Arabic now leads." : "English now leads.");
  },
  surprise,
  layout: newLayout,
  colours,
  fonts,
  resetLook,
  up5: () => allPrices((p) => Math.round(p * 1.05), "Up 5 percent, rounded to the riyal."),
  down5: () => allPrices((p) => Math.max(0, Math.round(p * 0.95)), "Down 5 percent, rounded to the riyal."),
  round: () => allPrices((p) => Math.round(p), "Rounded to the whole riyal."),
  sortPrice: () => {
    CATEGORIES.forEach((c) => c.items.sort((a, b) => (hasPrice(a) ? Number(a.price) : 1e9) - (hasPrice(b) ? Number(b.price) : 1e9)));
    refreshContent();
    toast("Every category sorted by price, lowest first.");
  },
  showAll: () =>
    allItems((it) => (it.off ? ((it.off = false), true) : false), {
      cats: true,
      text: "Everything hidden is back on the sheet",
      none: "Nothing is hidden."
    }),
  clearTags: () =>
    allItems((it) => (it.tag ? ((it.tag = ""), true) : false), {
      text: "Labels cleared",
      none: "No item has a label."
    })
};

/* ---------------- wiring ---------------- */

function wireQuick() {
  const canvas = byId("canvas");
  canvas.addEventListener("click", (e) => {
    const photo = e.target.closest(".s-duo-photo");
    const title = e.target.closest(".s-duo-title");
    const item = e.target.closest(".s-duo-row")?.querySelector(".s-item[data-ci]") ||
      photo?.closest(".s-duo-card")?.querySelector(".s-item[data-ci]") || e.target.closest(".s-item[data-ci]");
    const head = e.target.closest(".s-cat-head");
    const top = e.target.closest(".s-top");
    const foot = e.target.closest(".s-foot, .s-note");
    const qr = e.target.closest(".s-qr");
    if (qr) openBar("qr");
    else if (item) openBar("item", +item.dataset.ci, +item.dataset.ii);
    else if (title) openBar("page", -1, -1, title.closest(".sheet").dataset.duo);
    else if (head) openBar("cat", +head.closest(".s-cat").dataset.ci);
    else if (top) openBar("top");
    else if (foot) openBar("foot");
    else closeBar();
  });
  canvas.addEventListener("keydown", (e) => {
    if (!e.target.matches(".s-duo-title, .s-duo-photo") || !["Enter", " "].includes(e.key)) return;
    e.preventDefault();
    e.target.click();
    byId("qbar").querySelector("input")?.focus();
  });

  const bar = byId("qbar");
  bar.addEventListener("click", onBarClick);
  bar.addEventListener("input", onBarInput);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !bar.hidden) closeBar();
  });
  document.addEventListener("pointerdown", (e) => {
    if (!bar.hidden && !bar.contains(e.target) && !canvas.contains(e.target)) closeBar();
  });
  byId("canvas").closest(".stage__scroll").addEventListener("scroll", placeBar, { passive: true });
  window.addEventListener("resize", placeBar);

  document.querySelectorAll("[data-quick]").forEach((b) =>
    b.addEventListener("click", () => {
      closeBar();
      QUICK[b.dataset.quick]();
    })
  );
}

wireQuick();
