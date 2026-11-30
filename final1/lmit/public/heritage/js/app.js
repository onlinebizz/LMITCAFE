/* LMIT Heritage Studio: generate, browse, compare, customise and approve
   illustrated menu designs. The owner makes every decision. Nothing is
   selected or approved automatically. */

import { CONCEPTS, PALETTES, FONTS_LATIN, FONTS_ARABIC, FRAMES, TITLES, PHOTO_FRAMES, CORNERS, TEXTURES, DRINK_LAYOUTS, LINES, LANG, PRICE, ROUGH, SLOTS, GROUPS } from "./concepts.js";
import { SCENES, SPOTS, ORNAMENTS, draw } from "./art.js";
import { renderPages, hydrate, fit } from "./render.js";
import { loadState, saveState, uploadsAll, uploadPut, uploadDelete, readImage } from "./store.js";

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[c]);
const clone = (o) => JSON.parse(JSON.stringify(o));
const uid = () => Math.random().toString(36).slice(2, 10);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

/* ---------------- menu content (read only) ---------------- */

const DESSERT_ASSETS = "/sheet/assets/desserts/";
const slugify = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function localDessertImg(en) {
  const cats = typeof CATEGORIES !== "undefined" ? CATEGORIES : [];
  const d = cats.find((c) => c.id === "desserts");
  const hit = d && d.items.find((it) => it.en.toLowerCase() === String(en).toLowerCase());
  return hit && hit.img ? DESSERT_ASSETS + hit.img : "";
}

function mediaPhoto(image) {
  if (!image || !/^[a-f0-9]+$/.test(image.key)) return "";
  const width = Math.max(...(image.widths || []).filter(Number.isSafeInteger));
  if (width > 0) return `/media/${image.key}-${width}.webp`;
  return /^(webp|png|jpg|jpeg)$/.test(image.ext) ? `/media/${image.key}-orig.${image.ext}` : "";
}

/* The two Italiano drinks are owner specified and not catalog products. The
   menu sheet adds them in front of the hot list, and so does this studio. */
function withItalianos(hot) {
  if (hot && !hot.items.some((it) => /italiano/i.test(it.en))) {
    hot.items.unshift(
      { key: "italiano", en: "Italiano", ar: "إيتاليانو", price: 15 },
      { key: "italiano-espresso", en: "Italiano with Espresso", ar: "إيتاليانو مع إسبريسو", price: 17 }
    );
  }
  return hot;
}

function fallbackMenu() {
  const cats = typeof CATEGORIES !== "undefined" ? CATEGORIES : [];
  const map = (c) => c && { en: c.en, ar: c.ar, items: c.items.map((it) => ({ key: slugify(it.en), en: it.en, ar: it.ar, price: it.price, img: it.img ? DESSERT_ASSETS + it.img : "" })) };
  return { hot: map(cats.find((c) => c.id === "hot")), cold: map(cats.find((c) => c.id === "cold")), desserts: map(cats.find((c) => c.id === "desserts")) };
}

async function loadMenu() {
  let m = null;
  try {
    const res = await fetch("/api/menu", { headers: { accept: "application/json" } });
    if (res.ok) {
      const data = await res.json();
      const cats = (data.categories || []).filter((c) => (c.products || []).length);
      const find = (re) => cats.find((c) => re.test(c.slug || "") || re.test(c.name_en || ""));
      const map = (c, photos) => c && {
        en: c.name_en, ar: c.name_ar,
        items: c.products.map((p) => ({
          key: `p${p.id}`, en: p.name_en, ar: p.name_ar, price: p.price,
          img: photos ? localDessertImg(p.name_en) || mediaPhoto(p.image) : ""
        }))
      };
      m = { hot: map(find(/hot/i)), cold: map(find(/cold/i)), desserts: map(find(/dessert/i), true) };
      if (!m.hot || !m.cold || !m.desserts) m = null;
    }
  } catch { m = null; }
  const source = m ? "live" : "saved";
  m = m || fallbackMenu();
  withItalianos(m.hot);
  const brand = typeof BRAND !== "undefined" ? BRAND : { place: "Al Sad, Al Namas", placeAr: "السد، النماص" };
  const social = typeof SOCIAL !== "undefined" ? SOCIAL : { instagram: "lmit_cafe" };
  return { ...m, brand, social, tagline: "Light Moments Inspiration Taste", source };
}

/* ---------------- state ---------------- */

const CONTENT_KEYS = ["hidden", "photos", "stickers", "background", "pages"];
const GROUP_KEYS = {
  palette: ["palette"], type: ["latin", "arabic"], header: ["header"], spots: ["spots"],
  frame: ["frame", "title"], ornament: ["divider", "corners", "texture"], photo: ["photo"],
  layout: ["layout"], hand: ["rough"]
};

function fromConcept(id, palette) {
  const c = CONCEPTS.find((x) => x.id === id) || CONCEPTS[0];
  return { ...clone(c.look), concept: c.id, palette: palette || c.look.palette, mix: [] };
}

function freshDesign(id = "terraces") {
  return { ...fromConcept(id), seed: 1 + Math.floor(Math.random() * 9000), hidden: [], photos: {}, stickers: [], background: { upload: null, opacity: 0.18 }, pages: { drinks: true, desserts: true } };
}

const saved = loadState();
const S = {
  design: saved && saved.design ? saved.design : freshDesign(CONCEPTS[0].id),
  shortlist: (saved && saved.shortlist) || [],
  approved: (saved && saved.approved) || null,
  locks: (saved && saved.locks) || {},
  started: !!(saved && saved.started),
  tab: "concepts",
  view: "design",
  variations: [],
  compare: [],
  scope: "concept",
  past: [],
  future: [],
  picked: null
};
let MENU = null;
let UPLOADS = new Map();

