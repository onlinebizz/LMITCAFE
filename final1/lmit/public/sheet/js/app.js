/* Menu Studio: state, renderers, controls. */

const BREW_DEFAULTS = { v60: false, espresso: false, brewStyle: "rule", brewIcons: true };
const DUO_DEFAULTS = {
  menuFormat: "classic", duoOrientation: "portrait", duoDescriptions: true, dessertFeature: false,
  dessertLayout: "gallery", dessertFraming: "whole", dessertQuality: "preview", dessertBalance: "off", dessertFit: "pages",
  sectionColumns: "auto", beveragePhotos: false, contHead: "once"
};
const DUO_TITLE_FIELDS = ["beveragesTitleEn", "beveragesTitleAr", "dessertsTitleEn", "dessertsTitleAr", "dessertFeatEn", "dessertFeatAr"];
const SCOPES = ["classic", "beverages", "desserts"];
const SCOPE_LABEL = { classic: "Full menu", beverages: "Beverages", desserts: "Desserts" };
const state = {
  ...BASE_LOOK,
  ...BREW_DEFAULTS,
  ...DUO_DEFAULTS,
  editTarget: "beverages",
  styleTarget: "both",
  preset: "classic",
  templateName: null,
  paper: "a4",
  lang: "both",
  numbers: false,
  noteOn: false,
  showPlace: true,
  hotMode: true,
  tagline: true,
  socialIG: true,
  socialTT: true,
  qr: false,
  qrLook: "soft",
  qrLogo: true,
  qrSize: "m",
  qrColor: "eyes",
  qrCap: true,
  qrPos: "mid",
  showHours: false,
  feature: false,
  itemDescriptions: false,
  approved: false,
  zoom: null,
  compare: ["classic", "price", "night"]
};

const PX = 96 / 25.4;
const PAPER = { a4: { w: 210, h: 297 }, a5: { w: 148, h: 210 }, phone: { w: 118, h: 236 } };
const PAPER_LABEL = { a4: "A4 portrait", a5: "A5 table card", phone: "Phone" };

/* Small labels a dish can carry, in both languages. */
const TAGS = {
  new: { en: "New", ar: "جديد" },
  sig: { en: "Signature", ar: "مميز" },
  season: { en: "Seasonal", ar: "موسمي" }
};
const TAG_ORDER = ["", "new", "sig", "season"];
const BREWS = ["v60", "espresso"];
const BREW_FIELDS = BREWS.flatMap((id) => ["TitleEn", "TitleAr", "NoteEn", "NoteAr"].map((field) => id + field));
const BREW_STYLES = ["rule", "inset", "strip"];

/* Every setting written onto the sheet as a data attribute. */
const SHEET_ATTRS = [
  "preset", "ground", "scale", "density", "lang", "paper", "ar", "latin", "arfont", "price", "rules",
  "cols", "flow", "head", "logo", "frame", "catStyle", "accent", "lead", "arpos", "texture",
  "chip", "nameCase", "catGap", "ruleTone", "titleSize", "nameWeight", "priceWeight",
  "itemTypeSize", "translationGap", "descriptionSize", "priceSize"
];

const byId = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const priceHTML = (v) => {
  if (v === "" || v === null || v === undefined) return "";
  if (state.price === "sar") return `<span class="s-price">${v}<em>SAR</em></span>`;
  if (state.price === "bare") return `<span class="s-price">${v}</span>`;
  return `<span class="s-price"><i class="s-cur" role="img" aria-label="Saudi riyal"></i>${v}</span>`;
};
const badge = (it, lang) => (TAGS[it.tag] ? `<b class="s-badge">${esc(TAGS[it.tag][lang])}</b>` : "");
const itemHTML = (it, index) =>
  `<span class="s-num">${String(index + 1).padStart(2, "0")}</span><span class="s-name">${esc(it.en ?? "")}${badge(it, "en")}</span><span class="s-lead" aria-hidden="true"></span><span class="s-ar">${esc(it.ar ?? "")}${badge(it, "ar")}</span>${priceHTML(it.price)}`;
function itemDescHTML(it) {
  const langs = state.lang === "both" ? (state.lead === "ar" ? ["ar", "en"] : ["en", "ar"]) : [state.lang];
  return langs.map((lang) => {
    const copy = String(it[lang === "ar" ? "descAr" : "descEn"] ?? "").trim();
    return copy ? `<span class="s-duo-desc" lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}">${esc(copy)}</span>` : "";
  }).join("");
}
/* The live catalog names the category "hot-drinks"; the committed copy uses "hot". */
const isHot = (cat) => /(^|-)hot(-|$)/i.test(String(cat.id || "")) || /hot drinks/i.test(String(cat.en || ""));
const columnsFor = (paper) => (paper === "phone" ? 1 : paper === "a5" ? 2 : Number(state.cols) || 3);
const isDesserts = (cat) => cat.dessertSection ?? (/^desserts?$/i.test(cat.id) || /^desserts?$/i.test(cat.en));
const includesBeverages = () => state.menuFormat === "duo" || state.menuFormat === "beverages";
const includesDesserts = () => state.menuFormat === "duo" || state.menuFormat === "desserts";
const usesPhotoPages = () => includesBeverages() || includesDesserts();
const activeScope = () => state.menuFormat === "duo" ? state.editTarget : state.menuFormat;
const inActiveSection = (cat) => activeScope() === "classic" || (activeScope() === "desserts") === isDesserts(cat);
const isLandscape = () => usesPhotoPages() && state.paper === "a4" && state.duoOrientation === "landscape";
const isCold = (cat) => /(^|-)cold(-|$)/i.test(cat.id) || /cold drinks/i.test(cat.en);
const PHOTO_CROPS = {
  bd210cc74d80a091: "fondue-cake", d5c9898e23bf39cd: "london-cake", d47ab6c0559486c5: "lmit-cake",
  "39ff7f78bba93ce4": "cookies", "1bc8af5f7093dd99": "classic-chocolate", "10c4bed6e681a359": "cheese-madrid",
  b5c76c258a536cb3: "lemon-tiramisu", "077ad004463d062e": "tiramisu", "4a7daa3b8fa82f59": "mango-tiramisu",
  b2172edb030621a0: "pecan-bites", e128619a433fa265: "berry-bites", "445f0b0f084bbf23": "pomegranate-bites"
};
const DUO_ASSETS = "/sheet/assets/desserts/";

function catalogPhoto(image, full = false) {
  if (!image || !/^[a-f0-9]+$/.test(image.key)) return null;
  if (!full && PHOTO_CROPS[image.key]) return DUO_ASSETS + PHOTO_CROPS[image.key] + ".webp";
  const width = Math.max(...(image.widths || []).filter(Number.isSafeInteger));
  if (width > 0) return `/media/${image.key}-${width}.webp`;
  return /^(webp|png|jpg|jpeg|avif|gif)$/.test(image.ext) ? `/media/${image.key}-orig.${image.ext}` : null;
}

function itemPhoto(it) {
  // the owner's own photo for this item, uploaded in the sheet (kept in this browser)
  if (it.sheetUpload && window.sheetUploadSrc) {
    const own = window.sheetUploadSrc(it.sheetUpload);
    if (own) return own;
  }
  const id = catalogProductId(it);
  if (catalogPreviewPhotos.has(id)) return catalogPreviewPhotos.get(id) || "";
  if (typeof it.photo === "string" && /^\/media\/[a-f0-9]+-(\d+|orig)\.(webp|png|jpg|jpeg|avif|gif)$/.test(it.photo)) return it.photo;
  const supplied = it.photo === undefined ? it.img : it.photo?.startsWith?.(DUO_ASSETS) ? it.photo.slice(DUO_ASSETS.length) : null;
  return Object.values(PHOTO_CROPS).some((name) => `${name}.webp` === supplied) ? DUO_ASSETS + supplied : "";
}

function originalItemMetadata(it) {
  const items = ORIGINAL_CATS.flatMap((cat) => cat.items);
  const match = it.productId !== undefined
    ? items.find((p) => p.productId === it.productId)
    : items.find((p) => p.en === it.en && p.ar === it.ar);
  if (!match) return {};
  const { img, photo, descEn, descAr } = match;
  return { img, photo, descEn, descAr };
}
/* grounds that print light text on a dark board */
const DARK_GROUNDS = ["dark", "navy", "coal", "plum"];
const isDarkGround = (g) => DARK_GROUNDS.includes(g);
const attrName = (k) => "data-" + k.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());

function attrs(ground) {
  return `data-preset="${state.preset}" data-ground="${ground}" data-scale="${state.scale}"
    data-density="${state.density}" data-lang="${state.lang}" data-paper="${state.paper}"
    data-ar="${state.ar}" data-latin="${state.latin}" data-arfont="${state.arfont}"
    data-price="${state.price}" data-rules="${state.rules}" data-numbers="${state.numbers ? "on" : "off"}"
    data-hot="${state.hotMode ? "on" : "off"}"`;
}

/* ---------- custom mark set: monoline, drawn to the weight of the sheet rules ---------- */

const ICON = {
  instagram: `<svg class="s-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true">
    <rect x="3.4" y="3.4" width="17.2" height="17.2" rx="5.1"/>
    <circle cx="12" cy="12" r="4.15"/>
    <circle cx="17.05" cy="6.95" r="0.95" fill="currentColor" stroke="none"/>
  </svg>`,
  tiktok: `<svg class="s-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M14.9 3.4v11.2"/>
    <path d="M14.9 3.4c.7 2.5 2.5 3.9 4.9 4"/>
    <circle cx="11.3" cy="17.1" r="3.6"/>
  </svg>`,
  clock: `<svg class="s-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="8.6"/>
    <path d="M12 7.2V12l3.2 2"/>
  </svg>`,
  pin: `<svg class="s-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 21.2c-.5 0-6.2-5.2-6.2-9.6a6.2 6.2 0 0 1 12.4 0c0 4.4-5.7 9.6-6.2 9.6z"/>
    <circle cx="12" cy="11.4" r="2.15"/>
  </svg>`
};

// Original monoline marks; both take their stroke from the active menu accent.
const BREW_MARKS = {
  v60: `<path d="M5 4h14l-4.8 7H9.8L5 4Zm2 2h10M12 7l1 2m-2 2v2m2-2v2M8 13h8l-.7 2 2.3 4a1.4 1.4 0 0 1-1.2 2H7.6a1.4 1.4 0 0 1-1.2-2l2.3-4L8 13Zm-.3 5h8.6"/>`,
  espresso: `<path d="M3 4h10v2.5A2.5 2.5 0 0 1 10.5 9h-5A2.5 2.5 0 0 1 3 6.5V4Zm10 1h7a1 1 0 0 1 0 2h-7M6 9v2h4V9m-2 2v2m-3 2h10v2a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-2Zm10 0h1.5a1.5 1.5 0 0 1 0 3h-1.7M4 22h13"/>`
};

function brewsHTML() {
  const langs = state.lang === "both" ? (state.lead === "ar" ? ["ar", "en"] : ["en", "ar"]) : [state.lang];
  const entries = BREWS.filter((id) => state[id] === true).map((id) => {
    const copy = langs.map((lang) => {
      const suffix = lang === "ar" ? "Ar" : "En";
      return { lang, title: String(BRAND[id + "Title" + suffix] ?? "").trim(), note: String(BRAND[id + "Note" + suffix] ?? "").trim() };
    }).filter(({ title, note }) => title || note);
    if (!copy.length) return "";
    const group = (field) => copy.filter((entry) => entry[field]).map((entry) =>
      `<span lang="${entry.lang}" dir="${entry.lang === "ar" ? "rtl" : "ltr"}">${esc(entry[field])}</span>`).join("");
    const mark = state.brewIcons ? `<svg class="s-brew-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${BREW_MARKS[id]}</svg>` : "";
    const titles = group("title");
    const notes = group("note");
    return `<div class="s-brew">${titles ? `<h2 class="s-brew-name">${mark}${titles}</h2>` : ""}${notes ? `<p class="s-brew-note">${titles ? "" : mark}${notes}</p>` : ""}</div>`;
  }).filter(Boolean);
  if (!entries.length) return "";
  const style = BREW_STYLES.includes(state.brewStyle) ? state.brewStyle : BREW_DEFAULTS.brewStyle;
  return `<section class="s-brews" data-brew-style="${style}" dir="${langs[0] === "ar" ? "rtl" : "ltr"}">${entries.join("")}</section>`;
}

