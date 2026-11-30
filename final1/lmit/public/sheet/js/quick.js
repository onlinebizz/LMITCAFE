/* Quick edits: click anything on the sheet to edit it in place, plus one click
   tools for the whole menu. Loaded after app.js and uses its state. */

const quick = { kind: null, ci: -1, ii: -1, page: 0 };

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
  const dessertFields = heritageDesignOn() ? "" : dessertPlacementFields(CATEGORIES[ci], ci, ii, `quick-${ci}-${ii}`);
  const photoPage = heritageDesignOn() ? isDesserts(CATEGORIES[ci]) : usesPhotoPages() && (isDesserts(CATEGORIES[ci]) || state.beveragePhotos);
  const photo = heritageDesignOn() && window.heritagePhotoInfo ? window.heritagePhotoInfo(it, ii) :
    { src: itemPhoto(it), hidden: it.sheetPhotoHidden, custom: it.sheetUpload };
  const photoControl = !photoPage ? "" : (photo.src
    ? `<button class="qbar__b${photo.hidden ? "" : " is-on"}" data-q="itemPhoto" aria-pressed="${!photo.hidden}">${heritageDesignOn() && !photo.hidden ? "Hide photo" : "Show photo"}</button>` : "") +
    (photo.src && !photo.hidden && isDesserts(CATEGORIES[ci]) ? `<button class="qbar__b" data-q="photoFrame">Edit photo in frame</button>` : "") +
    (window.pickItemPhoto ? `<button class="qbar__b" data-q="itemUpload">${photo.src ? "Change photo" : "Add photo"}</button>` : "") +
    (photo.custom ? `<button class="qbar__b" data-q="itemUploadClear">Original photo</button>` : "");
  return `<div class="qbar__head"><span>${esc(CATEGORIES[ci].en)}</span><button class="qbar__x" data-q="close" aria-label="Close">×</button></div>
    <div class="qbar__fields">
      <input class="qbar__in" data-qf="en" value="${esc(it.en)}" placeholder="Name" aria-label="Name">
      <input class="qbar__in qbar__in--ar" data-qf="ar" value="${esc(it.ar)}" placeholder="الاسم" dir="rtl" aria-label="Arabic name">
    </div>
    <div class="qbar__row">
      <button class="qbar__b" data-q="price" data-step="-1" aria-label="Price down one">−1</button>
      <input class="qbar__in qbar__in--p" data-qf="price" value="${hasPrice(it) ? it.price : ""}" inputmode="decimal" aria-label="Price">
      <button class="qbar__b" data-q="price" data-step="1" aria-label="Price up one">+1</button>
      <button class="qbar__b" data-q="price" data-step="5" aria-label="Price up five">+5</button>
    </div>
    <div class="qbar__fields">
      <input class="qbar__in" data-qf="descEn" value="${esc(it.descEn ?? "")}" maxlength="280" placeholder="English description" aria-label="English description">
      <input class="qbar__in qbar__in--ar" data-qf="descAr" value="${esc(it.descAr ?? "")}" maxlength="280" placeholder="الوصف" dir="rtl" aria-label="Arabic description">
    </div>
    ${dessertFields}
    <div class="qbar__row qbar__row--wrap">
      ${photoControl}
      <button class="qbar__b${it.tag ? " is-on" : ""}" data-q="tag">★ ${esc(tag)}</button>
      <button class="qbar__b${it.variant ? " is-on" : ""}" data-q="variant" title="Shows the name in the softer colour, for an option of the item above">Option</button>
      ${dessertFields ? "" : `<button class="qbar__b" data-q="up" ${ii === 0 ? "disabled" : ""} aria-label="Move up">↑</button>
      <button class="qbar__b" data-q="down" ${ii === list.length - 1 ? "disabled" : ""} aria-label="Move down">↓</button>`}
      <button class="qbar__b" data-q="dup">Duplicate</button>
      <button class="qbar__b" data-q="below">+ Below</button>
      <button class="qbar__b" data-q="hide">Hide</button>
      <button class="qbar__b qbar__b--del" data-q="del">Delete</button>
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
  const heritage = heritageDesignOn();
  return `<div class="qbar__head"><span>Masthead</span><button class="qbar__x" data-q="close" aria-label="Close">×</button></div>
    <div class="qbar__fields qbar__fields--one">
      <input class="qbar__in" data-qf="tagline" value="${esc(state.taglineText || TAGLINE)}" placeholder="Tagline" aria-label="Tagline">
    </div>
    <div class="qbar__row qbar__row--wrap">
      <button class="qbar__b${state.tagline ? " is-on" : ""}" data-q="toggle" data-key="tagline">Tagline</button>
      ${heritage ? `<label class="qbar__logo">Logo size
        <select class="qbar__in" id="quickHeritageLogo" aria-label="Logo size">
          ${[["small", "Small"], ["original", "Original"], ["large", "Big"]].map(([value, label]) => `<option value="${value}"${(state.heritage.header.logoSize || "original") === value ? " selected" : ""}>${label}</option>`).join("")}
        </select>
      </label>` : `<button class="qbar__b${state.head === "center" ? " is-on" : ""}" data-q="center">Centred</button>
      <button class="qbar__b" data-q="logo">Logo ${esc({ s: "small", m: "standard", l: "large" }[state.logo])}</button>
      <button class="qbar__b${state.frame !== "none" ? " is-on" : ""}" data-q="frame">Border ${esc(state.frame === "none" ? "off" : state.frame)}</button>`}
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
      ${heritageDesignOn() ? '<button class="qbar__b" data-q="heritageQr">Edit QR code</button>' : `<button class="qbar__b${boolValue("qr") ? " is-on" : ""}" data-q="toggle" data-key="qr">QR code</button>`}
      <button class="qbar__b${state.showHours ? " is-on" : ""}" data-q="toggle" data-key="showHours">Hours</button>
    </div>`;
}

const QR_LABEL = {
  qrLook: { square: "squares", soft: "soft", dots: "dots" },
  qrSize: { s: "small", m: "medium", l: "large" },
  qrColor: { ink: "ink", eyes: "accent corners", accent: "accent" },
  qrPos: { start: "start", mid: "middle", end: "end" }
};

const HERITAGE_QR_PAGES = { drinks: "Drinks", desserts: "Desserts" };

function openHeritageQr(page) {
  const pages = state.heritage?.pages;
  if (!heritageDesignOn() || !pages) return;
  quick.qrPage = page && pages[page] ? page : pages.drinks ? "drinks" : "desserts";
  openBar("qr");
}

function qHeritageQrHTML() {
  const q = heritageQr(state.heritage, quick.qrPage);
  const field = (key, label, extra = "") => `<label>${label}<input class="qbar__in" name="${key}" value="${esc(q[key] || "")}" ${extra}></label>`;
  const select = (key, label) => `<label>${label}<select class="qbar__in" name="${key}" aria-label="${label}">${Object.entries(QR_LABEL[key]).map(([id, name]) =>
    `<option value="${id}"${q[key] === id ? " selected" : ""}>${name}</option>`).join("")}</select></label>`;
  const toggle = (key, label) => `<label class="hs-qr-check"><input type="checkbox" name="${key}"${q[key] ? " checked" : ""}>${label}</label>`;
  return `<div class="qbar__head"><span>Edit Heritage QR code</span><button type="button" class="qbar__x" data-q="close" aria-label="Close">×</button></div>
    <form class="hs-qr-form" id="heritageQrForm">
      <div class="qbar__fields">
        <label>Menu page<select class="qbar__in" id="heritageQrPage" aria-label="Menu page">${Object.entries(HERITAGE_QR_PAGES).map(([id, name]) =>
          `<option value="${id}"${quick.qrPage === id ? " selected" : ""}${state.heritage.pages[id] ? "" : " disabled"}>${name}</option>`).join("")}</select></label>
        ${toggle("enabled", "Show QR on this page")}
      </div>
      ${field("qrUrl", "Destination link", 'type="url" inputmode="url" dir="ltr" maxlength="400"')}
      <div class="qbar__fields">
        ${field("qrCapEn", "English caption", 'maxlength="100"')}${field("qrCapAr", "Arabic caption", 'dir="rtl" maxlength="100"')}
      </div>
      <div class="qbar__fields">${select("qrLook", "Shape")}${select("qrColor", "Colour")}</div>
      <div class="qbar__fields">${select("qrSize", "Size")}${select("qrPos", "Position")}</div>
      <div class="qbar__row qbar__row--wrap">${toggle("qrCap", "Show caption")}${toggle("qrLogo", "Show LMIT centre mark")}</div>
      <div class="hs-qr-error" role="alert" hidden></div>
      <div class="qbar__row qbar__row--wrap">
        <button type="submit" class="btn btn--solid">Apply QR changes</button>
        <button type="button" class="qbar__b" data-q="heritageQrReset">Use default</button>
      </div>
    </form>`;
}

function applyHeritageQr(form) {
  const data = new FormData(form);
  const q = Object.fromEntries(data);
  for (const key of ["enabled", "qrCap", "qrLogo"]) q[key] = data.has(key);
  q.qrUrl = q.qrUrl.trim();
  if (q.enabled && (!/^https?:\/\//i.test(q.qrUrl) || !QR.svg(q.qrUrl, { look: q.qrLook, logo: q.qrLogo }))) {
    const error = form.querySelector(".hs-qr-error");
    error.hidden = false;
    error.textContent = "Enter a valid, shorter https:// or http:// link, or turn off the QR for this page.";
    form.elements.qrUrl.focus();
    return;
  }
  state.heritage.qrPages ??= {};
  state.heritage.qrPages[quick.qrPage] = q;
  renderCanvas();
  saveEdits(true);
  renderBar();
  toast(`${HERITAGE_QR_PAGES[quick.qrPage]} QR updated.`);
}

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
  if (heritageDesignOn()) {
    if (quick.kind === "item") return c.querySelector(`[data-h-item][data-ci="${quick.ci}"][data-ii="${quick.ii}"]`);
    if (quick.kind === "cat") return c.querySelector(`[data-h-cat="${quick.ci}"]`);
    if (quick.kind === "qr") {
      const code = c.querySelector(`.hp[data-page="${quick.qrPage}"] .s-qr`);
      const r = code?.getBoundingClientRect();
      return r && r.bottom > 0 && r.top < window.innerHeight ? code : byId("heritageEditTools");
    }
    const sheet = c.querySelectorAll(".hp")[quick.page] || c;
    return sheet.querySelector({ top: "[data-h-top]", foot: ".hp-footer", qr: ".s-qr" }[quick.kind] || ".hp");
  }
  if (quick.kind === "item") return c.querySelector(`.s-item[data-ci="${quick.ci}"][data-ii="${quick.ii}"]`);
  if (quick.kind === "cat") return c.querySelector(`.s-cat[data-ci="${quick.ci}"] .s-cat-head, .s-duo-title[data-ci="${quick.ci}"]`);
  const sheet = usesPhotoPages() ? c.querySelector(`[data-duo="${activeScope()}"]`) : c;
  if (quick.kind === "top") return sheet?.querySelector(".s-top");
  if (quick.kind === "foot") return sheet?.querySelector(".s-foot") || sheet?.querySelector(".s-note");
  if (quick.kind === "qr") return sheet?.querySelector(".s-qr");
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
  else if (quick.kind === "qr" && heritageDesignOn()) html = qHeritageQrHTML();
  else if (quick.kind === "qr" && boolValue("qr")) html = qQrHTML();
  else return closeBar();
  // a way from the bar to every related setting in the panel
  const fold = { item: "menu", cat: "menu", top: heritageDesignOn() ? "heritage-look" : "head", foot: "foot", qr: "foot" }[quick.kind];
  html = html.replace('<button class="qbar__x"', `<button class="qbar__more" data-q="more" data-fold="${fold}" title="Open the matching section of the panel">More options</button><button class="qbar__x"`);
  bar.innerHTML = html;
  bar.hidden = false;
  placeBar();
  if (focusField) {
    const f = bar.querySelector(`[data-qf="${focusField}"]`);
    if (f) f.focus();
  }
}

function openBar(kind, ci = -1, ii = -1) {
  Object.assign(quick, { kind, ci, ii });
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
    case "heritageQr":
      return openHeritageQr(targetEl()?.closest(".hp")?.dataset.page);
    case "heritageQrReset":
      if (state.heritage?.qrPages) delete state.heritage.qrPages[quick.qrPage];
      renderCanvas();
      saveEdits(true);
      return renderBar();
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
    case "itemPhoto":
      if (heritageDesignOn()) window.setHeritagePhotoVisible?.(it, quick.ii, window.heritagePhotoInfo?.(it, quick.ii)?.hidden);
      else it.sheetPhotoHidden = !it.sheetPhotoHidden;
      return afterQuick();
    case "photoFrame": {
      const root = byId("canvas");
      const row = root.querySelector(`.dc-row[data-ci="${quick.ci}"][data-ii="${quick.ii}"], .s-duo-card .s-item[data-ci="${quick.ci}"][data-ii="${quick.ii}"]`);
      return openPhotoFrame(row?.closest(".dc, .s-duo-card")?.querySelector("[data-photo-item]"));
    }
    case "itemUpload":
      if (window.pickItemPhoto) window.pickItemPhoto(it, afterQuick, heritageDesignOn() ? quick.ii : null);
      return;
    case "itemUploadClear":
      if (heritageDesignOn()) window.clearHeritagePhoto?.(it, quick.ii);
      else delete it.sheetUpload;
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
      setBool(b.dataset.key, !boolValue(b.dataset.key));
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
  if (["en", "ar", "descEn", "descAr"].includes(k)) {
    it[k] = f.value;
    if (heritageDesignOn() && k.startsWith("desc") && f.value.trim()) {
      setBool("itemDescriptions", true);
      syncBools();
    }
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

function fitsOnePage() {
  const html = usesPhotoPages() ? buildDuoPages(activeScope()) : buildPages();
  return (html.match(/<article class="sheet"/g) || []).length === 1 && !html.includes('data-spill="true"');
}

function fitOnePage() {
  if (fitsOnePage()) return toast("This section already fits one page.");
  const flow = activeScope() === "desserts" ? {} : { flow: "stack" };
  const compact = { density: "tight" };
  const logo = { logo: "s" };
  const names = { itemTypeSize: "compact" };
  const trials = [flow, compact, logo, { ...flow, ...compact }, { ...flow, ...compact, ...logo },
    names, { ...flow, ...compact, ...logo, ...names }, { ...flow, ...compact, ...logo, ...names, scale: "s" }];
  const labels = { flow: "continuous columns", density: "tighter spacing", logo: "smaller logo", itemTypeSize: "smaller item names", scale: "smaller text" };
  const tried = new Set();
  for (const trial of trials) {
    const changes = Object.fromEntries(Object.entries(trial).filter(([key, value]) => state[key] !== value));
    const fingerprint = JSON.stringify(changes);
    if (!Object.keys(changes).length || tried.has(fingerprint)) continue;
    tried.add(fingerprint);
    const before = Object.fromEntries(Object.keys(changes).map((key) => [key, state[key]]));
    let fits;
    try {
      Object.assign(state, changes);
      fits = fitsOnePage();
    } finally {
      Object.assign(state, before);
    }
    if (!fits) continue;
    saveEdits(true);
    Object.assign(state, changes);
    syncUI();
    saveEdits(true);
    return toast(`Fits one page: ${Object.keys(changes).map((key) => labels[key]).join(", ")}. Undo reverses it.`);
  }
  toast("Couldn’t fit this section on one page without cutting content. Your design was not changed.");
}

function measureSmartLayout() {
  const probe = byId("probe");
  const html = usesPhotoPages() ? buildDuoPages(activeScope()) : buildPages();
  probe.innerHTML = html;
  try {
    const sheets = [...probe.children];
    const count = (selector) => probe.querySelectorAll(selector).length;
    const clipped = [...probe.querySelectorAll(".s-name, .s-ar, .s-price, .s-duo-desc")].filter((el) =>
      el.getClientRects().length && el.scrollWidth > el.clientWidth + 1).length;
    return { pages: sheets.length, items: count(".s-item"), clipped, spill: count("[data-spill]"),
      shrink: Math.min(100, ...sheets.map((sheet) => Number(sheet.dataset.fit || 100))) };
  } finally {
    probe.replaceChildren();
  }
}

function smartLayout(goal) {
  const kind = activeScope();
  const initial = measureSmartLayout();
  const layouts = kind === "desserts" ? [{ dessertBalance: "on" }, { dessertLayout: "list", dessertBalance: "on" },
    { dessertLayout: "gallery", dessertBalance: "on" }] : [{ flow: "stack" }, { flow: "column" }];
  const columns = state.paper === "a4" ? (kind === "classic" ? ["2", "3"].map((cols) => ({ cols })) :
    ["auto", "2", "3", "4"].map((sectionColumns) => ({ sectionColumns }))) : [];
  const structures = [{}, ...layouts, ...columns, ...layouts.flatMap((layout) => columns.map((col) => ({ ...layout, ...col })))];
  const targets = {
    fewer: [{}, { density: "tight" }, { density: "tight", catGap: "tight" }],
    room: [{ density: "airy", catGap: "airy" }, { density: "airy" }, { density: "std", catGap: "airy" }, { density: "std" }],
    bilingual: [{ arpos: "below", translationGap: "roomy" }, { arpos: "below", translationGap: "standard" }, { arpos: "below" }]
  }[goal];
  const seen = new Map();
  const spacing = { tight: 0, std: 1, airy: 2 };
  const roomScore = (patch) => 2 * spacing[patch.density ?? state.density] + spacing[patch.catGap ?? state.catGap];
  const initialRoom = roomScore({});
  const viable = (style, structure) => {
    const edits = Object.entries({ ...structure, ...style }).filter(([key, value]) => state[key] !== value);
    const patch = Object.fromEntries(edits);
    if (goal === "room" && edits.length && roomScore(patch) <= initialRoom) return null;
    const id = JSON.stringify(edits.sort(([a], [b]) => a.localeCompare(b)));
    if (seen.has(id)) return seen.get(id);
    const previous = Object.fromEntries(edits.map(([key]) => [key, state[key]]));
    let result;
    try {
      Object.assign(state, patch);
      result = edits.length ? measureSmartLayout() : initial;
    } finally {
      Object.assign(state, previous);
    }
    const fitsGoal = result.items === initial.items && !result.spill && result.clipped <= initial.clipped &&
      result.shrink >= initial.shrink && (goal === "fewer" ? result.pages < initial.pages : result.pages <= initial.pages);
    const pick = fitsGoal ? { patch, pages: result.pages, clipped: result.clipped, edits: edits.length } : null;
    seen.set(id, pick);
    return pick;
  };
  if (goal === "fewer" && initial.pages === 1 && !initial.spill) return toast("This section already fits on one page.");
  const rank = (a, b) => a.clipped - b.clipped || a.pages - b.pages || a.edits - b.edits;
  let winner;
  for (const target of targets) {
    // Preserve the existing structure when it already serves the chosen goal.
    const direct = viable(target, {});
    if (direct && goal !== "fewer") { winner = direct; break; }
    const trial = structures.map((structure) => viable(target, structure)).filter(Boolean).sort(rank)[0];
    if (trial && (!winner || rank(trial, winner) < 0)) winner = trial;
    if (winner && (goal !== "fewer" || winner.pages === 1)) break;
  }
  if (!winner) return toast(goal === "fewer" ? "No layout saved a page without shrinking text. Nothing changed." :
    "This design needs its current spacing to fit. Nothing changed.");
  if (!winner.edits) return toast("This layout already uses those settings.");
  saveEdits(true);
  Object.assign(state, winner.patch);
  syncUI();
  saveEdits(true);
  const label = { fewer: "Fewer pages", room: "More breathing room", bilingual: "Bilingual clarity" }[goal];
  toast(`${label} applied to ${SCOPE_LABEL[kind]} · ${winner.pages} page${winner.pages === 1 ? "" : "s"}. Undo restores the layout.`);
}

function resetDessertPlacement() {
  if (activeScope() !== "desserts") return;
  const items = CATEGORIES.filter(isDesserts).flatMap((cat) => cat.items)
    .filter((it) => Object.hasOwn(it, "dessertPosition") || Object.hasOwn(it, "dessertWidth"));
  if (!items.length) return toast("All dessert products already use their default positions and widths.");
  saveEdits(true);
  items.forEach((it) => { delete it.dessertPosition; delete it.dessertWidth; });
  refreshContent();
  saveEdits(true);
  toast("Dessert positions and widths reset. Undo restores your changes.");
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
  ["dm", "noto-sans", "DM Sans with Noto Sans Arabic"], ["jost", "noto-kufi", "Jost with Noto Kufi Arabic"],
  ["baskerville", "naskh", "Libre Baskerville with Noto Naskh"],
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
  const previous = stylesBothSections()
    ? [state, profiles[activeScope() === "beverages" ? "desserts" : "beverages"]?.design || PROFILE_DEFAULTS]
    : [state];
  const [ground, accent] = pick(PAIRS.filter(([g, a]) => previous.every((p) => p.ground !== g || p.accent !== a)));
  const [latin, arfont] = pick(FONT_PAIRS.filter(([en, ar]) => previous.every((p) => p.latin !== en || p.arfont !== ar)));
  saveEdits(true);
  applyStyle({
    ...lookOf(base.id),
    preset: base.id,
    ground, accent, latin, arfont,
    ...randomLayout(),
    leaders: Math.random() < 0.5,
    tint: Math.random() < 0.6,
    approved: false
  });
  syncUI();
  saveEdits(true);
  toast(`${stylesBothSections() ? "Both sections restyled" : "New style"} using ${base.name}. Undo restores the previous look.`);
}

function resetLook() {
  Object.assign(state, lookOf(state.preset));
  syncUI();
  toast(`${PRESETS.find((p) => p.id === state.preset).name} is back to its starting look.`);
}

function allPrices(fn, msg) {
  let n = 0;
  CATEGORIES.filter(inActiveSection).forEach((c) =>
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
  const cats = CATEGORIES.filter(inActiveSection);
  cats.forEach((c) => c.items.forEach((it) => (n += fn(it) ? 1 : 0)));
  cats.forEach((c) => {
    if (msg.cats && c.hidden) {
      c.hidden = false;
      n += 1;
    }
  });
  refreshContent();
  toast(n ? `${msg.text} (${n}).` : msg.none);
}

function openDraftCheck(filter) {
  const finder = byId("findSetting");
  if (finder.value) window.goToFold("menu");
  byId("itemSearch").value = "";
  const select = byId("itemVisibility");
  select.value = filter;
  filterItemEditor();
  select.closest(".item-finder").scrollIntoView({ block: "start", behavior: "instant" });
  select.focus({ preventScroll: true });
}

function cleanDraftSpacing() {
  const normalize = (value, multiline) => multiline
    ? value.replace(/\r\n?/g, "\n").split("\n").map((line) => line.trim().replace(/[ \t]+/g, " ")).join("\n").trim()
    : value.trim().replace(/\s+/g, " ");
  const updates = [];
  CATEGORIES.filter(inActiveSection).forEach((cat) => {
    [cat, ...cat.items].forEach((entry) => {
      ["en", "ar", "descEn", "descAr"].forEach((key) => {
        if (typeof entry[key] !== "string") return;
        const value = normalize(entry[key], key.startsWith("desc"));
        if (value !== entry[key]) updates.push([entry, key, value]);
      });
    });
  });
  if (!updates.length) return toast("No extra spacing to clean in this section.");
  saveEdits(true);
  updates.forEach(([entry, key, value]) => (entry[key] = value));
  refreshContent();
  saveEdits(true);
  toast(`Cleaned spacing in ${updates.length} ${updates.length === 1 ? "field" : "fields"}. Wording and prices were kept.`);
}

function copySectionStyle() {
  if (state.menuFormat !== "duo") return;
  const source = activeScope() === "desserts" ? "beverages" : "desserts";
  const copyKeys = ["ground", "accent", "tint", "texture", "frame", "watermark", "latin", "arfont", "scale",
    "ar", "itemTypeSize", "descriptionSize", "nameCase", "nameWeight", "catStyle", "titleSize", "priceWeight", "priceSize", "chip", "rules", "ruleTone"];
  const look = profiles[source]?.design || PROFILE_DEFAULTS;
  const patch = Object.fromEntries(copyKeys.map((key) => [key, look[key] ?? PROFILE_DEFAULTS[key]]));
  if (copyKeys.every((key) => patch[key] === state[key])) return toast("Both sections already use these style settings.");
  saveEdits(true);
  Object.assign(state, patch);
  syncUI();
  saveEdits(true);
  toast(`Copied style from ${SCOPE_LABEL[source]}. Content and layout stayed the same.`);
}

const QUICK = {
  fit: fitOnePage,
  layoutPages: () => smartLayout("fewer"),
  layoutRoom: () => smartLayout("room"),
  layoutBilingual: () => smartLayout("bilingual"),
  resetDessertPlacement,
  auditNames: () => openDraftCheck("translation"),
  auditPrices: () => openDraftCheck("price"),
  auditDescriptions: () => openDraftCheck("description"),
  cleanSpacing: cleanDraftSpacing,
  copyStyle: copySectionStyle,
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
    CATEGORIES.filter(inActiveSection).forEach((c) => c.items.sort((a, b) => (hasPrice(a) ? Number(a.price) : 1e9) - (hasPrice(b) ? Number(b.price) : 1e9)));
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
    const photoFrame = e.target.closest("[data-photo-item]");
    if (photoFrame) return openPhotoFrame(photoFrame);
    const heritagePage = e.target.closest(".hp");
    if (heritagePage) {
      quick.page = Array.from(canvas.querySelectorAll(".hp")).indexOf(heritagePage);
      const row = e.target.closest("[data-h-item]") || e.target.closest(".dc-photo")?.parentElement.querySelector("[data-h-item]");
      const title = e.target.closest("[data-h-cat]");
      if (row) return openBar("item", +row.dataset.ci, +row.dataset.ii);
      if (title) return openBar("cat", +title.dataset.hCat);
      if (e.target.closest(".s-qr")) return openHeritageQr(heritagePage.dataset.page);
      const artwork = e.target.closest("[data-h-art]");
      if (artwork) {
        closeBar();
        window.goToFold?.("heritage-look");
        const field = [...document.querySelectorAll("[data-hset]")].find((el) => el.dataset.hset === artwork.dataset.hArt);
        for (let p = field?.parentElement; p; p = p.parentElement) if (p.tagName === "DETAILS") p.open = true;
        field?.focus({ preventScroll: true });
        field?.scrollIntoView({ block: "center", behavior: "instant" });
        return;
      }
      if (e.target.closest(".hp-footer")) return openBar("foot");
      if (e.target.closest(".hd")) return openBar("top");
      return closeBar();
    }
    const item = e.target.closest(".s-item[data-ci], .s-duo-row[data-ci]") ||
      e.target.closest(".s-duo-card")?.querySelector(".s-item[data-ci]");
    const title = e.target.closest(".s-duo-title");
    const head = e.target.closest(".s-cat-head");
    const top = e.target.closest(".s-top");
    const foot = e.target.closest(".s-foot, .s-note");
    const qr = e.target.closest(".s-qr");
    const section = e.target.closest(".sheet[data-duo]")?.dataset.duo;
    if (state.menuFormat === "duo" && section && (item || title || head || top || foot || qr)) switchEditor("duo", section);
    if (qr) openBar("qr");
    else if (item) openBar("item", +item.dataset.ci, +item.dataset.ii);
    else if (title) {
      if (title.hasAttribute("data-ci")) return openBar("cat", +title.dataset.ci);
      closeBar();
      if (window.goToFold) window.goToFold("words");
    }
    else if (head) openBar("cat", +head.closest(".s-cat").dataset.ci);
    else if (top) openBar("top");
    else if (foot) openBar("foot");
    else closeBar();
  });
  canvas.addEventListener("keydown", (e) => {
    if (!["Enter", " "].includes(e.key) || !e.target.matches("[data-h-item], [data-h-cat], [data-h-top], [data-h-art], .dc-photo, .hp-footer [tabindex]")) return;
    e.preventDefault();
    e.target.click();
    if (!byId("qbar").hidden && !byId("photoFrameDialog").open) byId("qbar").querySelector("input, button")?.focus();
  });

  const bar = byId("qbar");
  bar.addEventListener("click", onBarClick);
  bar.addEventListener("input", onBarInput);
  bar.addEventListener("change", (e) => {
    if (e.target.matches("[data-placement]")) updateDessertPlacement(e.target);
    if (e.target.id === "quickHeritageLogo") window.setHeritageFormat?.("header.logoSize", e.target.value);
    if (e.target.id === "heritageQrPage") {
      quick.qrPage = e.target.value;
      renderBar();
      byId("heritageQrPage")?.focus();
    }
  });
  bar.addEventListener("submit", (e) => {
    if (e.target.id !== "heritageQrForm") return;
    e.preventDefault();
    applyHeritageQr(e.target);
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-heritage-edit-qr]")) {
      openHeritageQr();
      byId("heritageQrPage")?.focus();
    }
    const jump = e.target.closest("[data-heritage-jump]");
    if (jump) {
      byId("heritageAllOptions").open = false;
      window.goToFold?.(jump.dataset.heritageJump);
      const target = byId(jump.dataset.heritageTarget);
      if (target) {
        for (let p = target.parentElement; p; p = p.parentElement) if (p.tagName === "DETAILS") p.open = true;
        const heading = target.querySelector("h2");
        if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
        const pinned = document.querySelector(".panel__nav").offsetHeight;
        target.style.scrollMarginTop = `${pinned + 12}px`;
        target.scrollIntoView({ block: "start", behavior: "instant" });
      }
    } else if (!e.target.closest("#heritageAllOptions")) {
      byId("heritageAllOptions").open = false;
    }
  });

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