function persist() {
  const ok = saveState({ design: S.design, shortlist: S.shortlist, approved: S.approved, locks: S.locks, started: S.started });
  if (!ok) toast("This browser is out of room. Save a file to keep your work.");
}

function commit(mutator) {
  S.past.push(JSON.stringify(S.design));
  if (S.past.length > 80) S.past.shift();
  S.future = [];
  mutator(S.design);
  S.started = true;
  persist();
  renderAll();
}

function undo() {
  if (!S.past.length) return;
  S.future.push(JSON.stringify(S.design));
  S.design = JSON.parse(S.past.pop());
  persist(); renderAll();
}
function redo() {
  if (!S.future.length) return;
  S.past.push(JSON.stringify(S.design));
  S.design = JSON.parse(S.future.pop());
  persist(); renderAll();
}

function getPath(o, path) { return path.split(".").reduce((a, k) => (a == null ? a : a[k]), o); }
function setPath(o, path, v) {
  const ks = path.split(".");
  const last = ks.pop();
  const t = ks.reduce((a, k) => (a[k] = a[k] ?? {}), o);
  t[last] = v;
}

function applyLook(look, d = S.design) {
  const keep = {};
  CONTENT_KEYS.forEach((k) => (keep[k] = d[k]));
  Object.keys(d).forEach((k) => delete d[k]);
  Object.assign(d, clone(look), keep);
}

const conceptName = (id) => (CONCEPTS.find((c) => c.id === id) || {}).name || id;
function designLabel(d) {
  const base = conceptName(d.concept);
  return d.mix && d.mix.length ? `${base} mixed with ${[...new Set(d.mix)].filter((x) => x !== d.concept).map(conceptName).join(", ") || "new choices"}` : base;
}

/* ---------------- generator ---------------- */

const SPOT_POOL = {
  hot: ["cup", "stack", "pour", "dallah", "finjan", "basil", "rose", "tower"],
  cold: ["iced", "mint", "hibiscus", "peach", "juniper"],
  v60: ["v60", "pour", "dallah"],
  espresso: ["espresso", "cup", "finjan"],
  desserts: ["cake", "cookies", "tiramisu", "rose", "mabkhara", "basil", "juniper"]
};
const TYPE_PAIRS = [["playfair", "amiri"], ["bodoni", "naskh"], ["cormorant", "markazi"], ["marcellus", "messiri"], ["fraunces", "cairo"], ["josefin", "kufi"], ["baskerville", "amiri"], ["jost", "tajawal"], ["marcellus", "notokufi"], ["playfair", "messiri"]];

function randomGroup(d, g, concept) {
  const sceneIds = SCENES.map((s) => s.id);
  switch (g) {
    case "palette": d.palette = pick(concept ? concept.palettes : PALETTES.map((p) => p.id)); break;
    case "type": [d.latin, d.arabic] = pick(TYPE_PAIRS); break;
    case "header": {
      const a = pick(sceneIds);
      d.header = { ...d.header, drinks: a, desserts: pick(sceneIds.filter((x) => x !== a)), size: pick(["tall", "compact"]) };
      break;
    }
    case "spots": d.spots = Object.fromEntries(SLOTS.map((s) => [s.id, pick(SPOT_POOL[s.id])])); break;
    case "frame": d.frame = pick(FRAMES.map((x) => x.id)); d.title = pick(TITLES.map((x) => x.id)); break;
    case "ornament": d.divider = pick(ORNAMENTS.map((x) => x.id)); d.corners = pick(CORNERS.map((x) => x.id)); d.texture = pick(TEXTURES.map((x) => x.id)); break;
    case "photo": d.photo = pick(PHOTO_FRAMES.map((x) => x.id)); break;
    case "layout": d.layout = { ...d.layout, drinks: pick(DRINK_LAYOUTS.map((x) => x.id)), first: pick(["hot", "cold"]), lines: pick(LINES.map((x) => x.id)), lang: pick(LANG.map((x) => x.id)) }; break;
    case "hand": d.rough = pick([0, 1, 1, 2]); break;
  }
}

/* Within a concept, its identity stays (frames, titles, lettering, ornament,
   photo frame) and colour, drawings, layout and hand vary. Mixing takes each
   unlocked element group from a different concept, then varies the drawings. */
function generate(count = 6) {
  const base = S.design;
  const out = [];
  const concept = CONCEPTS.find((c) => c.id === base.concept);
  for (let i = 0; i < count; i++) {
    const d = clone(base);
    d.seed = 1 + Math.floor(Math.random() * 9000);
    d.mix = [];
    const unlocked = GROUPS.map((g) => g.id).filter((g) => !S.locks[g]);
    if (S.scope === "concept") {
      applyLook(fromConcept(base.concept), d);
      ["palette", "header", "spots", "layout", "hand"].filter((g) => unlocked.includes(g)).forEach((g) => randomGroup(d, g, concept));
      GROUPS.forEach((g) => { if (S.locks[g.id]) GROUP_KEYS[g.id].forEach((k) => (d[k] = clone(base[k]))); });
    } else {
      unlocked.forEach((g) => {
        const src = pick(CONCEPTS);
        GROUP_KEYS[g].forEach((k) => (d[k] = clone(src.look[k])));
        if (g === "palette") d.palette = pick(src.palettes);
        if (src.id !== d.concept) d.mix.push(src.id);
      });
      if (unlocked.includes("spots")) randomGroup(d, "spots");
      if (unlocked.includes("header") && Math.random() < 0.5) randomGroup(d, "header");
    }
    out.push(d);
  }
  S.variations = out;
  S.view = "variations";
  renderAll();
}

/* ---------------- page previews ---------------- */

function pagesHtml(d) { return renderPages(d, MENU, UPLOADS); }