function masthead() {
  // a banner masthead is a solid ink band, so the lockup flips to the other colour
  const dark = isDarkGround(state.ground) !== (state.head === "banner");
  const logo = dark ? "lockup-cream" : "lockup-forest";
  return `<header class="s-top">
    <div>
      <img class="s-logo" src="/sheet/assets/brand/${logo}.png" alt="LMIT">
      ${state.tagline ? `<small class="s-tag">${esc(state.taglineText || TAGLINE)}</small>` : ""}
    </div>
    <div class="s-kicker">
      <strong><span class="s-ar-inline">${esc(BRAND.menuAr)}</span> ${esc(BRAND.menuEn)}</strong>
      <span>${esc(BRAND.place)}</span>
      <span class="s-ar-inline">${esc(BRAND.placeAr)}</span>
    </div>
  </header>`;
}

function socialHTML() {
  const items = [];
  if (state.socialIG && SOCIAL.instagram) {
    items.push(`<span class="s-soc">${ICON.instagram}<span class="s-soc-handle">${esc(SOCIAL.instagram)}</span></span>`);
  }
  if (state.socialTT && SOCIAL.tiktok) {
    items.push(`<span class="s-soc">${ICON.tiktok}<span class="s-soc-handle">${esc(SOCIAL.tiktok)}</span></span>`);
  }
  return items.length ? `<span class="s-soc-row">${items.join("")}</span>` : "";
}

/* a highlighted line under the masthead on the first page, such as a pick of the day */
function featureHTML(en = BRAND.featEn, ar = BRAND.featAr, enabled = state.feature) {
  if (!enabled || !(en || ar)) return "";
  return `<p class="s-feature"><span class="s-feature-k"><span class="s-feature-en">Today's pick</span><span class="s-ar-inline s-feature-ar">اختيار اليوم</span></span>${
    en ? `<span class="s-feature-en">${esc(en)}</span>` : ""
  }${en && ar ? `<i class="s-dot s-feature-dot">·</i>` : ""}${
    ar ? `<span class="s-ar-inline s-feature-ar">${esc(ar)}</span>` : ""
  }</p>`;
}

const heritageDesignOn = () => state.preset === "heritage" || /^h-/.test(state.preset);
const HERITAGE_BOOLS = { qr: "qr", itemDescriptions: "descriptions" };
function boolValue(key) {
  if (!heritageDesignOn() || !Object.hasOwn(HERITAGE_BOOLS, key)) return state[key];
  return state.heritage?.layout?.[HERITAGE_BOOLS[key]] ?? (key === "qr" || state[key]);
}
function setBool(key, value) {
  if (heritageDesignOn() && state.heritage && Object.hasOwn(HERITAGE_BOOLS, key)) state.heritage.layout[HERITAGE_BOOLS[key]] = value;
  else state[key] = value;
}

function heritageQr(d, page) {
  return {
    enabled: d?.layout?.qr ?? true, qrUrl: BRAND.qrUrl, qrLook: state.qrLook, qrLogo: state.qrLogo,
    qrSize: state.qrSize, qrColor: state.qrColor, qrPos: state.qrPos, qrCap: state.qrCap,
    qrCapEn: BRAND.qrCapEn, qrCapAr: BRAND.qrCapAr, ...d?.qrPages?.[page]
  };
}

function footer({ contact = true, showQr = state.qr, editable = false, qrSettings = { ...BRAND, ...state } } = {}) {
  const place = contact && state.showPlace
    ? `<span class="s-foot-place">${ICON.pin}<span class="s-foot-place-text">${esc(BRAND.place)} <i class="s-dot">·</i> <span class="s-ar-inline">${esc(BRAND.placeAr)}</span></span></span>`
    : "";
  const social = contact ? socialHTML() : "";
  const hours =
    contact && state.showHours && (BRAND.hoursEn || BRAND.hoursAr)
      ? `<span class="s-foot-hours">${ICON.clock}<span class="s-foot-place-text">${BRAND.hoursEn ? `<span class="s-hours-en">${esc(BRAND.hoursEn)}</span>` : ""}${
          BRAND.hoursEn && BRAND.hoursAr ? ` <i class="s-dot s-hours-dot">·</i> ` : ""
        }${BRAND.hoursAr ? `<span class="s-ar-inline s-hours-ar">${esc(BRAND.hoursAr)}</span>` : ""}</span></span>`
      : "";
  // the address and hours stack on the left only when hours are shown
  const left = hours ? `<span class="s-foot-stack">${place}${hours}</span>` : place;
  const note =
    state.noteOn && (BRAND.noteEn || BRAND.noteAr)
      ? `<p class="s-note">${BRAND.noteEn ? `<span class="s-note-en">${esc(BRAND.noteEn)}</span>` : ""}${
          BRAND.noteEn && BRAND.noteAr ? `<i class="s-dot s-note-dot">·</i>` : ""
        }${BRAND.noteAr ? `<span class="s-ar-inline s-note-ar">${esc(BRAND.noteAr)}</span>` : ""}</p>`
      : "";
  const q = qrSettings;
  const svg = showQr && q.qrUrl && typeof QR !== "undefined" ? QR.svg(q.qrUrl, { look: q.qrLook, logo: q.qrLogo }) : "";
  const qr = svg
      ? `<span class="s-qr"${editable ? ' tabindex="0" role="button" aria-label="Edit QR code"' : ""} data-size="${esc(q.qrSize)}" data-color="${esc(q.qrColor)}" data-pos="${esc(q.qrPos)}">${svg}${
          q.qrCap && (q.qrCapEn || q.qrCapAr)
            ? `<span class="s-qr-cap">${q.qrCapEn ? `<span class="s-qr-en">${esc(q.qrCapEn)}</span>` : ""}${
                q.qrCapAr ? `<span class="s-ar-inline s-qr-ar">${esc(q.qrCapAr)}</span>` : ""
              }</span>`
            : ""
        }</span>`
      : "";
  if (!left && !social && !qr) return note;
  return `${note}<footer class="s-foot${qr ? " s-foot--qr" : ""}">
    ${left}
    ${qr}
    ${social}
  </footer>`;
}

function catSection(cat, continuation) {
  const card = isHot(cat) && state.hotMode ? ` data-card="true"` : "";
  // Original sheets keep aligned rows across columns. A drinks-page column
  // may start much higher than the preceding category, so always name it.
  const repeat = state.contHead === "repeat";
  const cont = continuation && repeat ? `<span class="s-cont">continued</span>` : "";
  const sec = document.createElement("section");
  sec.className = "s-cat";
  sec.setAttribute("data-cat", cat.id);
  sec.setAttribute("data-ci", String(CATEGORIES.indexOf(cat)));
  if (card) sec.setAttribute("data-card", "true");
  if (continuation === "same" && !repeat) sec.setAttribute("data-cont", "quiet");
  const n = String(CATEGORIES.indexOf(cat) + 1).padStart(2, "0");
  sec.innerHTML = `<div class="s-cat-head" data-n="${n}"><h2>${esc(cat.en)}</h2>${cont}<span class="s-ar-title">${esc(cat.ar)}</span></div>
    <div class="s-items"></div>`;
  return sec;
}

/* ---------------- pagination: categories in catalog order, columns filled top to bottom ---------------- */

function sheetArticle(paper, nCols, fit = 1) {
    const art = document.createElement("article");
    art.className = "sheet";
    SHEET_ATTRS.forEach((k) => art.setAttribute(attrName(k), String(state[k])));
    art.setAttribute("data-numbers", state.numbers ? "on" : "off");
    art.setAttribute("data-hot", state.hotMode ? "on" : "off");
    art.setAttribute("data-leaders", state.leaders ? "on" : "off");
    art.setAttribute("data-tint", state.tint ? "on" : "off");
    art.setAttribute("data-ncols", String(nCols));
    art.setAttribute("data-tone", isDarkGround(state.ground) ? "dark" : "light");
    art.setAttribute("data-watermark", state.watermark ? "on" : "off");
    art.setAttribute("data-col-rule", state.colRule ? "on" : "off");
    art.setAttribute("data-kicker", state.kicker ? "on" : "off");
    art.setAttribute("data-paper", paper);
    // a data attribute, not an inline style: the site CSP has no 'unsafe-inline'
    // for styles, so a style attribute is dropped once the markup is re-parsed
    if (fit !== 1) art.setAttribute("data-fit", String(Math.round(fit * 100)));
    return art;
}

function buildPages(fit = 1) {
  const probe = byId("probe");
  probe.innerHTML = "";
  const nCols = columnsFor(state.paper);
  const pages = [];
  const newPage = (index) => {
    const art = sheetArticle(state.paper, nCols, fit);
    art.innerHTML =
      masthead() +
      (index === 0 ? featureHTML() + brewsHTML() : "") +
      `<div class="s-grid">${'<div class="s-col"></div>'.repeat(nCols)}</div>` +
      footer();
    probe.appendChild(art);

    const cols = [...art.querySelectorAll(".s-col")];
    const limit = art.querySelector(".s-grid").getBoundingClientRect().bottom;
    return { index, art, cols, limit, col: 0, section: null };
  };

  let page = newPage(0);
  pages.push(page);

  const nextColumn = (cat) => {
    if (page.col + 1 < nCols) {
      page.col += 1;
      page.section = null;
    } else {
      page = newPage(pages.length);
      pages.push(page);
    }
    return page.cols[page.col];
  };

  CATEGORIES.filter((cat) => !cat.hidden).forEach((cat) => {
    // one category per column group, so the hierarchy reads in catalog order
    // "stack" lets a category follow the one above it in the same column
    if (state.flow !== "stack" && page.cols[page.col].children.length > 0) nextColumn(cat);
    let target = page.cols[page.col];
    let sec = catSection(cat, false);
    target.appendChild(sec);
    page.section = { cat, sec };

    const ci = CATEGORIES.indexOf(cat);
    cat.items
      .map((it, ii) => ({ it, ii }))
      .filter(({ it }) => !it.off && (String(it.en || "").trim() || String(it.ar || "").trim()))
      .forEach(({ it, ii }, index) => {
      const el = document.createElement("div");
      el.className = "s-item";
      // where the item lives in the catalog, so a click on the sheet can edit it
      el.dataset.ci = String(ci);
      el.dataset.ii = String(ii);
      if (it.variant) el.dataset.variant = "true";
      const description = state.itemDescriptions ? itemDescHTML(it) : "";
      el.innerHTML = itemHTML(it, index) + (description ? `<span class="s-original-desc">${description}</span>` : "");
      sec.querySelector(".s-items").appendChild(el);

      // a carded or framed category has padding and a border below its last item
      const secStyle = getComputedStyle(sec);
      const below = parseFloat(secStyle.paddingBottom) + parseFloat(secStyle.borderBottomWidth) || 0;
      if (el.getBoundingClientRect().bottom + below > page.limit) {
        el.remove();
        const placed = [...sec.querySelectorAll(".s-item")];
        // when categories follow on, a title with one or two items left at the
        // foot of a column moves whole into the next column instead
        const short = state.flow === "stack" && placed.length > 0 && placed.length <= 2 && sec.previousElementSibling;
        const empty = placed.length === 0 || short;
        if (empty) sec.remove();

        target = nextColumn(cat);
        if (!page.section || page.section.cat !== cat) {
          // a heading left alone at the foot of a column moves on with its first item
          sec = catSection(cat, !empty && (page.col === 0 ? "page" : "same"));
          target.appendChild(sec);
          page.section = { cat, sec };
          if (short) placed.forEach((node) => sec.querySelector(".s-items").appendChild(node));
        } else {
          sec = page.section.sec;
        }
        sec.querySelector(".s-items").appendChild(el);
      }
    });
  });

  const spill = pages.length > 1;
  const html = pages.map((p) => p.art.outerHTML).join("");
  probe.innerHTML = "";
  if (spill && fit === 1 && nCols > 1) {
    // one column group per category, so a single item spilling costs a whole page:
    // ease the type down a little before accepting a second page
    // accept the first eased version that saves a page (one page when it can)
    for (const next of [0.97, 0.94, 0.9]) {
      const retry = buildPages(next);
      const count = (retry.match(/<article class="sheet"/g) || []).length;
      if (count < pages.length) return retry;
    }
  }
  return spill ? html.replace(/<article class="sheet"/g, '<article class="sheet" data-spill="true"') : html;
}

/* Opt-in print arrangements. Fit in the branded sheet, then add continuation
   pages if a custom catalog grows beyond it rather than clipping products. */
function buildDuoPages(kind) {
  const regular = paginateDuo(kind);
  if (kind !== "desserts" || (regular.count === 1 && !regular.spill)) return regular.html;
  const compact = paginateDuo(kind, true);
  const chosen = (!compact.spill && regular.spill) || (compact.spill === regular.spill && compact.count < regular.count)
    ? compact : regular;
  if (state.dessertFit !== "one") return chosen.html;
  // Fit on fewer pages: lower only the photo frames, a millimetre at a time,
  // until the last products join the page. Text, prices and widths stay as
  // they are. The tallest frame that saves a page wins.
  const floor = CATEGORIES.filter((cat) => !cat.hidden && isDesserts(cat) && cat.items.some(onDessertPage)).length || 1;
  if (chosen.count <= floor) return chosen.html;
  const tryH = (h) => paginateDuo(kind, h);
  const low = tryH(DESSERT_FIT_MIN);
  if (low.count >= chosen.count) return chosen.html;
  let lo = DESSERT_FIT_MIN, hi = DESSERT_FIT_MAX, best = low;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    const out = tryH(mid);
    if (out.count <= low.count && !out.spill) { lo = mid; best = out; } else hi = mid;
  }
  return best.html;
}
const DESSERT_FIT_MIN = 14;
const DESSERT_FIT_MAX = 38;

const onDessertPage = (it) => !it.off && Boolean(String(it.en || "").trim() || String(it.ar || "").trim());
const dessertOrder = (cat) => cat.items.map((it, index) => ({ it, index })).sort((a, b) =>
  (Number.isInteger(a.it.dessertPosition) ? a.it.dessertPosition : Infinity) -
  (Number.isInteger(b.it.dessertPosition) ? b.it.dessertPosition : Infinity) || a.index - b.index);

function dessertPlacementFields(cat, ci, ii, id) {
  if (activeScope() !== "desserts" || !isDesserts(cat)) return "";
  const entries = dessertOrder(cat).filter(({ it }) => onDessertPage(it));
  const position = entries.findIndex(({ index }) => index === ii);
  const it = cat.items[ii];
  const widths = [["auto", "Automatic"], ["wide", "Two columns"], ["full", "Full row"]];
  const field = (key, label, options, disabled = false) =>
    `<label class="placement__field" for="${id}-${key}"><span>${label}</span><select id="${id}-${key}" data-placement="${key}" data-ci="${ci}" data-ii="${ii}"${disabled ? " disabled" : ""}>${options}</select></label>`;
  return `<div class="placement">
    ${field("position", "Position in category", position < 0 ? "<option>Not on menu</option>" : entries.map((_, i) =>
      `<option value="${i}"${i === position ? " selected" : ""}>${i + 1} of ${entries.length}</option>`).join(""), position < 0 || entries.length < 2)}
    ${field("width", "Card width", widths.map(([value, label]) =>
      `<option value="${value}"${(it.dessertWidth || "auto") === value ? " selected" : ""}>${label}</option>`).join(""))}
  </div>`;
}

function updateDessertPlacement(select) {
  const cat = CATEGORIES[+select.dataset.ci];
  const it = cat?.items[+select.dataset.ii];
  if (activeScope() !== "desserts" || !it || !isDesserts(cat)) return;
  const position = select.dataset.placement === "position";
  const order = dessertOrder(cat);
  const visible = order.filter(({ it }) => onDessertPage(it));
  const from = visible.findIndex((entry) => entry.it === it);
  const to = Number(select.value);
  if (position && (from < 0 || !Number.isInteger(to) || to < 0 || to >= visible.length || from === to)) return;
  if (!position && !["auto", "wide", "full"].includes(select.value)) return;
  saveEdits(true);
  if (position) {
    const [moving] = visible.splice(from, 1);
    visible.splice(to, 0, moving);
    let next = 0;
    order.forEach((entry, i) => {
      const product = onDessertPage(entry.it) ? visible[next++].it : entry.it;
      product.dessertPosition = i;
    });
  } else if (select.value === "auto") delete it.dessertWidth;
  else it.dessertWidth = select.value;
  const id = select.id;
  const isQuick = id.startsWith("quick-");
  renderItemsEditor();
  renderCanvas();
  if (isQuick) renderBar();
  byId(id)?.focus({ preventScroll: true });
  saveEdits(true);
  toast(position ? `${it.en || it.ar} moved to position ${to + 1} in its dessert category.` : "Dessert card width updated.");
}

function paginateDuo(kind, compact = false) {
  const probe = byId("probe");
  probe.replaceChildren();
  const pages = [];
  const beverageCols = state.paper === "phone" ? 1 : state.paper === "a5" ? 2 :
    Number(state.sectionColumns) || (isLandscape() ? 4 : 2);
  const visiblePhoto = (it) => it.sheetPhotoHidden ? "" : itemPhoto(it);
  const drinks = CATEGORIES.filter((cat) => !cat.hidden && !isDesserts(cat));
  const visible = (cat) => (kind === "desserts" ? dessertOrder(cat) : cat.items.map((it, index) => ({ it, index })))
    .filter(({ it }) => onDessertPage(it));
  const desserts = CATEGORIES.filter((cat) => !cat.hidden && isDesserts(cat) && visible(cat).length);
  const rows = (cat, entries) => entries.map(({ it, index, displayIndex = index }) => {
    const descriptions = state.duoDescriptions ? itemDescHTML(it) : "";
    const photo = kind === "beverages" && state.beveragePhotos && visiblePhoto(it);
    return `<div class="s-duo-row" data-ci="${CATEGORIES.indexOf(cat)}" data-ii="${index}">${photo ? `<img class="s-duo-drink-photo" src="${esc(photo)}" alt="">` : ""}<div class="s-item" data-ci="${CATEGORIES.indexOf(cat)}" data-ii="${index}"${it.variant ? ' data-variant="true"' : ""}>${itemHTML(it, displayIndex)}</div>${descriptions}</div>`;
  }).join("");
  const page = (kind, first = false, cat = null) => {
    const art = sheetArticle(state.paper, beverageCols);
    art.dataset.duo = kind;
    art.dataset.orientation = isLandscape() ? "landscape" : "portrait";
    art.dataset.dessertLayout = state.dessertLayout;
    art.dataset.dessertFraming = state.dessertFraming;
    if (typeof compact === "number") {
      art.dataset.dessertFit = "tight";
      art.dataset.photoH = String(compact);
    } else if (compact) art.dataset.dessertFit = "compact";
    if (state.paper === "a4") art.dataset.sectionColumns = state.sectionColumns;
    const label = kind === "beverages" ? ["Beverages", "المشروبات"] :
      [cat?.en || "Desserts", cat?.ar || "الحلويات"];
    const customTitle = kind === "beverages" || !cat || cat === desserts[0];
    const en = (customTitle ? String(BRAND[kind + "TitleEn"] ?? "").trim() : "") || label[0];
    const ar = (customTitle ? String(BRAND[kind + "TitleAr"] ?? "").trim() : "") || label[1];
    const number = cat || kind === "beverages" ? ` data-n="${cat ? String(desserts.indexOf(cat) + 1).padStart(2, "0") : "01"}"` : "";
    const editableCategory = cat && !customTitle ? ` data-ci="${CATEGORIES.indexOf(cat)}"` : "";
    const title = `<header class="s-duo-title"${number}${editableCategory}><h1 lang="en" dir="ltr">${esc(en)}</h1><p lang="ar" dir="rtl">${esc(ar)}</p></header>`;
    const feature = !first ? "" : kind === "beverages" ? featureHTML() + brewsHTML() :
      state.dessertFeature ? featureHTML(BRAND.dessertFeatEn || "", BRAND.dessertFeatAr || "", true) :
      featureHTML();
    art.innerHTML = masthead() + feature + title +
      `<div class="s-duo-body"><div class="s-duo-content"></div></div>` +
      footer();
    probe.append(art);
    pages.push(art);
    return art.querySelector(".s-duo-content");
  };
  const fits = (body) => body.getBoundingClientRect().bottom <= body.parentElement.getBoundingClientRect().bottom + 0.5;
  if (kind === "beverages") page("beverages", true);
  const groupWidth = Math.ceil(beverageCols / 2);
  const stacked = state.flow === "stack";
  let stackIndex = 0;
  let stackCol = 0;
  // Give hot and cold their own column groups. The horizontal sheet can use
  // two columns for each group before adding another page.
  const drinkPage = (index) => {
    const existing = pages[index]?.querySelector(".s-duo-content");
    const content = existing || page("beverages");
    if (!content.children.length) content.innerHTML = '<div class="s-duo-column"></div>'.repeat(beverageCols);
    return content;
  };
  // A column that misses by a hair closes its row spacing a little (never the
  // type) so the last drink stays with its category instead of moving on.
  const SNUG = 4;
  const snug = (column, content) => {
    for (let level = 0; level <= SNUG; level += 1) {
      if (level) column.dataset.snug = String(level);
      else delete column.dataset.snug;
      if (fits(content)) return;
    }
    delete column.dataset.snug;
  };
  // A heading that would break its title over two lines puts the Arabic on
  // its own line instead, so each title stays whole at its own size.
  const fitHead = (sec) => {
    const head = sec.querySelector(".s-cat-head");
    if (!head) return;
    head.dataset.head = "line";
    if (head.scrollWidth > head.clientWidth + 1) head.dataset.head = "stack";
    if (head.scrollWidth > head.clientWidth + 1) head.dataset.head = "wrap";
  };
  const placeDrinks = (cat, startCol) => {
    const firstCol = !stacked && isCold(cat) && beverageCols > 1 ? groupWidth : 0;
    const lastCol = stacked || firstCol ? beverageCols - 1 : groupWidth - 1;
    let col = stacked ? stackCol : startCol ?? firstCol;
    let index = stacked ? stackIndex : 0;
    let content = drinkPage(index);
    const section = (continuation = false) => {
      const sec = catSection(cat, continuation);
      content.children[col].append(sec);
      fitHead(sec);
      return sec.querySelector(".s-items");
    };
    let list = section();
    for (const entry of visible(cat)) {
      list.insertAdjacentHTML("beforeend", rows(cat, [entry]));
      fitDrinkCaption(list.lastElementChild);
      if (!fits(content)) snug(content.children[col], content);
      let moved = false;
      while (!fits(content) && (!moved || list.children.length > 1 || list.parentElement.previousElementSibling || col < lastCol)) {
        moved = true;
        const row = list.lastElementChild;
        row.remove();
        if (!list.children.length) list.parentElement.remove();
        snug(content.children[col], content);
        let where = "column";
        if (col < lastCol) {
          col += 1;
        } else {
          col = firstCol;
          content = drinkPage(++index);
          where = "page";
        }
        list = section(where);
        list.append(row);
        fitDrinkCaption(row);
        if (!fits(content)) snug(content.children[col], content);
      }
    }
    return { index, col };
  };
  // Hot columns the hot drinks leave empty on the first page go to cold when
  // cold would otherwise start a new page beside an empty column.
  const warm = drinks.filter((cat) => !isCold(cat));
  let hotUsed = warm.length ? -1 : groupWidth - 1;
  for (const cat of kind === "beverages" ? drinks : []) {
    const before = pages.length;
    let { index, col } = placeDrinks(cat);
    const undo = () => {
      for (const art of pages.splice(before)) art.remove();
      for (const sec of pages.flatMap((art) => [...art.querySelectorAll(".s-cat")]).filter((sec) => sec.dataset.cat === cat.id)) {
        const column = sec.parentElement;
        sec.remove();
        snug(column, column.parentElement);
      }
    };
    if (!stacked && isCold(cat) && beverageCols > 1 && pages.length > before) {
      // Cold would start a new page. First try a hot column left empty, then
      // let cold begin under the hot drinks and run on across the page, so a
      // larger text size keeps every drink on the page whenever it has room.
      const coldStart = Math.min(groupWidth, hotUsed + 1);
      const tries = [];
      if (coldStart < groupWidth) tries.push(coldStart);
      if (hotUsed >= 0 && hotUsed < groupWidth) tries.push(hotUsed);
      let placed = false;
      for (const start of tries) {
        undo();
        ({ index, col } = placeDrinks(cat, start));
        if (pages.length === before) { placed = true; break; }
      }
      if (!placed && tries.length) {
        undo();
        ({ index, col } = placeDrinks(cat));
      }
    }
    if (!isCold(cat)) hotUsed = index ? groupWidth - 1 : Math.max(hotUsed, col);
    if (stacked) [stackIndex, stackCol] = [index, col];
  }

  function overflows(root) {
    return [...root.querySelectorAll(".s-name, .s-ar, .s-duo-desc")]
      .some((el) => el.getClientRects().length && el.scrollWidth > el.clientWidth + 1);
  }
  function fitDrinkCaption(row) {
    delete row.dataset.captionRoomy;
    delete row.dataset.captionOverlong;
    if (overflows(row)) row.dataset.captionRoomy = "";
    if (overflows(row)) row.dataset.captionOverlong = "";
  }
  // Prefer whole words. Give the caption the price column first, then let an
  // unusually long word use more than one card column before breaking it.
  const fitCaption = (card) => {
    const cols = Number(getComputedStyle(card.parentElement).getPropertyValue("--dessert-cols"));
    delete card.dataset.captionSpan;
    delete card.dataset.captionOverlong;
    for (const row of card.querySelectorAll(".s-duo-row")) {
      delete row.dataset.captionRoomy;
      if (overflows(row)) row.dataset.captionRoomy = "";
    }
    if (overflows(card) && cols > 1 && card.dataset.cardWidth !== "full") card.dataset.captionSpan = "2";
    if (overflows(card)) card.dataset.captionSpan = "all";
    if (overflows(card)) card.dataset.captionOverlong = "";
  };
  // Widen only automatic cards on an incomplete final row; never reorder a
  // category or override a manually sized card to fill an empty track.
  function balanceFinalRow(body) {
    if (state.dessertBalance !== "on" || !body.lastElementChild) return;
    const cols = Number(getComputedStyle(body).getPropertyValue("--dessert-cols"));
    const last = body.lastElementChild.getBoundingClientRect();
    const row = [...body.children].filter((card) => Math.abs(card.getBoundingClientRect().top - last.top) < 0.5);
    if (cols <= row.length || row.some((card) => card.dataset.cardWidth || card.dataset.captionSpan)) return;
    const next = row.map((card, i) => {
      const span = Math.floor(cols / row.length) + (i < cols % row.length ? 1 : 0);
      if (span > 1) card.style.setProperty("--balance-span", span);
      return card;
    });
    if (!fits(body) || row.some(overflows)) next.forEach((card) => card.style.removeProperty("--balance-span"));
  }
  if (kind === "beverages" && !drinks.some((cat) => visible(cat).length)) {
    pages[0].querySelector(".s-duo-content").innerHTML = `<p class="s-duo-desc" lang="en">No beverages to show.</p><p class="s-duo-desc" lang="ar" dir="rtl">لا توجد مشروبات لعرضها.</p>`;
  }
  if (kind === "desserts" && !desserts.length) page("desserts").innerHTML = `<p class="s-duo-desc" lang="en">No desserts to show.</p><p class="s-duo-desc" lang="ar" dir="rtl">لا توجد حلويات لعرضها.</p>`;
  for (const cat of kind === "desserts" ? desserts : []) {
    let body = page("desserts", cat === desserts[0], cat);
    const firstBody = body;
    const hasFeature = Boolean(body.closest(".sheet").querySelector(".s-feature"));
    const entries = visible(cat).map((entry, displayIndex) => ({ ...entry, displayIndex }));
    for (let i = 0; i < entries.length; i++) {
      const first = entries[i];
      const photo = visiblePhoto(first.it);
      const group = [first];
      // Both cookie products use the same original photograph. Show the image
      // once while retaining both product rows, names and prices.
      if (photo === DUO_ASSETS + "cookies.webp" && visiblePhoto(entries[i + 1]?.it || {}) === photo) group.push(entries[++i]);
      const card = document.createElement("div");
      card.className = "s-duo-card";
      if (group.some(({ it }) => it.dessertWidth === "full")) card.dataset.cardWidth = "full";
      else if (group.some(({ it }) => it.dessertWidth === "wide")) card.dataset.cardWidth = "wide";
      if (photo) {
        const source = state.dessertQuality === "large" && photo.startsWith(DUO_ASSETS)
          ? photo.replace(/\.webp$/, "-3840px.webp") : photo;
        card.innerHTML = `<div class="s-duo-photo" data-photo-item="${CATEGORIES.indexOf(cat)}:${first.index}"${photoFrameAttrs(first.it.sheetPhotoFrame)}><img src="${esc(source)}" alt="">${photoFrameEditButton}</div>`;
      }
      card.insertAdjacentHTML("beforeend", `<div class="s-duo-label">${rows(cat, group)}</div>`);
      body.append(card);
      fitCaption(card);
      if (!fits(body) && (body.children.length > 1 || (body === firstBody && hasFeature))) {
        card.remove();
        balanceFinalRow(body);
        body = page("desserts", false, cat);
        body.append(card);
        fitCaption(card);
      }
    }
    balanceFinalRow(body);
  }
  const html = pages.map((art) => {
    if (!fits(art.querySelector(".s-duo-content"))) art.dataset.spill = "true";
    return art.outerHTML;
  }).join("");
  probe.replaceChildren();
  return { html, count: pages.length, spill: pages.some((art) => art.dataset.spill === "true") };
}