/* Render pages into a holder, scaled to a target width per page. */
function mountPages(holder, d, pageWidthPx) {
  const s = pageWidthPx / (210 * 96 / 25.4);
  holder.innerHTML = pagesHtml(d).replace(/<article /g, `<div class="pv"><article `).replace(/<\/article>/g, "</article></div>");
  holder.querySelectorAll(".pv").forEach((pv) => pv.style.setProperty("--s", s));
  hydrate(holder);
  return fit(holder);
}

async function whenFontsReady() { try { await document.fonts.ready; } catch { /* fonts are optional */ } }

/* ---------------- UI building blocks ---------------- */

function opt(list, cur) { return list.map((o) => `<option value="${esc(o.id)}"${String(o.id) === String(cur) ? " selected" : ""}>${esc(o.name)}</option>`).join(""); }

function selectRow(label, path, list, type = "") {
  const cur = getPath(S.design, path);
  return `<label class="row"><span>${esc(label)}</span><select data-set="${path}"${type ? ` data-type="${type}"` : ""}>${opt(list, cur)}</select></label>`;
}

function toggleRow(label, path) {
  const cur = !!getPath(S.design, path);
  return `<label class="row row--check"><input type="checkbox" data-set="${path}" data-type="bool"${cur ? " checked" : ""}><span>${esc(label)}</span></label>`;
}

function uploadChoices() { return [...UPLOADS.values()].map((u) => ({ id: `up:${u.id}`, name: `Your picture: ${u.name}`, upload: u })); }

/* Visual pickers show the actual drawing so the owner chooses by eye. */
function artPicker(path, kind, list, { none = true, uploads = true } = {}) {
  const cur = getPath(S.design, path);
  const items = [...(none ? [{ id: "none", name: "None" }] : []), ...list, ...(uploads ? uploadChoices() : [])];
  return `<div class="pk-grid pk-grid--${kind}">${items.map((it) => {
    const face = it.upload ? `<img src="${it.upload.src}" alt="">` : it.id === "none" ? `<span class="pk-none">None</span>` : draw(kind, it.id, S.design.seed, S.design.rough);
    return `<button type="button" class="pk${cur === it.id ? " is-on" : ""}" data-set="${path}" data-val="${esc(it.id)}" aria-pressed="${cur === it.id}" title="${esc(it.name)}">${face}<span class="pk-name">${esc(it.name)}</span></button>`;
  }).join("")}</div>`;
}

function chipPicker(path, list, type = "") {
  const cur = getPath(S.design, path);
  return `<div class="chips">${list.map((o) => `<button type="button" class="chip${String(cur) === String(o.id) ? " is-on" : ""}" data-set="${path}" data-val="${esc(o.id)}"${type ? ` data-type="${type}"` : ""} aria-pressed="${String(cur) === String(o.id)}">${esc(o.name)}</button>`).join("")}</div>`;
}

function group(id, title, body, hint = "") {
  const lockable = GROUP_KEYS[id];
  const lock = lockable ? `<label class="lock" title="Keep this when generating"><input type="checkbox" data-lock="${id}"${S.locks[id] ? " checked" : ""}> Keep when generating</label>` : "";
  const from = lockable ? `<label class="from"><span>Take from</span><select data-take="${id}"><option value="">a concept</option>${CONCEPTS.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></label>` : "";
  return `<section class="grp" id="grp-${id}"><header class="grp-h"><h3>${esc(title)}</h3>${lock}</header>${hint ? `<p class="hint">${esc(hint)}</p>` : ""}${from}${body}</section>`;
}

/* ---------------- panels ---------------- */

function conceptsPanel() {
  const cards = CONCEPTS.map((c) => {
    const sw = c.palettes.map((pid) => {
      const p = PALETTES.find((x) => x.id === pid);
      return `<button type="button" class="sw" data-concept="${c.id}" data-palette="${pid}" title="Start with ${esc(p.name)}" aria-label="Start ${esc(c.name)} in ${esc(p.name)}"><i class="sw-a pal-${pid}"></i><i class="sw-b pal-${pid}"></i></button>`;
    }).join("");
    const on = S.design.concept === c.id;
    return `<article class="cc${on ? " is-on" : ""}"><div class="cc-thumb" data-thumb="${c.id}"></div><div class="cc-body"><h3>${esc(c.name)}</h3><p>${esc(c.note)}</p><div class="cc-sw">${sw}</div><button type="button" class="btn" data-concept="${c.id}">${on ? "Restart from this concept" : "Start from this concept"}</button></div></article>`;
  }).join("");
  return `<div class="pn-intro"><p>Seven original directions. Each one has its own drawings, frames, lettering and colour. Open one, then change any part of it in Design, or mix parts from several in Generate.</p></div>
  <div class="gen">
    <h3>Generate variations</h3>
    <div class="chips">
      <button type="button" class="chip${S.scope === "concept" ? " is-on" : ""}" data-scope="concept">Within ${esc(conceptName(S.design.concept))}</button>
      <button type="button" class="chip${S.scope === "mix" ? " is-on" : ""}" data-scope="mix">Mix all concepts</button>
    </div>
    <p class="hint">Parts marked Keep when generating in Design stay as they are.</p>
    <button type="button" class="btn btn--solid" data-act="generate">Generate six variations</button>
  </div>
  <div class="cc-list">${cards}</div>`;
}