/* ---------------- live catalog ---------------- */

/* The sheet reads the same catalog the dashboard writes, so a price changed in
   /admin appears on the printed menu. The two Italiano drinks are owner
   specified and are not products in the catalog, so they are added in front of
   the hot list when they are missing. */
function withItalianos(cats) {
  const hot = cats.find((c) => /hot/i.test(c.id || "") || /hot drinks/i.test(c.en || ""));
  if (hot && !hot.items.some((it) => /italiano/i.test(it.en || ""))) {
    hot.items.unshift(
      { en: "Italiano", ar: "إيتاليانو", price: 15 },
      { en: "Italiano with Espresso", ar: "إيتاليانو مع إسبريسو", price: 17, variant: true }
    );
  }
  return cats;
}

const catalogFullPhotos = new Map();
const catalogPreviewPhotos = new Map();
const catalogProductIds = new Map();
const itemNamesKey = (en, ar) => JSON.stringify([String(en || "").trim().toLowerCase(), String(ar || "").trim()]);
const catalogProductId = (item) => item.productId ?? catalogProductIds.get(itemNamesKey(item.en, item.ar));

async function loadCatalog() {
  try {
    const res = await fetch("/api/menu", { headers: { accept: "application/json" } });
    if (!res.ok) return null;
    const data = await res.json();
    const cats = (data.categories || []).filter((c) => (c.products || []).length);
    if (!cats.length) return null;
    cats.forEach((c) => c.products.forEach((p) => {
      catalogFullPhotos.set(p.id, catalogPhoto(p.image, true));
      catalogPreviewPhotos.set(p.id, catalogPhoto(p.image));
      const key = itemNamesKey(p.name_en, p.name_ar);
      catalogProductIds.set(key, catalogProductIds.has(key) ? null : p.id);
    }));
    return withItalianos(
      cats.map((c) => ({
        id: c.slug || String(c.id),
        en: c.name_en,
        ar: c.name_ar,
        items: (c.products || []).map((p) => ({
          productId: p.id,
          en: p.name_en,
          ar: p.name_ar,
          descEn: p.desc_en,
          descAr: p.desc_ar,
          photo: catalogPhoto(p.image),
          price: p.price,
          variant: false
        }))
      }))
    );
  } catch (e) {
    return null;
  }
}

/* ---------------- registry ---------------- */

const lookOf = (id) => ({ ...BASE_LOOK, ...((PRESETS.find((p) => p.id === id) || {}).look || {}) });
const stylesBothSections = () => state.menuFormat === "duo" && state.styleTarget === "both";

/* The active design renders with every tweak the owner made. Any other
   design renders with its own starting look, for comparison. */
const effectivePaper = () => state.paper;
const effectivePaperLabel = () => isLandscape() ? "A4 landscape" : PAPER_LABEL[effectivePaper()];
const buildCurrent = () => usesPhotoPages()
  ? SCOPES.slice(1).filter((kind) => state.menuFormat === "duo" || state.menuFormat === kind)
      .map((kind) => withProfile(kind, () => buildDuoPages(kind))).join("")
  : buildPages();

function build(preset) {
  if (preset === state.preset) return buildCurrent();
  const saved = { ...state };
  Object.assign(state, lookOf(preset), { preset });
  try {
    if (stylesBothSections()) return SCOPES.slice(1).map((kind) => withProfile(kind, () => {
      Object.assign(state, lookOf(preset), { preset });
      return buildDuoPages(kind);
    })).join("");
    return buildCurrent();
  }
  finally { Object.assign(state, saved); }
}

const RENDERERS = new Proxy({}, { get: (_, id) => () => build(String(id)) });

function applyPreset(id) {
  applyStyle({ ...lookOf(id), preset: id, templateName: null, approved: false });
}

function applyStyle(style) {
  if (state.styleTarget === "both") {
    SCOPES.filter((kind) => kind !== activeScope()).forEach((kind) => {
      const profile = profiles[kind];
      profiles[kind] = { ...profile, design: { ...profile?.design, ...style } };
    });
  }
  Object.assign(state, style);
}

/* ---------------- canvas ---------------- */

function wrapSheets(html) {
  return html
    .split("</article>")
    .filter((chunk) => chunk.includes('class="sheet"'))
    .map((chunk) => `<div class="sheet-wrap">${chunk}</article></div>`)
    .join("");
}

function renderCanvas() {
  const canvas = byId("canvas");
  canvas.innerHTML = wrapSheets(RENDERERS[state.preset]());

  const n = canvas.children.length;
  const paper = effectivePaper();
  const formats = new Set([...canvas.querySelectorAll(".sheet")].map((art) => `${art.dataset.paper}:${art.dataset.orientation || "portrait"}`));
  const mixed = formats.size > 1;
  byId("stageMeta").textContent = `${mixed ? "Mixed page sizes" : effectivePaperLabel()} · ${n} page${n > 1 ? "s" : ""}`;
  const hint = byId("printHint");
  if (hint) {
    hint.textContent =
      usesPhotoPages() ? `${state.menuFormat === "duo" ? "Beverages, then desserts" : includesBeverages() ? "Beverages only" : "Desserts only"}. ${mixed ? "Save as PDF to preserve each page size." : `Save as PDF in ${effectivePaperLabel()} with margins set to None.`}` :
      paper === "phone"
        ? "The phone card prints on narrow pages. A4 fits the whole menu on one page."
        : paper === "a5"
        ? "A5 prints two columns per page, sized for a table card or a folded menu."
        : "Saving a PDF? Set margins to None. The ground prints even with background graphics off.";
  }
  const printSize = isLandscape() ? "a4-wide" : paper;
  [["a4Rule", "a4"], ["a4WideRule", "a4-wide"], ["a5Rule", "a5"], ["phoneRule", "phone"]].forEach(([id, size]) => {
    const rule = byId(id);
    if (rule) rule.media = !usesPhotoPages() && printSize === size ? "print" : "not all";
  });
  applyZoom();
  saveEdits();
  if (window.afterRender) window.afterRender();
}

function sheetWidthPx(art) {
  const paper = PAPER[art.dataset.paper];
  return (art.dataset.orientation === "landscape" ? paper.h : paper.w) * PX;
}