function designPanel() {
  const d = S.design;
  const pal = PALETTES.map((p) => `<button type="button" class="pal${d.palette === p.id ? " is-on" : ""}" data-set="palette" data-val="${p.id}" aria-pressed="${d.palette === p.id}"><i class="sw-a pal-${p.id}"></i><i class="sw-b pal-${p.id}"></i><i class="sw-c pal-${p.id}"></i><span>${esc(p.name)}</span></button>`).join("");
  const sectionsList = SLOTS.map((s) => `<details class="slot"${s.id === "hot" ? " open" : ""}><summary>${esc(s.name)}</summary>${artPicker(`spots.${s.id}`, "spot", SPOTS)}</details>`).join("");
  const dessertItems = MENU.desserts.items;
  const photoRows = dessertItems.map((it) => {
    const cur = d.photos[it.key] || "";
    const ups = [...UPLOADS.values()].map((u) => `<option value="${u.id}"${cur === u.id ? " selected" : ""}>${esc(u.name)}</option>`).join("");
    return `<label class="row"><span>${esc(it.en)}</span><select data-photo="${esc(it.key)}"><option value="">Original photo</option>${ups}</select></label>`;
  }).join("");
  const itemsList = ["hot", "cold", "desserts"].map((k) => `<details class="slot"><summary>${esc(MENU[k].en)}</summary>${MENU[k].items.map((it) => `<label class="row row--check"><input type="checkbox" data-show="${esc(it.key)}"${d.hidden.includes(it.key) ? "" : " checked"}><span>${esc(it.en)} <span lang="ar" dir="rtl">${esc(it.ar)}</span> ${esc(it.price)}</span></label>`).join("")}</details>`).join("");
  return [
    `<div class="pn-intro"><p>Working on <b>${esc(designLabel(d))}</b>. Every change can be undone.</p></div>`,
    group("palette", "Colour direction", `<div class="pal-grid">${pal}</div>`),
    group("type", "Lettering", selectRow("English", "latin", FONTS_LATIN) + selectRow("Arabic", "arabic", FONTS_ARABIC)),
    group("header", "Header drawings", `<h4>Drinks page</h4>${artPicker("header.drinks", "scene", SCENES)}<h4>Desserts page</h4>${artPicker("header.desserts", "scene", SCENES)}${selectRow("Header height", "header.size", [{ id: "tall", name: "Tall, drawing under the logo" }, { id: "compact", name: "Compact, drawing beside the logo" }])}`, "Your own pictures from Uploads appear at the end of each list."),
    group("spots", "Section drawings", sectionsList + toggleRow("Show section drawings", "layout.spotsOn")),
    group("frame", "Frames and titles", `<h4>Section frame</h4>${chipPicker("frame", FRAMES)}<h4>Section title</h4>${chipPicker("title", TITLES)}`),
    group("ornament", "Rules, corners and paper", `<h4>Rule ornament</h4>${artPicker("divider", "orn", ORNAMENTS, { uploads: false })}<h4>Page corners</h4>${chipPicker("corners", CORNERS)}<h4>Paper</h4>${chipPicker("texture", TEXTURES)}`),
    group("photo", "Dessert photos", `<h4>Photo frame</h4>${chipPicker("photo", PHOTO_FRAMES)}${selectRow("Cards per row", "layout.dessertCols", [{ id: 2, name: "2" }, { id: 3, name: "3" }, { id: 4, name: "4" }], "num")}${toggleRow("Number the cards", "layout.numbers")}<h4>Replace a photo with your own</h4>${UPLOADS.size ? photoRows : `<p class="hint">Upload pictures in Uploads to use them here.</p>`}`),
    group("layout", "Layout and arrangement", selectRow("Drinks layout", "layout.drinks", DRINK_LAYOUTS) + selectRow("First list", "layout.first", [{ id: "hot", name: "Hot drinks first" }, { id: "cold", name: "Cold drinks first" }]) + selectRow("Item lines", "layout.lines", LINES) + selectRow("Languages", "layout.lang", LANG) + selectRow("Prices", "layout.price", PRICE) + toggleRow("V60 and Espresso panels", "layout.brew") + toggleRow("Social handles and place", "layout.footer") + toggleRow("Drinks page", "pages.drinks") + toggleRow("Desserts page", "pages.desserts")),
    group("hand", "Line character", `${chipPicker("rough", ROUGH, "num")}<button type="button" class="btn" data-act="reseed">Redraw by hand</button>`, "Redraw keeps every choice and draws the lines again with a fresh hand."),
    `<section class="grp"><header class="grp-h"><h3>Items shown</h3></header><p class="hint">Names and prices come from the dashboard and cannot be changed here. You can only hide an item from this design.</p>${itemsList}</section>`
  ].join("");
}

function uploadsPanel() {
  const d = S.design;
  const lib = [...UPLOADS.values()].map((u) => `<article class="up" data-up="${u.id}"><img src="${u.src}" alt=""><div class="up-b"><input class="up-name" data-rename="${u.id}" value="${esc(u.name)}" aria-label="Picture name">
    <div class="up-acts">
      <button type="button" class="btn btn--sm" data-place="${u.id}" data-page="drinks">Place on drinks page</button>
      <button type="button" class="btn btn--sm" data-place="${u.id}" data-page="desserts">Place on desserts page</button>
      <button type="button" class="btn btn--sm" data-header="${u.id}" data-page="drinks">Drinks header</button>
      <button type="button" class="btn btn--sm" data-header="${u.id}" data-page="desserts">Desserts header</button>
      <button type="button" class="btn btn--sm" data-bg="${u.id}">Page background</button>
      <label class="row"><span>Section drawing</span><select data-slot-up="${u.id}"><option value="">Choose a section</option>${SLOTS.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("")}</select></label>
      <label class="row"><span>Dessert photo</span><select data-dessert-up="${u.id}"><option value="">Choose a dessert</option>${MENU.desserts.items.map((it) => `<option value="${esc(it.key)}">${esc(it.en)}</option>`).join("")}</select></label>
      <button type="button" class="btn btn--sm btn--warn" data-del="${u.id}">Delete picture</button>
    </div></div></article>`).join("");
  const stk = (d.stickers || []).map((s) => {
    const u = UPLOADS.get(s.upload);
    const range = (k, label, min, max, step = 1) => `<label class="row row--range"><span>${label}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${s[k]}" data-stk="${s.id}" data-k="${k}"></label>`;
    return `<article class="stk-row${S.picked === s.id ? " is-on" : ""}"><header>${u ? `<img src="${u.src}" alt="">` : ""}<b>${esc(u ? u.name : "Missing picture")}</b><span>${s.page === "drinks" ? "Drinks page" : "Desserts page"}</span></header>
      ${range("x", "Across", 0, 100)}${range("y", "Down", 0, 100)}${range("w", "Width", 4, 100)}${range("rot", "Turn", -180, 180)}${range("opacity", "Strength", 0.1, 1, 0.05)}
      <label class="row"><span>Layer</span><select data-stk="${s.id}" data-k="layer"><option value="above"${s.layer !== "below" ? " selected" : ""}>Above the menu</option><option value="below"${s.layer === "below" ? " selected" : ""}>Behind the menu</option></select></label>
      <button type="button" class="btn btn--sm btn--warn" data-unstk="${s.id}">Remove from page</button></article>`;
  }).join("");
  const bg = d.background && d.background.upload ? `<section class="grp"><header class="grp-h"><h3>Page background</h3></header><label class="row row--range"><span>Strength</span><input type="range" min="0.05" max="1" step="0.05" value="${d.background.opacity}" data-bgop="1"></label><button type="button" class="btn btn--sm" data-bg="">Remove background</button></section>` : "";
  return `<div class="pn-intro"><p>Upload any picture: your own drawings, photos, logos or textures. Pictures stay in this browser and are used only where you place them.</p></div>
    <label class="drop" id="drop"><input type="file" id="upFile" accept="image/*" multiple><span>Choose pictures or drop them here</span></label>
    ${stk ? `<section class="grp"><header class="grp-h"><h3>Placed on the pages</h3></header><p class="hint">Drag a placed picture in the preview, or use the sliders.</p>${stk}</section>` : ""}
    ${bg}
    <section class="grp"><header class="grp-h"><h3>Your pictures</h3></header>${lib || `<p class="hint">No pictures yet.</p>`}</section>`;
}

function shortlistPanel() {
  const list = S.shortlist.map((it) => {
    const ap = S.approved && S.approved.id === it.id;
    return `<article class="sl${ap ? " is-approved" : ""}"><div class="sl-thumb" data-sl="${it.id}"></div><div class="sl-b">
      <input class="up-name" data-slname="${it.id}" value="${esc(it.name)}" aria-label="Design name">
      <p class="hint">${esc(designLabel(it.design))}. Saved ${esc(new Date(it.at).toLocaleString())}</p>
      ${ap ? `<p class="ap-badge">Approved by you on ${esc(new Date(S.approved.at).toLocaleDateString())}</p>` : ""}
      <div class="up-acts">
        <button type="button" class="btn btn--sm" data-open="${it.id}">Open in Design</button>
        <label class="row row--check"><input type="checkbox" data-cmp="${it.id}"${S.compare.includes(it.id) ? " checked" : ""}><span>Compare</span></label>
        ${ap ? `<button type="button" class="btn btn--sm" data-unapprove="1">Withdraw approval</button>` : `<button type="button" class="btn btn--sm btn--solid" data-approve="${it.id}">Approve as final</button>`}
        <button type="button" class="btn btn--sm btn--warn" data-sldel="${it.id}">Remove</button>
      </div></div></article>`;
  }).join("");
  return `<div class="pn-intro"><p>Save designs you like, compare up to three side by side, and approve one when you are ready. Nothing is approved unless you press Approve.</p></div>
    <button type="button" class="btn btn--solid" data-act="save">Save current design to shortlist</button>
    <button type="button" class="btn" data-act="compare"${S.compare.length ? "" : " disabled"}>Compare selected (${S.compare.length})</button>
    <div class="sl-list">${list || `<p class="hint">The shortlist is empty.</p>`}</div>`;
}

function referencePanel() {
  return `<div class="pn-intro"><p>The previous LMIT menus, kept unchanged for reference. New designs take their character (sepia line drawings, olive and cream, italic serif titles, arched photo cards) without copying their layouts.</p></div>
    <figure class="ref"><img src="/heritage/reference/previous-drinks-menu.webp" alt="Previous LMIT drinks menu"><figcaption>Previous drinks menu</figcaption></figure>
    <figure class="ref"><img src="/heritage/reference/previous-dessert-menu.webp" alt="Previous LMIT dessert menu"><figcaption>Previous dessert menu</figcaption></figure>
    <p class="hint">The earlier sheet designs are also kept as they were in the <a href="/sheet/">menu sheet</a>.</p>`;
}

const TABS = [
  { id: "concepts", name: "Concepts" },
  { id: "design", name: "Design" },
  { id: "uploads", name: "Uploads" },
  { id: "shortlist", name: "Shortlist" },
  { id: "reference", name: "Previous menus" }
];

/* ---------------- render ---------------- */

const app = $("#hsStage");

function shell() {
  app.innerHTML = `
  <header class="bar">
    <div class="bar-mark"><span class="brand brand--bar" role="img" aria-label="LMIT"></span><span>Heritage menu studio</span></div>
    <nav class="tabs" role="tablist">${TABS.map((t) => `<button type="button" role="tab" class="tab" data-tab="${t.id}">${t.name}</button>`).join("")}</nav>
    <div class="bar-acts">
      <button type="button" class="btn btn--icon" data-act="undo" aria-label="Undo" title="Undo">&#8630;</button>
      <button type="button" class="btn btn--icon" data-act="redo" aria-label="Redo" title="Redo">&#8631;</button>
      <button type="button" class="btn" data-act="export" title="Save the design, shortlist and pictures as a file">Save file</button>
      <button type="button" class="btn" data-act="import">Open file</button>
      <input type="file" id="impFile" accept="application/json,.json" hidden>
      <button type="button" class="btn btn--solid" data-act="print">Print or PDF</button>
    </div>
  </header>
  <div class="main">
    <aside class="pn" id="panel"></aside>
    <section class="stage" id="stage" aria-label="Preview"></section>
  </div>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>`;
}