function applyZoom() {
  const canvas = byId("canvas");
  if (!canvas.clientWidth) return;
  const cs = getComputedStyle(canvas);
  const avail = Math.max(1, canvas.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
  // Scale with a transform, not CSS zoom: zoom re-lays the text at another
  // size, so rows came out taller on screen than on paper and the last
  // drinks could spill. A transform shows exactly the printed layout.
  canvas.querySelectorAll(".sheet-wrap").forEach((w) => {
    const sheet = w.firstElementChild;
    if (!sheet) return;
    const z = state.zoom ?? Math.min(1.1, avail / sheetWidthPx(sheet));
    scaleSheetWrap(w, z);
  });
  byId("zoomLabel").textContent = state.zoom ? `${Math.round(state.zoom * 100)}%` : "Fit";
  window.refreshBlockPlacement?.();
}

function scaleSheetWrap(w, z) {
  const sheet = w.firstElementChild;
  if (!sheet) return;
  w.style.removeProperty("zoom");
  sheet.style.setProperty("transform-origin", "0 0");
  sheet.style.setProperty("transform", `scale(${z})`);
  // Use fractional CSS dimensions so the outermost paper pixels don't clip.
  const cs = getComputedStyle(sheet);
  w.style.setProperty("width", `${parseFloat(cs.width) * z}px`);
  w.style.setProperty("height", `${parseFloat(cs.height) * z}px`);
  w.classList.add("is-scaled");
}

/* ---------------- controls ---------------- */

function showTemplatePreview(name) {
  if (typeof closeBar === "function") closeBar();
  window.closeBlockPlacement?.();
  state.zoom = null;
  syncUI();
  saveEdits(true);
  if (window.matchMedia("(max-width: 980px)").matches) {
    window.setMobileView?.("preview", { keepScroll: true });
    window.scrollTo(0, 0);
    byId("stageMeta").focus({ preventScroll: true });
  }
  const canvas = byId("canvas");
  canvas.scrollTop = 0;
  canvas.scrollLeft = 0;
  toast(`${name} is on the preview.`);
}

function renderPresets() {
  byId("presets").innerHTML = PRESETS.map(
    (p, i) => `<button class="preset${p.id === state.preset ? " is-active" : ""}" data-preset="${p.id}" aria-pressed="${p.id === state.preset}">
      <span class="preset__num">${String(i + 1).padStart(2, "0")}</span>
      <span><span class="preset__name">${esc(p.name)}</span><span class="preset__note">${esc(p.note)}</span></span>
      <span class="preset__sw" data-ground="${lookOf(p.id).ground}" data-accent="${lookOf(p.id).accent}" data-cat-style="${lookOf(p.id).catStyle}" aria-hidden="true"><i></i></span>
    </button>`
  ).join("");

  byId("presets").querySelectorAll(".preset").forEach((b) =>
    b.addEventListener("click", () => {
      const id = b.dataset.preset;
      saveEdits(true);
      applyPreset(id);
      showTemplatePreview(PRESETS.find((p) => p.id === state.preset).name);
      if (!window.matchMedia("(max-width: 980px)").matches) {
        byId("presets").querySelector(`[data-preset="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
      }
    })
  );
}

/* ---------------- content editing ---------------- */

/* Edits are kept in this browser, so a reload or a closed tab keeps the work.
   Storage can be blocked (a preview frame, private mode); then edits simply
   last for the session. A file export carries a design to another device. */
const STORE_KEY = "lmit-sheet-v1";
const DESIGN_KEYS = [...Object.keys(BASE_LOOK), "preset", "templateName", "paper", "lang", "numbers", "noteOn", "showPlace",
  "tagline", "taglineText", "socialIG", "socialTT", "qr", "qrLook", "qrLogo", "qrSize", "qrColor", "qrCap", "qrPos", "showHours", "feature", "approved", "itemDescriptions",
  ...Object.keys(BREW_DEFAULTS), ...Object.keys(DUO_DEFAULTS), "editTarget"];
const PROFILE_KEYS = DESIGN_KEYS.filter((key) => !["menuFormat", "editTarget"].includes(key));
const PROFILE_DEFAULTS = Object.fromEntries(PROFILE_KEYS.map((key) => [key, state[key]]));
// Keep page-fit settings and section content local, even when the visual template is linked.
const LOCAL_LOOK_KEYS = new Set(["hotMode", "cols", "flow", "density", "catGap", "arpos", "translationGap", "logo", "itemTypeSize", "scale"]);
const LINKED_LOOK_KEYS = [...Object.keys(BASE_LOOK).filter((key) => !LOCAL_LOOK_KEYS.has(key)),
  "preset", "templateName", "approved", "lang", "qr", "qrLook", "qrLogo", "qrSize", "qrColor", "qrCap", "qrPos"];
const QR_TEXT_KEYS = ["qrUrl", "qrCapEn", "qrCapAr"];
let profiles = {};
const history = { past: [], future: [], last: null, busy: false };

function captureProfile() {
  return { design: Object.fromEntries(PROFILE_KEYS.map((key) => [key, state[key]])), brand: { ...BRAND }, social: { ...SOCIAL } };
}

function linkedProfile(profile, current) {
  if (state.styleTarget !== "both") return profile;
  return {
    ...profile,
    design: { ...profile?.design, ...Object.fromEntries(LINKED_LOOK_KEYS.map((key) => [key, current.design[key]])) },
    brand: { ...profile?.brand, ...Object.fromEntries(QR_TEXT_KEYS.map((key) => [key, current.brand[key]])) }
  };
}

function availablePreset(id, heritage) {
  if (PRESETS.some((p) => p.id === id)) return id;
  return /^h-/.test(String(id)) && heritage && typeof heritage === "object" &&
    PRESETS.some((p) => p.id === "heritage") ? "heritage" : "classic";
}

function applyProfile(profile) {
  const design = profile?.design || {};
  PROFILE_KEYS.forEach((key) => (state[key] = design[key] ?? PROFILE_DEFAULTS[key]));
  state.preset = availablePreset(state.preset);
  if (!Object.hasOwn(PAPER, state.paper)) state.paper = "a4";
  if (state.duoOrientation !== "landscape") state.duoOrientation = "portrait";
  if (!["auto", "2", "3", "4"].includes(state.sectionColumns)) state.sectionColumns = "auto";
  Object.keys(BRAND).forEach((key) => delete BRAND[key]);
  Object.assign(BRAND, ORIGINAL_BRAND, profile?.brand);
  Object.assign(SOCIAL, ORIGINAL_SOCIAL, profile?.social);
  if (!BRAND.qrUrl || BRAND.qrUrl === "https://l.lmitcafe.workers.dev/") BRAND.qrUrl = "https://maps.app.goo.gl/Wo3iYXSmp9XaVnyAA";
}

function seedProfiles(legacy, legacyFormat) {
  return Object.fromEntries(SCOPES.map((kind) => {
    const design = { ...legacy.design };
    if (kind !== "classic") design.paper = "a4";
    if (kind === "beverages") design.hotMode = false; // the previous beverage layout did not draw a hot card
    if (kind === "desserts" && legacyFormat === "duo") design.feature = false;
    return [kind, { design, brand: { ...legacy.brand }, social: { ...legacy.social } }];
  }));
}

function withProfile(kind, render) {
  if (kind === activeScope()) return render();
  const current = captureProfile();
  try {
    applyProfile(linkedProfile(profiles[kind], current));
    return render();
  } finally {
    applyProfile(current);
  }
}

function switchEditor(format, target = state.editTarget) {
  if (state.menuFormat === format && state.editTarget === target) return;
  saveEdits(true);
  if (typeof closeBar === "function") closeBar();
  const current = captureProfile();
  profiles[activeScope()] = current;
  state.menuFormat = format;
  state.editTarget = target;
  applyProfile(linkedProfile(profiles[activeScope()], current));
  state.zoom = null;
  refreshAll();
  saveEdits(true);
}

function snapshot() {
  const { design, brand, social } = captureProfile();
  const savedProfiles = { ...profiles, [activeScope()]: { design, brand, social } };
  return JSON.stringify({ v: 1, design: { ...design, menuFormat: state.menuFormat, editTarget: state.editTarget, styleTarget: state.styleTarget },
    cats: CATEGORIES, social, brand, profiles: savedProfiles, blockPlacement: state.blockPlacement || {} });
}

function restore(json) {
  let data;
  try {
    data = typeof json === "string" ? JSON.parse(json) : json;
  } catch (e) {
    return false;
  }
  if (!data || data.v !== 1 || !Array.isArray(data.cats)) return false;
  const design = data.design || {};
  state.menuFormat = [...SCOPES, "duo"].includes(design.menuFormat) ? design.menuFormat : "classic";
  state.editTarget = design.editTarget === "desserts" ? "desserts" : "beverages";
  state.styleTarget = design.styleTarget === "active" ? "active" : "both";
  state.blockPlacement = normalizeBlockPlacement(data.blockPlacement);
  profiles = seedProfiles({ design, brand: data.brand, social: data.social }, state.menuFormat);
  SCOPES.forEach((kind) => {
    if (data.profiles?.[kind]?.design) profiles[kind] = data.profiles[kind];
    const profile = profiles[kind];
    profiles[kind] = { ...profile, design: { ...profile.design,
      preset: availablePreset(profile.design.preset, data.heritage) } };
  });
  applyProfile(profiles[activeScope()]);
  CATEGORIES.length = 0;
  data.cats.forEach((c) =>
    CATEGORIES.push({ ...c, items: (c.items || []).map((it) => ({
      ...originalItemMetadata(it),
      ...it
    })) })
  );
  return true;
}

let saveTimer;
function saveEdits(immediate = false) {
  if (history.busy) return;
  clearTimeout(saveTimer);
  const record = () => {
    const snap = snapshot();
    if (snap === history.last) return;
    if (history.last !== null) {
      history.past.push(history.last);
      if (history.past.length > 80) history.past.shift();
      history.future.length = 0;
    }
    history.last = snap;
    try {
      localStorage.setItem(STORE_KEY, snap);
    } catch (e) {
      /* storage blocked: keep the session copy only */
    }
    syncHistoryButtons();
  };
  if (immediate) record();
  else saveTimer = setTimeout(record, 300);
}

function loadEdits() {
  let saved = null;
  try {
    saved = localStorage.getItem(STORE_KEY);
  } catch (e) {
    saved = null;
  }
  const ok = saved && restore(saved);
  if (!ok) profiles = seedProfiles(captureProfile(), "classic");
  history.last = snapshot();
  return Boolean(ok);
}

function refreshAll() {
  syncFeatureFields();
  renderSocialFields();
  renderCatsEditor();
  renderItemsEditor();
  syncUI();
}

function stepHistory(dir) {
  const from = dir < 0 ? history.past : history.future;
  const to = dir < 0 ? history.future : history.past;
  if (!from.length) return;
  clearTimeout(saveTimer);
  to.push(history.last);
  history.last = from.pop();
  history.busy = true;
  restore(history.last);
  refreshAll();
  history.busy = false;
  try {
    localStorage.setItem(STORE_KEY, history.last);
  } catch (e) {
    /* storage blocked */
  }
  syncHistoryButtons();
  toast(dir < 0 ? "Undone." : "Redone.");
}

function syncHistoryButtons() {
  const u = byId("undoBtn");
  const r = byId("redoBtn");
  if (u) u.disabled = !history.past.length;
  if (r) r.disabled = !history.future.length;
}

function exportDesign() {
  const blob = new Blob([snapshot()], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `lmit-menu-sheet-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast("Design saved as a file. Open it here on any device to carry on.");
}

function importDesign(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    if (restore(String(reader.result))) {
      refreshAll();
      saveEdits(true);
      toast("Design opened from the file.");
    } else {
      toast("That file is not a saved menu sheet.");
    }
  };
  reader.readAsText(file);
}

/* Named looks the owner keeps. Only the design settings are stored, so applying
   one never touches names or prices. */
const MINE_KEY = "lmit-sheet-designs-v1";
let mine = [];
function readMine() {
  try {
    const list = JSON.parse(localStorage.getItem(MINE_KEY) || "[]");
    mine = Array.isArray(list) ? list.filter((d) => d && d.name && d.look) : [];
  } catch (e) {
    mine = mine || [];
  }
}
function writeMine() {
  try {
    localStorage.setItem(MINE_KEY, JSON.stringify(mine));
  } catch (e) {
    /* storage blocked: the list lasts for the session */
  }
}
function currentLook() {
  const keys = [...Object.keys(BASE_LOOK), "preset", "paper", "lang", "numbers", "hotMode",
    "duoOrientation", "sectionColumns", "dessertLayout", "dessertFraming", "dessertQuality",
    "dessertBalance", "dessertFit", "beveragePhotos", "contHead", "duoDescriptions", "itemDescriptions",
    "qr", "qrLook", "qrLogo", "qrSize", "qrColor", "qrCap", "qrPos"];
  const look = Object.fromEntries(keys.map((key) => [key, state[key]]));
  look.qrText = Object.fromEntries(QR_TEXT_KEYS.map((key) => [key, BRAND[key]]));
  look.blockPlacement = Object.fromEntries(Object.entries(state.blockPlacement || {}).filter(([key]) => key.startsWith(`${state.preset}|`)));
  return look;
}

function applySavedLook(look, name = null) {
  // Apply only supported design settings, never menu content or the editing scope.
  const keys = Object.keys(currentLook()).filter((key) => !["qrText", "blockPlacement"].includes(key));
  const preset = availablePreset(look.preset, look.heritage);
  Object.assign(state, lookOf(preset));
  keys.forEach((key) => {
  if (look[key] != null) state[key] = look[key];
  });
  state.preset = preset;
  if (look.blockPlacement) {
    state.blockPlacement = { ...Object.fromEntries(Object.entries(state.blockPlacement || {}).filter(([key]) => !key.startsWith(`${preset}|`))),
      ...normalizeBlockPlacement(look.blockPlacement) };
  }
  state.templateName = name;
  state.approved = false;
  if (!Object.hasOwn(PAPER, state.paper)) state.paper = "a4";
  for (const key of QR_TEXT_KEYS) {
    if (typeof look.qrText?.[key] === "string") BRAND[key] = look.qrText[key];
  }
}
function renderMine() {
  const box = byId("mineList");
  if (!box) return;
  box.innerHTML = mine.length
    ? mine
        .map(
          (d, i) => `<div class="mine__row">
        <button class="mine__apply" data-mine="${i}" title="Apply this design">${esc(d.name)}<small>${esc(
            (PRESETS.find((p) => p.id === availablePreset(d.look.preset, d.look.heritage)) || PRESETS[0]).name
          )} · ${esc(d.look.heritage ? `A4 ${d.look.heritage.layout?.orientation === "landscape" ? "landscape" : "portrait"}` : PAPER_LABEL[d.look.paper] || "")}</small></button>
        <button class="ed__btn ed__btn--del" data-mine-del="${i}" aria-label="Remove ${esc(d.name)}">×</button>
      </div>`
        )
        .join("")
    : `<p class="note note--tight">Nothing kept yet.</p>`;
}
function wireMine() {
  readMine();
  renderMine();
  const save = () => {
    const name = byId("mineName").value.trim() || `Design ${mine.length + 1}`;
    const at = mine.findIndex((d) => d.name.toLowerCase() === name.toLowerCase());
    const entry = { name, look: currentLook() };
    if (at >= 0) mine[at] = entry;
    else mine.push(entry);
    writeMine();
    renderMine();
    byId("mineName").value = "";
    toast(at >= 0 ? `${name} updated.` : `${name} saved in Saved templates.`);
  };
  byId("mineSave").addEventListener("click", save);
  byId("mineName").addEventListener("keydown", (e) => {
    if (e.key === "Enter") save();
  });
  byId("mineList").addEventListener("click", (e) => {
    const apply = e.target.closest("[data-mine]");
    const del = e.target.closest("[data-mine-del]");
    if (apply) {
      const d = mine[+apply.dataset.mine];
      if (!d) return;
      saveEdits(true);
      applySavedLook(d.look, d.name);
      showTemplatePreview(d.name);
      renderMine();
      if (!window.matchMedia("(max-width: 980px)").matches) {
        byId("mineList").querySelector(`[data-mine="${apply.dataset.mine}"]`)?.focus({ preventScroll: true });
      }
    }
    if (del) {
      const [gone] = mine.splice(+del.dataset.mineDel, 1);
      writeMine();
      renderMine();
      if (gone) toast(`${gone.name} removed from Saved templates.`);
    }
  });
}

/* Saved prices can drift from the dashboard. This copies the live price onto
   every saved item whose English or Arabic name matches a catalog product. */
function pullLivePrices() {
  const live = new Map();
  ORIGINAL_CATS.forEach((c) =>
    c.items.forEach((it) => {
      if (it.en) live.set("en:" + it.en.trim().toLowerCase(), it.price);
      if (it.ar) live.set("ar:" + it.ar.trim(), it.price);
    })
  );
  let changed = 0;
  CATEGORIES.forEach((c) =>
    c.items.forEach((it) => {
      const key = live.has("en:" + String(it.en || "").trim().toLowerCase())
        ? "en:" + String(it.en).trim().toLowerCase()
        : "ar:" + String(it.ar || "").trim();
      if (live.has(key) && live.get(key) !== it.price) {
        it.price = live.get(key);
        changed += 1;
      }
    })
  );
  renderItemsEditor();
  renderCanvas();
  toast(changed ? `${changed} price${changed > 1 ? "s" : ""} updated from the live menu.` : "Every price already matches the live menu.");
}

let renderTimer;
function rerenderSheet() {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(() => renderCanvas(), 220);
}

function renderSocialFields() {
  if (byId("placeEn")) byId("placeEn").value = BRAND.place;
  if (byId("placeAr")) byId("placeAr").value = BRAND.placeAr;
  if (byId("menuEn")) byId("menuEn").value = BRAND.menuEn;
  if (byId("menuAr")) byId("menuAr").value = BRAND.menuAr;
  if (byId("noteEn")) byId("noteEn").value = BRAND.noteEn || "";
  if (byId("noteAr")) byId("noteAr").value = BRAND.noteAr || "";
  byId("igHandle").value = SOCIAL.instagram;
  byId("ttHandle").value = SOCIAL.tiktok;
  byId("taglineText").value = state.taglineText || TAGLINE;
  byId("showIG").checked = state.socialIG;
  byId("showTT").checked = state.socialTT;
  byId("showTagline").checked = state.tagline;
}

function renderCatsEditor() {
  const el = byId("catsEditor");
  if (!el) return;
  el.innerHTML = CATEGORIES.map(
    (c, ci) => `<div class="catrow">
      <input class="ed__in" data-ci="${ci}" data-ck="en" value="${esc(c.en)}" placeholder="Category" aria-label="Category name">
      <input class="ed__in ed__in--ar" data-ci="${ci}" data-ck="ar" value="${esc(c.ar)}" placeholder="القسم" aria-label="Arabic category name">
      <button class="ed__btn" data-cmove="-1" data-ci="${ci}" aria-label="Move category up">↑</button>
      <button class="ed__btn" data-cmove="1" data-ci="${ci}" aria-label="Move category down">↓</button>
      <label class="switch switch--mini" title="Hide this category on the sheet">
        <input type="checkbox" data-chide="1" data-ci="${ci}" ${c.hidden ? "checked" : ""} aria-label="Hide category">
        <span></span>
      </label>
      <label class="catrow__desserts"><input type="checkbox" data-dessert-section data-ci="${ci}" ${isDesserts(c) ? "checked" : ""}> Include in dessert pages</label>
    </div>`
  ).join("");
}

function renderItemsEditor() {
  const box = byId("itemsEditor");
  const wasOpen = [...box.querySelectorAll("details.ed")].map((d) => d.open);
  const isOpen = (ci) => (wasOpen.length ? Boolean(wasOpen[ci]) : ci === 0);
  const openDescription = new Set([...box.querySelectorAll(".ed__details[open]")].map((el) => el.dataset.details));
  const openPlacement = new Set([...box.querySelectorAll(".ed__placement[open]")].map((el) => el.dataset.details));
  box.innerHTML = CATEGORIES.map(
    (c, ci) => `<details class="ed" data-ed-category="${ci}" ${inActiveSection(c) ? "" : "hidden"} ${isOpen(ci) ? "open" : ""}>
      <summary class="ed__head"><span>${esc(c.en)}</span><span class="ed__count">${c.items.length}</span></summary>
      <div class="ed__rows">
        ${(activeScope() === "desserts" && isDesserts(c) ? dessertOrder(c) : c.items.map((it, index) => ({ it, index })))
          .map(
            ({ it, index: ii }) => `<div class="ed__row${it.off ? " is-off" : ""}" data-ed-item="${ii}">
              <input class="ed__in" data-ci="${ci}" data-ii="${ii}" data-k="en" value="${esc(it.en)}" placeholder="Name" aria-label="Name">
              <input class="ed__in ed__in--ar" data-ci="${ci}" data-ii="${ii}" data-k="ar" value="${esc(it.ar)}" placeholder="الاسم" aria-label="Arabic name">
              <input class="ed__in ed__in--p" data-ci="${ci}" data-ii="${ii}" data-k="price" value="${it.price === "" ? "" : it.price}" inputmode="decimal" placeholder="0" aria-label="Price">
              ${activeScope() === "desserts" ? "" : `<button class="ed__btn" data-move="-1" data-ci="${ci}" data-ii="${ii}" aria-label="Move up">↑</button>
              <button class="ed__btn" data-move="1" data-ci="${ci}" data-ii="${ii}" aria-label="Move down">↓</button>`}
              <button class="ed__btn" data-dup="1" data-ci="${ci}" data-ii="${ii}" aria-label="Duplicate">⧉</button>
              <button class="ed__btn ed__btn--tag${it.tag ? " is-on" : ""}" data-tag="1" data-ci="${ci}" data-ii="${ii}" title="${it.tag ? `Label: ${TAGS[it.tag].en}. Click for the next label` : "Add a label: New, Signature or Seasonal"}" aria-label="Item label">${it.tag ? esc(TAGS[it.tag].en.charAt(0)) : "★"}</button>
              <button class="ed__btn ed__btn--off${it.off ? " is-on" : ""}" data-off="1" data-ci="${ci}" data-ii="${ii}" title="${it.off ? "Hidden from the sheet. Click to show" : "Hide from the sheet, keep in the list"}" aria-pressed="${it.off ? "true" : "false"}" aria-label="Hide item">${it.off ? "○" : "●"}</button>
              <button class="ed__btn ed__btn--del" data-del="1" data-ci="${ci}" data-ii="${ii}" aria-label="Remove">×</button>
              <details class="ed__details" data-details="${ci}/${ii}" ${openDescription.has(`${ci}/${ii}`) ? "open" : ""}>
                <summary>Description${it.descEn || it.descAr ? " · Added" : ""}</summary>
                <label class="field"><span>English description</span><textarea class="ed__in" data-ci="${ci}" data-ii="${ii}" data-k="descEn" maxlength="280" rows="2">${esc(it.descEn ?? "")}</textarea></label>
                <label class="field"><span>Arabic description</span><textarea class="ed__in" data-ci="${ci}" data-ii="${ii}" data-k="descAr" maxlength="280" rows="2" lang="ar" dir="rtl">${esc(it.descAr ?? "")}</textarea></label>
              </details>
              ${activeScope() === "desserts" && isDesserts(c) ? `<details class="ed__details ed__placement" data-details="${ci}/${ii}" ${openPlacement.has(`${ci}/${ii}`) ? "open" : ""}>
                <summary>Placement</summary>
                ${dessertPlacementFields(c, ci, ii, `sidebar-${ci}-${ii}`)}
              </details>` : ""}
            </div>`
          )
          .join("")}
        <button class="ed__add" data-add="${ci}">+ Add item</button>
      </div>
    </details>`
  ).join("");
  filterItemEditor();
}

const hasCopy = (value) => String(value ?? "").trim() !== "";
const DRAFT_CHECKS = {
  translation: (it) => !hasCopy(it.en) || !hasCopy(it.ar),
  price: (it) => !hasCopy(it.price),
  description: (it) => !hasCopy(it.descEn) || !hasCopy(it.descAr)
};

function syncDraftCounts() {
  const items = CATEGORIES.filter((c) => inActiveSection(c) && !c.hidden)
    .flatMap((c) => c.items.filter((it) => !it.off));
  document.querySelectorAll("[data-audit-count]").forEach((badge) => {
    badge.textContent = items.filter(DRAFT_CHECKS[badge.dataset.auditCount]).length;
  });
}

function filterItemEditor() {
  const normalize = (value) => String(value ?? "").normalize("NFKD").replace(/\p{M}|\u0640/gu, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").toLowerCase().trim();
  const words = normalize(byId("itemSearch").value).split(/\s+/).filter(Boolean);
  const visibility = byId("itemVisibility").value;
  const filtered = words.length > 0 || visibility !== "all";
  let total = 0;
  byId("itemsEditor").querySelectorAll("[data-ed-category]").forEach((group) => {
    const cat = CATEGORIES[+group.dataset.edCategory];
    let count = 0;
    group.querySelectorAll("[data-ed-item]").forEach((row) => {
      const it = cat.items[+row.dataset.edItem];
      const searchable = normalize([it.en, it.ar, it.descEn, it.descAr, cat.en, cat.ar].join(" "));
      const hidden = Boolean(cat.hidden || it.off);
      const check = DRAFT_CHECKS[visibility];
      const match = words.every((word) => searchable.includes(word)) &&
        (visibility === "all" || (check ? !hidden && check(it) : hidden === (visibility === "hidden")));
      row.hidden = !match;
      if (match) count += 1;
    });
    const inScope = inActiveSection(cat);
    group.hidden = !inScope || (filtered && count === 0);
    if (filtered) {
      if (!Object.hasOwn(group.dataset, "wasOpen")) group.dataset.wasOpen = String(group.open);
      if (!group.hidden) group.open = true;
    } else if (Object.hasOwn(group.dataset, "wasOpen")) {
      group.open = group.dataset.wasOpen === "true";
      delete group.dataset.wasOpen;
    }
    group.querySelector(".ed__count").textContent = filtered ? `${count}/${cat.items.length}` : cat.items.length;
    if (inScope) total += count;
  });
  const status = byId("itemSearchStatus");
  status.hidden = !filtered;
  status.textContent = total ? `${total} matching ${total === 1 ? "item" : "items"}` : "No items match this search or filter.";
  syncDraftCounts();
}

function wireContent() {
  byId("itemSearch").addEventListener("input", filterItemEditor);
  byId("itemVisibility").addEventListener("change", filterItemEditor);
  byId("itemsEditor").addEventListener("change", (e) => {
    if (e.target.matches(".ed__in")) {
      const { ci, k } = e.target.dataset;
      if (activeScope() === "desserts" && (k === "en" || k === "ar")) {
        byId("itemsEditor").querySelectorAll(`[data-ed-category="${ci}"] .ed__placement`).forEach((panel) => {
          const ii = +panel.closest("[data-ed-item]").dataset.edItem;
          panel.querySelector(".placement").outerHTML = dessertPlacementFields(CATEGORIES[+ci], +ci, ii, `sidebar-${ci}-${ii}`);
        });
      }
      filterItemEditor();
    }
    else if (e.target.matches("[data-placement]")) updateDessertPlacement(e.target);
  });
  [...BREW_FIELDS, ...DUO_TITLE_FIELDS].forEach((key) => byId(key).addEventListener("input", (e) => {
    BRAND[key] = e.target.value;
    if (key.startsWith("dessertFeat") && e.target.value.trim() && !state.dessertFeature) {
      state.dessertFeature = true;
      syncBools();
    }
    rerenderSheet();
  }));
  byId("catsEditor").addEventListener("input", (e) => {
    const el = e.target.closest(".ed__in");
    if (!el) return;
    const ci = +el.dataset.ci;
    const cat = CATEGORIES[ci];
    if (!cat) return;
    cat[el.dataset.ck] = el.value;
    const dessert = el.closest(".catrow")?.querySelector("[data-dessert-section]");
    if (dessert) dessert.checked = isDesserts(cat);
    const head = byId("itemsEditor").querySelector(`[data-ed-category="${ci}"] .ed__head span`);
    if (head) head.textContent = cat.en;
    filterItemEditor();
    saveEdits();
    rerenderSheet();
  });

  byId("catsEditor").addEventListener("click", (e) => {
    const mv = e.target.closest("[data-cmove]");
    if (!mv) return;
    const i = +mv.dataset.ci;
    const j = i + (+mv.dataset.cmove);
    if (j < 0 || j >= CATEGORIES.length) return;
    [CATEGORIES[i], CATEGORIES[j]] = [CATEGORIES[j], CATEGORIES[i]];
    saveEdits();
    renderCatsEditor();
    renderItemsEditor();
    renderCanvas();
  });

  byId("catsEditor").addEventListener("change", (e) => {
    const section = e.target.closest("[data-dessert-section]");
    if (section) {
      const cat = CATEGORIES[+section.dataset.ci];
      if (cat) cat.dessertSection = section.checked;
      filterItemEditor();
      renderCanvas();
      return;
    }
    const hide = e.target.closest("[data-chide]");
    if (!hide) return;
    const cat = CATEGORIES[+hide.dataset.ci];
    if (!cat) return;
    cat.hidden = hide.checked;
    filterItemEditor();
    saveEdits();
    renderCanvas();
    toast(hide.checked ? `${cat.en} is hidden from the sheet.` : `${cat.en} is back on the sheet.`);
  });

  byId("addCat").addEventListener("click", () => {
    CATEGORIES.push({ id: `custom-${Date.now()}`, en: "New category", ar: "قسم جديد", items: [],
      ...(usesPhotoPages() ? { dessertSection: activeScope() === "desserts" } : {}) });
    saveEdits();
    renderCatsEditor();
    renderItemsEditor();
    renderCanvas();
    toast("Category added. Rename it and add its items.");
  });

  ["noteEn", "noteAr"].forEach((id) =>
    byId(id).addEventListener("input", (e) => {
      BRAND[id] = e.target.value;
      if (e.target.value.trim() && !state.noteOn) {
        state.noteOn = true;
        syncBools();
      }
      rerenderSheet();
    })
  );
  byId("livePrices").addEventListener("click", pullLivePrices);

  ["placeEn", "placeAr", "menuEn", "menuAr"].forEach((id) =>
    byId(id).addEventListener("input", (e) => {
      if (id === "placeEn") BRAND.place = e.target.value;
      else if (id === "placeAr") BRAND.placeAr = e.target.value;
      else if (id === "menuEn") BRAND.menuEn = e.target.value;
      else BRAND.menuAr = e.target.value;
      saveEdits();
      rerenderSheet();
    })
  );

  byId("showPlace").addEventListener("change", (e) => {
    state.showPlace = e.target.checked;
    saveEdits();
    renderCanvas();
  });

  byId("numbersOn").addEventListener("change", (e) => {
    state.numbers = e.target.checked;
    saveEdits();
    renderCanvas();
  });

  const shiftPrices = (dir) => {
    const step = Number(byId("priceStep").value) || 0;
    if (!step) return;
    let touched = 0;
    CATEGORIES.filter(inActiveSection).forEach((c) =>
      c.items.forEach((it) => {
        if (it.price === "" || it.price === null || it.price === undefined) return;
        it.price = Math.max(0, Math.round((Number(it.price) + dir * step) * 100) / 100);
        touched += 1;
      })
    );
    saveEdits();
    renderItemsEditor();
    renderCanvas();
    toast(`${dir > 0 ? "Added" : "Took off"} ${step} on ${touched} prices.`);
  };
  byId("pricePlus").addEventListener("click", () => shiftPrices(1));
  byId("priceMinus").addEventListener("click", () => shiftPrices(-1));

  byId("itemsEditor").addEventListener("input", (e) => {
    const el = e.target.closest(".ed__in");
    if (!el) return;
    const it = CATEGORIES[+el.dataset.ci].items[+el.dataset.ii];
    if (!it) return;
    const k = el.dataset.k;
    it[k] = k === "price" ? (el.value.trim() === "" ? "" : Number(el.value) || 0) : el.value;
    if (k === "descEn" || k === "descAr") el.closest(".ed__details").querySelector("summary").textContent =
      `Description${it.descEn || it.descAr ? " · Added" : ""}`;
    saveEdits();
    rerenderSheet();
  });

  byId("itemsEditor").addEventListener("click", (e) => {
    const add = e.target.closest("[data-add]");
    const del = e.target.closest("[data-del]");
    const mv = e.target.closest("[data-move]");
    const dup = e.target.closest("[data-dup]");
    const tag = e.target.closest("[data-tag]");
    const off = e.target.closest("[data-off]");

    if (tag || off) {
      const btn = tag || off;
      const it = CATEGORIES[+btn.dataset.ci].items[+btn.dataset.ii];
      if (tag) it.tag = TAG_ORDER[(TAG_ORDER.indexOf(it.tag || "") + 1) % TAG_ORDER.length];
      else it.off = !it.off;
      renderItemsEditor();
      renderCanvas();
      if (tag) toast(it.tag ? `${it.en || "Item"} is labelled ${TAGS[it.tag].en}.` : `${it.en || "Item"} has no label.`);
      return;
    }

    if (dup) {
      const list = CATEGORIES[+dup.dataset.ci].items;
      const i = +dup.dataset.ii;
      list.splice(i + 1, 0, { ...list[i] });
      saveEdits();
      renderItemsEditor();
      renderCanvas();
      return;
    }

    if (add) {
      const list = CATEGORIES[+add.dataset.add].items;
      list.push({ en: "", ar: "", price: "" });
      saveEdits();
      renderItemsEditor();
      renderCanvas();
      return;
    }
    if (del) {
      const list = CATEGORIES[+del.dataset.ci].items;
      list.splice(+del.dataset.ii, 1);
      saveEdits();
      renderItemsEditor();
      renderCanvas();
      return;
    }
    if (mv) {
      const list = CATEGORIES[+mv.dataset.ci].items;
      const i = +mv.dataset.ii;
      const j = i + (+mv.dataset.move);
      if (j < 0 || j >= list.length) return;
      [list[i], list[j]] = [list[j], list[i]];
      saveEdits();
      renderItemsEditor();
      renderCanvas();
    }
  });

  ["igHandle", "ttHandle", "taglineText"].forEach((id) =>
    byId(id).addEventListener("input", (e) => {
      if (id === "igHandle") SOCIAL.instagram = e.target.value.trim();
      else if (id === "ttHandle") SOCIAL.tiktok = e.target.value.trim();
      else state.taglineText = e.target.value;
      saveEdits();
      rerenderSheet();
    })
  );

  [
    ["showIG", "socialIG"],
    ["showTT", "socialTT"],
    ["showTagline", "tagline"]
  ].forEach(([id, key]) =>
    byId(id).addEventListener("change", (e) => {
      state[key] = e.target.checked;
      saveEdits();
      renderCanvas();
    })
  );

  byId("resetContent").addEventListener("click", () => {
    const otherSections = CATEGORIES.filter((cat) => !inActiveSection(cat));
    const retainedIds = new Set(otherSections.map((cat) => cat.id));
    const restored = ORIGINAL_CATS.filter((cat) => inActiveSection(cat) && !retainedIds.has(cat.id));
    const insertAt = CATEGORIES.findIndex(inActiveSection);
    otherSections.splice(insertAt < 0 ? otherSections.length : insertAt, 0, ...structuredClone(restored));
    CATEGORIES.splice(0, CATEGORIES.length, ...otherSections);
    Object.assign(SOCIAL, ORIGINAL_SOCIAL);
    Object.assign(BRAND, ORIGINAL_BRAND);
    DUO_TITLE_FIELDS.forEach((key) => delete BRAND[key]);
    Object.assign(state, BREW_DEFAULTS);
    state.dessertFeature = false;
    syncFeatureFields();
    syncSegments();
    syncBools();
    state.showPlace = true;
    state.taglineText = "";
    state.tagline = true;
    state.socialIG = true;
    state.socialTT = true;
    state.noteOn = false;
    BRAND.noteEn = "";
    BRAND.noteAr = "";
    saveEdits();
    renderSocialFields();
    renderCatsEditor();
    renderItemsEditor();
    renderCanvas();
    toast(usesPhotoPages() ? `${SCOPE_LABEL[activeScope()]} restored from the supplied catalog.` : "Back to the catalog as it was supplied.");
  });
}

function syncSegments() {
  const scope = activeScope();
  byId("sectionEditor").hidden = state.menuFormat !== "duo" || heritageDesignOn();
  byId("layoutBilingual").hidden = state.lang !== "both";
  const copyStyle = byId("copyStyle");
  copyStyle.hidden = state.menuFormat !== "duo" || state.styleTarget !== "active";
  copyStyle.textContent = `Copy style from ${scope === "desserts" ? "Beverages" : "Desserts"}`;
  byId("duoOptions").hidden = !usesPhotoPages();
  byId("orientationOptions").hidden = state.paper !== "a4";
  byId("originalColumns").hidden = usesPhotoPages();
  byId("sectionColumns").hidden = !usesPhotoPages() || state.paper !== "a4";
  byId("categoryFlow").hidden = scope === "desserts";
  byId("duoWords").hidden = !usesPhotoPages();
  byId("classicDescriptions").hidden = usesPhotoPages();
  byId("translationSpacing").hidden = state.lang !== "both";
  byId("beverageTitles").hidden = scope !== "beverages";
  byId("beverageOptions").hidden = scope !== "beverages";
  byId("dessertWords").hidden = scope !== "desserts";
  byId("dessertOptions").hidden = scope !== "desserts";
  byId("brewFeatures").hidden = scope === "desserts";
  byId("hotCardControl").hidden = scope === "desserts";
  byId("resetContent").textContent = usesPhotoPages() ? `Reset ${scope} to the supplied catalog` : "Reset to the supplied catalog";
  byId("catsEditor").dataset.photoPages = String(usesPhotoPages());
  byId("generalPick").hidden = scope === "desserts" && (state.dessertFeature || !state.feature);
  document.querySelectorAll(".seg").forEach((seg) => {
    const key = seg.dataset.opt;
    seg.querySelectorAll("button").forEach((b) => {
      const active = String(state[key]) === b.dataset.value;
      b.classList.toggle("is-active", active);
      if (["brewStyle", "editTarget", "styleTarget"].includes(key) || key in DUO_DEFAULTS) b.setAttribute("aria-pressed", String(active));
    });
  });
  document.querySelectorAll("[data-font-pair]").forEach((b) =>
    b.setAttribute("aria-pressed", String(b.dataset.fontPair === `${state.latin}/${state.arfont}`)));
}

function syncFeatureFields() {
  [...BREW_FIELDS, ...DUO_TITLE_FIELDS].forEach((key) => (byId(key).value = BRAND[key] ?? ""));
}

function syncSocialSwitches() {
  const ig = byId("showIG");
  const tt = byId("showTT");
  const tg = byId("showTagline");
  if (ig) ig.checked = state.socialIG;
  if (tt) tt.checked = state.socialTT;
  if (tg) tg.checked = state.tagline;
  const sp = byId("showPlace");
  const nb = byId("numbersOn");
  if (sp) sp.checked = state.showPlace;
  if (nb) nb.checked = state.numbers;
}

/* Switches marked data-bool="key" map straight onto state[key]. */
function syncBools() {
  document.querySelectorAll("[data-bool]").forEach((el) => (el.checked = Boolean(boolValue(el.dataset.bool))));
}

function syncUI() {
  renderPresets();
  syncSegments();
  syncBools();
  byId("hotMode").checked = state.hotMode;
  syncSocialSwitches();
  const activeDesign = state.templateName || window.templateDisplayName?.() || PRESETS.find((p) => p.id === state.preset).name;
  byId("barTitle").textContent = `${state.menuFormat === "duo" && state.styleTarget === "active" && !heritageDesignOn() ? `${SCOPE_LABEL[activeScope()]} · ` : ""}${activeDesign}`;
  byId("approveBtn").textContent = state.approved ? "Approved" : "Approve design";
  byId("approveBtn").classList.toggle("is-approved", state.approved);
  renderCanvas();
  if (typeof window.afterSync === "function") window.afterSync();
}

function wire() {
  document.querySelectorAll("[data-font-pair]").forEach((b) => b.addEventListener("click", () => {
    [state.latin, state.arfont] = b.dataset.fontPair.split("/");
    syncUI();
  }));
  document.querySelectorAll(".seg").forEach((seg) =>
    seg.querySelectorAll("button").forEach((b) =>
      b.addEventListener("click", () => {
        if (seg.dataset.opt === "menuFormat") {
          const target = usesPhotoPages() && state.menuFormat !== "duo" ? activeScope() : state.editTarget;
          return switchEditor(b.dataset.value, target);
        }
        if (seg.dataset.opt === "editTarget") return switchEditor("duo", b.dataset.value);
        if (seg.dataset.opt === "styleTarget") {
          if (state.styleTarget === b.dataset.value) return;
          saveEdits(true);
          // Start with the same visible template in every section when splitting; later edits are independent.
          if (b.dataset.value === "active") {
            const current = captureProfile();
            SCOPES.filter((kind) => kind !== activeScope()).forEach((kind) => {
              profiles[kind] = linkedProfile(profiles[kind], current);
            });
          }
          state.styleTarget = b.dataset.value;
          syncUI();
          saveEdits(true);
          return;
        }
        const immediate = seg.dataset.opt === "dessertBalance";
        if (immediate) saveEdits(true);
        if (seg.dataset.opt === "duoOrientation" || seg.dataset.opt === "paper") state.zoom = null;
        state[seg.dataset.opt] = b.dataset.value;
        // an A5 card holds two columns; letting categories follow on keeps it to fewer pages
        if (seg.dataset.opt === "paper" && b.dataset.value === "a5" && activeScope() !== "desserts" && state.flow !== "stack") {
          state.flow = "stack";
          toast("A5 lets categories follow on in the column. Category placement can switch it back.");
        }
        syncUI();
        if (immediate) saveEdits(true);
      })
    )
  );

  document.querySelectorAll(".tab").forEach((t) =>
    t.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((x) => {
        x.classList.toggle("is-active", x === t);
        x.setAttribute("aria-selected", String(x === t));
      });
      document.querySelectorAll(".tabpanel").forEach((p) =>
        p.classList.toggle("is-active", p.dataset.panel === t.dataset.tab)
      );
    })
  );

  document.querySelectorAll("[data-bool]").forEach((el) =>
    el.addEventListener("change", () => {
      setBool(el.dataset.bool, el.checked);
      syncUI();
    })
  );

  byId("undoBtn").addEventListener("click", () => stepHistory(-1));
  byId("redoBtn").addEventListener("click", () => stepHistory(1));
  byId("exportBtn").addEventListener("click", exportDesign);
  byId("importBtn").addEventListener("click", () => byId("importFile").click());
  byId("importFile").addEventListener("change", (e) => {
    importDesign(e.target.files[0]);
    e.target.value = "";
  });
  document.addEventListener("keydown", (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z") return;
    if (e.target.closest("input, textarea, select, #photoFrameDialog")) return;
    e.preventDefault();
    stepHistory(e.shiftKey ? 1 : -1);
  });

  byId("hotMode").addEventListener("change", (e) => {
    state.hotMode = e.target.checked;
    renderCanvas();
  });

  byId("zoomIn").addEventListener("click", () => {
    state.zoom = Math.min(1.4, (state.zoom ?? 1) + 0.1);
    applyZoom();
  });
  byId("zoomOut").addEventListener("click", () => {
    state.zoom = Math.max(0.4, (state.zoom ?? 1) - 0.1);
    applyZoom();
  });

  byId("approveBtn").addEventListener("click", () => {
    state.approved = true;
    syncUI();
    toast("Design approved. This direction is now the reference.");
  });

  byId("printBtn").addEventListener("click", () => {
    toast(state.menuFormat === "duo" ? "Opening print. Save as PDF to preserve the two section layouts." :
      `Opening the print dialog. Choose ${effectivePaperLabel()} and margins none.`);
    setTimeout(() => window.print(), 350);
  });

  byId("compareBtn").addEventListener("click", openCompare);
  byId("closeCompare").addEventListener("click", () => (byId("compare").hidden = true));

  window.addEventListener("resize", applyZoom);
  window.addEventListener("resize", layoutCompare);
}

/* ---------------- compare ---------------- */

function layoutCompare() {
  if (byId("compare").hidden) return;
  byId("compareGrid").querySelectorAll(".sheet-wrap").forEach((w) => {
    const sheet = w.firstElementChild;
    if (!sheet) return;
    const avail = w.parentElement.clientWidth;
    if (avail) scaleSheetWrap(w, Math.min(.44, avail / sheetWidthPx(sheet)));
  });
}

function openCompare() {
  const picks = byId("picks");
  const saved = mine.map((d) => ({ id: `saved:${d.name.toLowerCase()}`, name: d.name, look: d.look }));
  const entries = new Map([...PRESETS, ...saved].map((p) => [p.id, p]));
  state.compare = state.compare.filter((id) => entries.has(id));
  const group = (label, list) => list.length ? `<div class="compare__group"><span>${label}</span>${list.map(
    (p) => `<button class="pick${state.compare.includes(p.id) ? " is-on" : ""}" data-id="${esc(p.id)}" aria-pressed="${state.compare.includes(p.id)}">${esc(p.name)}</button>`
  ).join("")}</div>` : "";
  picks.innerHTML = group("Ready made designs", PRESETS) + group("Saved templates", saved);

  picks.querySelectorAll(".pick").forEach((b) =>
    b.addEventListener("click", () => {
      const id = b.dataset.id;
      if (state.compare.includes(id)) state.compare = state.compare.filter((x) => x !== id);
      else state.compare = [...state.compare, id].slice(-3);
      openCompare();
    })
  );

  const grid = byId("compareGrid");
  grid.style.gridTemplateColumns = `repeat(${Math.max(1, state.compare.length)}, minmax(0, 1fr))`;

  grid.innerHTML = state.compare
    .map((id) => {
      const entry = entries.get(id);
      let markup;
      if (id.startsWith("saved:")) {
        const before = { ...state };
        const brand = { ...BRAND };
        try {
          applySavedLook(entry.look);
          markup = RENDERERS[state.preset]();
        } finally {
          Object.assign(state, before);
          Object.assign(BRAND, brand);
        }
      } else {
        markup = RENDERERS[id]();
      }
      const pages = markup.split("</article>").filter((part) => part.includes("<article"));
      const first = pages.find((part) => !part.includes('data-duo="desserts"')) || pages[0];
      const dessert = state.menuFormat === "duo" ? pages.find((part) => part.includes('data-duo="desserts"')) : null;
      const preview = pages.some((part) => part.includes('class="hp '))
        ? pages : [...new Set([first, dessert].filter(Boolean))];
      return `<div class="compare__cell">
        <h3>${esc(entry.name)}</h3>
        <div class="compare__frame">${preview.map((part) => `<div class="sheet-wrap">${part}</article></div>`).join("")}</div>
      </div>`;
    })
    .join("");

  byId("compare").hidden = false;
  layoutCompare();
}

/* ---------------- toast ---------------- */

let toastTimer;
function toast(msg) {
  const el = byId("toast");
  el.textContent = msg;
  el.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-on"), 3800);
}

/* ---------------- start ---------------- */

if (byId("emptyNote")) byId("emptyNote").textContent =
  "V60 Drinks and Espresso exist in the catalog with no products yet, so they are held back rather than printed empty.";
let ORIGINAL_CATS = CATEGORIES.map((c) => ({ ...c, items: c.items.map((it) => ({ ...it })) }));
const ORIGINAL_SOCIAL = { ...SOCIAL };
const ORIGINAL_BRAND = { ...BRAND };

async function bootSheet() {
  const live = await loadCatalog();
  const note = byId("srcNote");
  if (live) {
    CATEGORIES.length = 0;
    live.forEach((c) => CATEGORIES.push(c));
    if (note) note.textContent = "Loaded from the live menu, so prices and availability match the dashboard.";
  } else if (note) {
    note.textContent = "The live menu could not be read, so the sheet is showing the last committed catalog.";
  }

  ORIGINAL_CATS = CATEGORIES.map((c) => ({ ...c, items: c.items.map((it) => ({ ...it })) }));
  Object.assign(ORIGINAL_BRAND, BRAND);

  const restored = loadEdits();
  syncFeatureFields();
  renderCatsEditor();
  wire();
  wireContent();
  wireMine();
  renderSocialFields();
  renderItemsEditor();
  syncUI();
  syncHistoryButtons();
  if (restored) toast("Your last design and edits are back. Reset in Content returns to the live catalog.");
}

bootSheet();

/* A typeface that arrives after the first layout changes how much fits on a
   page, so the sheet is laid out again once the new fonts are in. */
if (document.fonts && document.fonts.addEventListener) {
  let fontTimer = null;
  document.fonts.addEventListener("loadingdone", () => {
    clearTimeout(fontTimer);
    fontTimer = setTimeout(() => {
      if (!byId("canvas").children.length) return;
      renderCanvas();
      if (typeof placeBar === "function") placeBar();
    }, 60);
  });
}