/* Swatch colours are set with the CSSOM because style attributes are not allowed. */
function paintSwatches(root) {
  root.querySelectorAll(".sw-a, .sw-b, .sw-c").forEach((el) => {
    const id = [...el.classList].find((c) => c.startsWith("pal-"));
    const p = id && PALETTES.find((x) => x.id === id.slice(4));
    if (!p) return;
    const c = el.classList.contains("sw-a") ? p.paper : el.classList.contains("sw-b") ? p.ink : p.accent;
    el.style.setProperty("--c", c);
  });
}

let renderToken = 0;
async function renderAll() {
  const token = ++renderToken;
  document.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === S.tab)));
  $("[data-act=undo]").disabled = !S.past.length;
  $("[data-act=redo]").disabled = !S.future.length;
  const panel = $("#panel");
  const scroll = panel.scrollTop;
  panel.innerHTML = { concepts: conceptsPanel, design: designPanel, uploads: uploadsPanel, shortlist: shortlistPanel, reference: referencePanel }[S.tab]();
  panel.scrollTop = scroll;
  paintSwatches(panel);
  await whenFontsReady();
  if (token !== renderToken) return;
  renderStage();
  if (S.tab === "concepts") renderConceptThumbs(token);
  if (S.tab === "shortlist") S.shortlist.forEach((it) => { const h = $(`[data-sl="${it.id}"]`); if (h) mountPages(h, { ...it.design, pages: { drinks: true, desserts: false } }, 92); });
}

function renderConceptThumbs(token) {
  const list = [...document.querySelectorAll("[data-thumb]")];
  const step = () => {
    if (token !== renderToken || !list.length) return;
    const h = list.shift();
    const look = fromConcept(h.dataset.thumb);
    const d = { ...S.design, ...look, seed: S.design.seed };
    mountPages(h, d, 132);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function stageWidth() {
  const st = $("#stage");
  return Math.max(260, st.clientWidth - 32);
}

function renderStage() {
  const st = $("#stage");
  const w = stageWidth();
  if (S.view === "variations" && S.variations.length) {
    st.innerHTML = `<div class="st-head"><h2>Variations</h2><p>Pick one to keep working on it, or save the ones you like. Your current design has not changed.</p><button type="button" class="btn" data-act="backdesign">Back to my design</button><button type="button" class="btn" data-act="generate">Generate again</button></div><div class="var-grid">${S.variations.map((v, i) => `<article class="var"><div class="var-pages" data-var="${i}"></div><p>${esc(designLabel(v))}</p><div class="up-acts"><button type="button" class="btn btn--sm btn--solid" data-use="${i}">Use this</button><button type="button" class="btn btn--sm" data-keep="${i}">Save to shortlist</button></div></article>`).join("")}</div>`;
    const cols = w > 1100 ? 3 : w > 700 ? 2 : 1;
    const each = (w - (cols - 1) * 20) / cols;
    S.variations.forEach((v, i) => mountPages($(`[data-var="${i}"]`, st), v, (each - 10) / 2));
    return;
  }
  if (S.view === "compare" && S.compare.length) {
    const items = S.compare.map((id) => S.shortlist.find((x) => x.id === id)).filter(Boolean);
    st.innerHTML = `<div class="st-head"><h2>Compare</h2><button type="button" class="btn" data-act="backdesign">Back to my design</button></div><div class="cmp-grid cmp-${items.length}">${items.map((it, i) => `<article class="cmp"><h3>${esc(it.name)}</h3><div class="cmp-pages" data-cmpv="${i}"></div></article>`).join("")}</div>`;
    const each = (w - (items.length - 1) * 20) / items.length;
    items.forEach((it, i) => mountPages($(`[data-cmpv="${i}"]`, st), it.design, Math.min(420, (each - 10) / 2)));
    return;
  }
  S.view = "design";
  const ap = S.approved ? S.shortlist.find((x) => x.id === S.approved.id) : null;
  const intro = !S.started ? `<p class="st-note">Nothing has been chosen yet. Browse the concepts in the Concepts tab, then shape the one you like.</p>` : "";
  st.innerHTML = `<div class="st-head"><h2>${esc(designLabel(S.design))}</h2>${ap ? `<p class="ap-badge">Approved design: ${esc(ap.name)}</p>` : ""}<p class="st-src">Menu from the ${MENU.source === "live" ? "live dashboard catalog" : "saved catalog (the live menu could not be reached)"}.</p></div>${intro}<div class="pages" id="pages"></div>`;
  const holder = $("#pages", st);
  holder.classList.add("is-editing");
  const pagesCount = (S.design.pages.drinks ? 1 : 0) + (S.design.pages.desserts ? 1 : 0) || 1;
  const per = w > 900 && pagesCount > 1 ? (w - 24) / 2 : Math.min(w, 760);
  const tight = mountPages(holder, S.design, per);
  if (tight.length) toast(`The ${tight.join(" and ")} page is very full. Hide an item, use fewer drawings or another layout.`);
}

let toastTimer = 0;
function toast(msg) {
  const t = $("#toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("is-on"), 4200);
}

/* ---------------- events ---------------- */

function coerce(v, type) {
  if (type === "num") return Number(v);
  if (type === "bool") return !!v;
  return v;
}

function onClick(e) {
  const b = e.target.closest("button, [data-tab]");
  if (!b || b.disabled) return;
  const ds = b.dataset;
  if (ds.tab) { S.tab = ds.tab; if (S.view !== "design" && ds.tab !== "concepts" && ds.tab !== "shortlist") S.view = "design"; renderAll(); if (matchMedia("(max-width: 860px)").matches) { const pn = $(".pn"); if (pn) pn.scrollIntoView({ block: "start" }); } return; }
  if (ds.set && ds.val !== undefined) {
    const v = coerce(ds.val, ds.type || (ds.set === "rough" ? "num" : ""));
    commit((d) => setPath(d, ds.set, v));
    return;
  }
  if (ds.concept) {
    const look = fromConcept(ds.concept, ds.palette);
    commit((d) => { applyLook(look, d); d.seed = 1 + Math.floor(Math.random() * 9000); });
    S.view = "design";
    renderAll();
    return;
  }
  if (ds.scope) { S.scope = ds.scope; renderAll(); return; }
  if (ds.use !== undefined) { const v = S.variations[+ds.use]; commit((d) => applyLook(v, d)); S.view = "design"; renderAll(); return; }
  if (ds.keep !== undefined) { saveToShortlist(S.variations[+ds.keep]); return; }
  if (ds.place) {
    commit((d) => { d.stickers.push({ id: uid(), upload: ds.place, page: ds.page, x: 50, y: 50, w: 30, rot: 0, opacity: 1, layer: "above" }); });
    if (!S.design.pages[ds.page]) commit((d) => (d.pages[ds.page] = true));
    toast("Placed. Drag it in the preview or use the sliders.");
    return;
  }
  if (ds.header) { commit((d) => (d.header[ds.page] = `up:${ds.header}`)); return; }
  if (ds.bg !== undefined) { commit((d) => (d.background = { upload: ds.bg || null, opacity: d.background ? d.background.opacity : 0.18 })); return; }
  if (ds.unstk) { commit((d) => (d.stickers = d.stickers.filter((s) => s.id !== ds.unstk))); return; }
  if (ds.del) { removeUpload(ds.del); return; }
  if (ds.open) { const it = S.shortlist.find((x) => x.id === ds.open); if (it) { commit((d) => { Object.keys(d).forEach((k) => delete d[k]); Object.assign(d, clone(it.design)); }); S.tab = "design"; S.view = "design"; renderAll(); } return; }
  if (ds.approve) {
    const it = S.shortlist.find((x) => x.id === ds.approve);
    if (it && confirm(`Approve "${it.name}" as the final design? You can withdraw this later.`)) { S.approved = { id: it.id, at: Date.now() }; persist(); renderAll(); }
    return;
  }
  if (ds.unapprove) { S.approved = null; persist(); renderAll(); return; }
  if (ds.sldel) {
    if (!confirm("Remove this design from the shortlist?")) return;
    S.shortlist = S.shortlist.filter((x) => x.id !== ds.sldel);
    S.compare = S.compare.filter((x) => x !== ds.sldel);
    if (S.approved && S.approved.id === ds.sldel) S.approved = null;
    persist(); renderAll(); return;
  }
  switch (ds.act) {
    case "undo": undo(); break;
    case "redo": redo(); break;
    case "generate": generate(); break;
    case "reseed": commit((d) => (d.seed = 1 + Math.floor(Math.random() * 9000))); break;
    case "save": saveToShortlist(S.design); break;
    case "compare": S.view = "compare"; renderAll(); break;
    case "backdesign": S.view = "design"; renderAll(); break;
    case "print": printNow(); break;
    case "export": exportFile(); break;
    case "import": $("#impFile").click(); break;
  }
}

function onChange(e) {
  const el = e.target;
  const ds = el.dataset;
  if (ds.set) {
    const v = ds.type === "bool" ? el.checked : coerce(el.value, ds.type);
    commit((d) => setPath(d, ds.set, v));
    return;
  }
  if (ds.lock) { S.locks[ds.lock] = el.checked; persist(); return; }
  if (ds.take) {
    const c = CONCEPTS.find((x) => x.id === el.value);
    if (!c) return;
    commit((d) => { GROUP_KEYS[ds.take].forEach((k) => (d[k] = clone(c.look[k]))); if (c.id !== d.concept) d.mix = [...(d.mix || []), c.id]; });
    return;
  }
  if (ds.photo) { commit((d) => { if (el.value) d.photos[ds.photo] = el.value; else delete d.photos[ds.photo]; }); return; }
  if (ds.show) { commit((d) => { d.hidden = d.hidden.filter((k) => k !== ds.show); if (!el.checked) d.hidden.push(ds.show); }); return; }
  if (ds.slotUp && el.value) { commit((d) => (d.spots[el.value] = `up:${ds.slotUp}`)); return; }
  if (ds.dessertUp && el.value) { commit((d) => (d.photos[el.value] = ds.dessertUp)); return; }
  if (ds.cmp) {
    S.compare = S.compare.filter((x) => x !== ds.cmp);
    if (el.checked) S.compare.push(ds.cmp);
    if (S.compare.length > 3) { S.compare.shift(); toast("Compare holds three designs at a time."); }
    renderAll(); return;
  }
  if (ds.rename) { const u = UPLOADS.get(ds.rename); if (u) { u.name = el.value.trim() || u.name; uploadPut(u); } return; }
  if (ds.slname) { const it = S.shortlist.find((x) => x.id === ds.slname); if (it) { it.name = el.value.trim() || it.name; persist(); } return; }
  if (ds.stk && ds.k === "layer") { commit((d) => { const s = d.stickers.find((x) => x.id === ds.stk); if (s) s.layer = el.value; }); return; }
  if (ds.stk) { commit((d) => { const s = d.stickers.find((x) => x.id === ds.stk); if (s) s[ds.k] = Number(el.value); }); return; }
  if (ds.bgop) { commit((d) => (d.background.opacity = Number(el.value))); return; }
  if (el.id === "upFile") { addFiles(el.files); el.value = ""; return; }
  if (el.id === "impFile") { importFile(el.files[0]); el.value = ""; }
}

/* Live slider feedback without rebuilding the pages on every step. */
function onInput(e) {
  const el = e.target;
  if (!el.dataset.stk || el.type !== "range") return;
  const img = document.querySelector(`#pages [data-stk="${el.dataset.stk}"]`);
  const map = { x: ["--x", "%"], y: ["--y", "%"], w: ["--w", "%"], rot: ["--r", "deg"], opacity: ["--o", ""] };
  const m = map[el.dataset.k];
  if (img && m) img.style.setProperty(m[0], el.value + m[1]);
}

/* Drag a placed picture on the preview. */
function onPointerDown(e) {
  const img = e.target.closest("#pages .stk");
  if (!img) return;
  e.preventDefault();
  const id = img.dataset.stk;
  const page = img.closest(".hp");
  const rect = page.getBoundingClientRect();
  S.picked = id;
  img.classList.add("is-picked");
  img.setPointerCapture(e.pointerId);
  let x = 0, y = 0;
  const move = (ev) => {
    x = Math.max(0, Math.min(100, ((ev.clientX - rect.left) / rect.width) * 100));
    y = Math.max(0, Math.min(100, ((ev.clientY - rect.top) / rect.height) * 100));
    img.style.setProperty("--x", x + "%");
    img.style.setProperty("--y", y + "%");
  };
  const up = () => {
    img.removeEventListener("pointermove", move);
    img.removeEventListener("pointerup", up);
    if (x || y) commit((d) => { const s = d.stickers.find((q) => q.id === id); if (s) { s.x = Math.round(x * 10) / 10; s.y = Math.round(y * 10) / 10; } });
    if (S.tab !== "uploads") { S.tab = "uploads"; renderAll(); }
  };
  img.addEventListener("pointermove", move);
  img.addEventListener("pointerup", up);
}

function saveToShortlist(design) {
  const n = S.shortlist.length + 1;
  S.shortlist.unshift({ id: uid(), name: `Design ${n}: ${conceptName(design.concept)}`, design: clone(design), at: Date.now() });
  persist();
  toast("Saved to the shortlist.");
  renderAll();
}

async function addFiles(files) {
  const list = [...(files || [])];
  for (const f of list) {
    try {
      const img = await readImage(f);
      const u = { id: uid(), name: f.name.replace(/\.[a-z0-9]+$/i, "").slice(0, 60) || "Picture", ...img, at: Date.now() };
      await uploadPut(u);
      UPLOADS.set(u.id, u);
    } catch {
      toast(`${f.name} could not be read as a picture.`);
    }
  }
  if (list.length) toast(`${list.length} picture${list.length > 1 ? "s" : ""} added. Choose where to use ${list.length > 1 ? "them" : "it"}.`);
  renderAll();
}

async function removeUpload(id) {
  if (!confirm("Delete this picture from the studio? Designs that use it will show nothing in its place.")) return;
  await uploadDelete(id);
  UPLOADS.delete(id);
  renderAll();
}

function printNow() {
  S.view = "design";
  renderStage();
  document.body.classList.add("is-printing");
  setTimeout(() => { window.print(); document.body.classList.remove("is-printing"); }, 60);
}

function usedUploads(designs) {
  const ids = new Set();
  const scan = (d) => {
    JSON.stringify(d).replace(/"(?:up:)?([a-z0-9]{8})"/g, (_, id) => { if (UPLOADS.has(id)) ids.add(id); return ""; });
  };
  designs.forEach(scan);
  return [...ids].map((id) => UPLOADS.get(id));
}

function exportFile() {
  const designs = [S.design, ...S.shortlist.map((x) => x.design)];
  const data = { kind: "lmit-heritage-studio", version: 1, design: S.design, shortlist: S.shortlist, approved: S.approved, locks: S.locks, uploads: usedUploads(designs) };
  const a = document.createElement("a");
  a.href = "data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data));
  a.download = `lmit-heritage-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(a);
  a.click();
  a.remove();
}

async function importFile(file) {
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (data.kind !== "lmit-heritage-studio") throw new Error("kind");
    for (const u of data.uploads || []) {
      if (u && u.id && /^data:image\//.test(u.src)) { await uploadPut(u); UPLOADS.set(u.id, u); }
    }
    S.past.push(JSON.stringify(S.design));
    S.design = data.design;
    const known = new Set(S.shortlist.map((x) => x.id));
    S.shortlist = [...S.shortlist, ...(data.shortlist || []).filter((x) => !known.has(x.id))];
    if (data.approved && !S.approved) S.approved = data.approved;
    S.started = true;
    persist();
    toast("Opened the saved file.");
    renderAll();
  } catch {
    toast("That file is not a Heritage Studio file.");
  }
}

/* ---------------- start ---------------- */

async function start() {
  shell();
  app.addEventListener("click", onClick);
  app.addEventListener("change", onChange);
  app.addEventListener("input", onInput);
  app.addEventListener("pointerdown", onPointerDown);
  const drop = () => $("#drop");
  app.addEventListener("dragover", (e) => { if (drop() && e.target.closest("#drop")) { e.preventDefault(); drop().classList.add("is-over"); } });
  app.addEventListener("dragleave", () => drop() && drop().classList.remove("is-over"));
  app.addEventListener("drop", (e) => { if (e.target.closest("#drop")) { e.preventDefault(); addFiles(e.dataTransfer.files); } });
  document.addEventListener("keydown", (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.target.matches("input, select, textarea")) return;
    if (e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); }
  });
  let rt = 0;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(renderStage, 200); });
  MENU = await loadMenu();
  try { (await uploadsAll()).forEach((u) => UPLOADS.set(u.id, u)); } catch { toast("Pictures cannot be stored in this browser."); }
  if (!S.design.stickers) S.design = { ...freshDesign(), ...S.design };
  renderAll();
}

start();
