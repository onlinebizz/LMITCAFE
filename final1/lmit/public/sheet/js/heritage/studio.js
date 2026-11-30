/* Heritage designs inside the menu sheet.

   This file adds a feature to the sheet without changing how the sheet's
   existing designs work. It hooks in from outside: the sheet's functions are
   wrapped, never rewritten, and every existing preset, kept design, edit and
   setting behaves as before. A heritage design is one more kind of design:

   - The working heritage design is the hidden "heritage" preset.
   - The owner can add any heritage design to Ready made designs. Those
     entries are ordinary presets with an id starting "h-".
   - Undo, redo, Save file, Open file, Compare, My designs, Approve and Print
     all work through the sheet's own controls.

   Names, prices and visibility always come from the sheet's Content tab.
   Nothing is chosen or approved automatically. */

import { CONCEPTS, PALETTES, FONTS_LATIN, FONTS_ARABIC, FRAMES, TITLES, PHOTO_FRAMES, CORNERS, TEXTURES, DRINK_LAYOUTS, LINES, LANG, PRICE, ROUGH, SLOTS, GROUPS } from "./concepts.js";
import { SCENES, SPOTS, ORNAMENTS, draw, frameSvg, qattStrip } from "./art.js";
import { renderPages, hydrate, fit, heritagePalette } from "./render.js?v=photo-frame";
import { rng } from "./pen.js";
import { uploadsAll, uploadPut, uploadDelete, readImage } from "./store.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const hesc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[c]);
const clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));
const uid = () => Math.random().toString(36).slice(2, 10);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const newSeed = () => 1 + Math.floor(Math.random() * 9000);

const TKEY = "lmit-sheet-heritage-v1";
const UIKEY = "lmit-sheet-heritage-ui-v1";
const OLD_KEY = "lmit-heritage-v1";

const isHeritage = (id) => id === "heritage" || /^h-/.test(String(id || ""));
const active = () => isHeritage(state.preset);
const studioEntry = () => PRESETS.find((p) => p.id === "heritage");
window.templateDisplayName = () => state.preset === "heritage" && state.heritage ? designLabel(state.heritage) : "";

/* ---------------- the sheet's functions, wrapped ---------------- */

const orig = {
  renderCanvas: window.renderCanvas,
  build: window.build,
  snapshot: window.snapshot,
  restore: window.restore,
  applyPreset: window.applyPreset,
  applySavedLook: window.applySavedLook,
  currentLook: window.currentLook,
  renderPresets: window.renderPresets
};

let UPLOADS = new Map();
let exporting = false;
let ui = { locks: {}, scope: "concept" };
try { ui = { ...ui, ...JSON.parse(localStorage.getItem(UIKEY) || "{}") }; } catch (e) { /* defaults */ }
const saveUi = () => { try { localStorage.setItem(UIKEY, JSON.stringify(ui)); } catch (e) { /* session only */ } };

/* ---------------- menu content and quick-edit coordinates ---------------- */

const slug = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const shown = (it) => !it.off && Boolean(String(it.en || "").trim() || String(it.ar || "").trim());
const itemKey = (it, ii) => it.productId != null ? `p${it.productId}` : slug(it.en) || `i${ii}`;

function photoInfo(it, ii, d) {
  const key = itemKey(it, ii);
  const custom = d?.photos?.[key];
  const own = it.sheetUpload && window.sheetUploadSrc?.(it.sheetUpload);
  const productId = catalogProductId(it);
  const live = catalogFullPhotos.has(productId) ? catalogFullPhotos.get(productId) : itemPhoto(it);
  return { key, custom, src: UPLOADS.get(custom)?.src || own || live || "", hidden: d?.photoVisibility?.[key] ?? Boolean(it.sheetPhotoHidden),
    frame: Object.hasOwn(d?.photoEdits || {}, key) ? d.photoEdits[key] : null };
}

function section(find, photos, d) {
  const cat = CATEGORIES.find(find);
  if (!cat) return { en: "", ar: "", items: [] };
  const ci = CATEGORIES.indexOf(cat);
  const items = cat.hidden ? [] : (cat.items || []).flatMap((it, ii) => {
    if (!shown(it)) return [];
    const photo = photos ? photoInfo(it, ii, d) : null;
    const description = (d?.layout?.descriptions ?? state.itemDescriptions) && (it.descEn || it.descAr)
      ? `<span class="hp-desc">${it.descEn ? `<span>${hesc(it.descEn)}</span>` : ""}${it.descAr ? `<span lang="ar" dir="rtl">${hesc(it.descAr)}</span>` : ""}</span>` : "";
    return [{
      key: itemKey(it, ii), ci, ii,
      en: it.en || "", ar: it.ar || "", price: it.price, variant: it.variant,
      tagAr: TAGS[it.tag]?.ar, tagEn: TAGS[it.tag]?.en, description,
      img: photo && !photo.hidden ? photo.src : "",
      photoHidden: Boolean(photo?.hidden), photoFrame: photo?.frame
    }];
  });
  return { en: cat.en || "", ar: cat.ar || "", ci, items };
}

function menu(d) {
  return {
    hot: section(isHot, false, d),
    cold: section(isCold, false, d),
    desserts: section(isDesserts, true, d),
    brand: BRAND,
    tagline: state.tagline ? state.taglineText || TAGLINE : "",
    customTagline: Boolean(state.taglineText),
    feature: d ? featureHTML() : "",
    footer: (page) => {
      const qrSettings = heritageQr(d, page);
      return footer({ contact: d.layout.footer, showQr: qrSettings.enabled, editable: true, qrSettings });
    }
  };
}

/* ---------------- designs ---------------- */

const CONTENT_KEYS = ["hidden", "photos", "photoVisibility", "photoEdits", "blockPlacement", "stickers", "background", "pages"];
const GROUP_KEYS = {
  palette: ["palette"], type: ["latin", "arabic"], header: ["header"], spots: ["spots"],
  frame: ["frame", "title"], ornament: ["divider", "corners", "texture"], photo: ["photo"],
  layout: ["layout"], hand: ["rough"]
};

function fromConcept(id, palette) {
  const c = CONCEPTS.find((x) => x.id === id) || CONCEPTS[0];
  return { ...clone(c.look), concept: c.id, palette: palette || c.look.palette, mix: [] };
}

function freshDesign(id = CONCEPTS[0].id) {
  return { ...fromConcept(id), seed: newSeed(), hidden: [], photos: {}, photoVisibility: {}, colours: {}, stickers: [], background: { upload: null, opacity: 0.18 }, pages: { drinks: true, desserts: true } };
}

const ORIENTATIONS = [{ id: "portrait", name: "Vertical (portrait)" }, { id: "landscape", name: "Horizontal (landscape)" }];
const LOGO_SIZES = [{ id: "small", name: "Small" }, { id: "original", name: "Original" }, { id: "large", name: "Big" }];

function normal(d) {
  const base = freshDesign(d?.concept);
  const out = { ...base, ...d };
  out.layout = { ...base.layout, ...(d && d.layout) };
  out.header = { ...base.header, ...(d && d.header) };
  out.layout.orientation = out.layout.orientation === "landscape" ? "landscape" : "portrait";
  if (!LOGO_SIZES.some(({ id }) => id === out.header.logoSize)) out.header.logoSize = "original";
  out.spots = { ...base.spots, ...(d && d.spots) };
  out.pages = { ...base.pages, ...(d && d.pages) };
  if (!out.pages.drinks && !out.pages.desserts) out.pages.drinks = true;
  out.background = { ...base.background, ...(d && d.background) };
  out.layout.qr ??= true;
  out.qrPages = Object.fromEntries(["drinks", "desserts"].flatMap((page) => {
    const q = out.qrPages?.[page];
    if (!q || typeof q !== "object") return [];
    const clean = {};
    for (const k of ["qrUrl", "qrCapEn", "qrCapAr"]) if (typeof q[k] === "string") clean[k] = q[k];
    for (const k of ["enabled", "qrLogo", "qrCap"]) if (typeof q[k] === "boolean") clean[k] = q[k];
    const options = { qrLook: ["square", "soft", "dots"], qrColor: ["ink", "eyes", "accent"], qrSize: ["s", "m", "l"], qrPos: ["start", "mid", "end"] };
    for (const [k, values] of Object.entries(options)) if (values.includes(q[k])) clean[k] = q[k];
    return [[page, clean]];
  }));
  out.colours = out.colours && typeof out.colours === "object" && !Array.isArray(out.colours) ? out.colours : {};
  if (!Array.isArray(out.hidden)) out.hidden = [];
  if (!Array.isArray(out.stickers)) out.stickers = [];
  if (!out.photos || typeof out.photos !== "object") out.photos = {};
  if (!out.photoVisibility || typeof out.photoVisibility !== "object") out.photoVisibility = {};
  out.photoEdits = Object.fromEntries(Object.entries(out.photoEdits || {}).flatMap(([key, edit]) => {
    const frame = normalizePhotoFrame(edit);
    return photoFrameChanged(frame) ? [[key, frame]] : [];
  }));
  out.blockPlacement = normalizeBlockPlacement(out.blockPlacement);
  return out;
}

function applyLook(look, d) {
  const keep = {};
  CONTENT_KEYS.forEach((k) => (keep[k] = d[k]));
  if (look.concept === d.concept) keep.qrPages = d.qrPages;
  Object.keys(d).forEach((k) => delete d[k]);
  Object.assign(d, clone(look), keep);
}

const conceptName = (id) => (CONCEPTS.find((c) => c.id === id) || {}).name || id;
function designLabel(d) {
  if (!d) return "";
  const base = conceptName(d.concept);
  const mixed = [...new Set(d.mix || [])].filter((x) => x !== d.concept).map(conceptName);
  return mixed.length ? `${base} mixed with ${mixed.join(", ")}` : base;
}

function ensureDesign() {
  if (!state.heritage) {
    const entry = PRESETS.find((p) => p.id === state.preset);
    state.heritage = entry && entry.heritage ? normal(clone(entry.heritage)) : freshDesign();
  } else {
    state.heritage = normal(state.heritage);
  }
  return state.heritage;
}

function designFor(id) {
  if (id === state.preset && state.heritage) return normal(state.heritage);
  const entry = PRESETS.find((p) => p.id === id);
  if (entry && entry.heritage) return normal(clone(entry.heritage));
  return state.heritage ? normal(state.heritage) : freshDesign();
}

function pagesHtml(d) {
  return renderPages(d, menu(d), UPLOADS);
}

/* ---------------- templates in Ready made designs ---------------- */

function writeTemplates() {
  const list = PRESETS.filter((p) => /^h-/.test(p.id)).map((p) => ({ id: p.id, name: p.name, design: p.heritage, note: p.note, fromConcept: p.fromConcept || null }));
  try { localStorage.setItem(TKEY, JSON.stringify(list)); } catch (e) { toast("This browser is out of room. Save a file to keep your work."); }
}

function addTemplate(name, design, fromConcept = null) {
  const id = `h-${uid()}`;
  const at = PRESETS.indexOf(studioEntry());
  PRESETS.splice(at < 0 ? PRESETS.length : at, 0, { id, name: name.slice(0, 60), note: `Heritage · ${conceptName(design.concept)}`, look: {}, heritage: normal(clone(design)), fromConcept });
  writeTemplates();
  return id;
}

function removeTemplate(id) {
  const at = PRESETS.findIndex((p) => p.id === id);
  if (at < 0) return null;
  const [gone] = PRESETS.splice(at, 1);
  writeTemplates();
  if (state.preset === id) state.preset = "heritage";
  state.compare = (state.compare || []).filter((x) => x !== id);
  return gone;
}

const templateFor = (conceptId) => PRESETS.find((p) => /^h-/.test(p.id) && p.fromConcept === conceptId);

/* ---------------- heritage touches for the sheet templates ----------------

   Optional ornaments that any sheet template can wear. They are drawn in the
   template's own accent and ink, sit in the page margins or faintly behind the
   menu, and are layered under the template (z-index -1 inside the sheet's own
   stacking context). Filled mastheads, bands and photos therefore cover them,
   and no name, price or column moves. A template's own frame or watermark
   takes precedence over the matching touch. */

const TOUCH_OFF = { on: false, edge: "laurel", corners: "sprig", frame: "none", scene: "none", strength: 0.1, seed: 7, from: null, palette: null, colours: "template", head: "orn", titles: true, icons: "theme", skip: "", bevSpot: "orn", dessertSpot: "orn", mounts: false };
const TOUCH_SETS = [
  { id: "terraces", name: "Terraces", t: { edge: "laurel", corners: "sprig", frame: "none", scene: "terraces", strength: 0.09 } },
  { id: "qatt", name: "Al Qatt", t: { edge: "band", corners: "stepped", frame: "none", scene: "none" } },
  { id: "sketch", name: "Sketchbook", t: { edge: "sprig", corners: "bracket", frame: "hand", scene: "none" } },
  { id: "dallah", name: "Dallah", t: { edge: "star", corners: "sprig", frame: "none", scene: "dallah", strength: 0.08 } },
  { id: "quiet", name: "Quiet", t: { edge: "diamond", corners: "none", frame: "none", scene: "none" } }
];
const EDGES = [{ id: "none", name: "None" }, { id: "band", name: "Painted band" }, ...ORNAMENTS.filter((o) => o.id !== "qatt")];

const touch = () => ({ ...TOUCH_OFF, ...(state.heritageTouch || {}) });

/* a hand drawn frame in page units, so the wobble stays a pen wobble and
   does not get stretched into bulges across a whole sheet */
const handFrames = new Map();
function handFrame(seed) {
  if (handFrames.has(seed)) return handFrames.get(seed);
  const r = rng(seed * 7919);
  const W = 200, H = 285;
  // each side is a run of short nearly straight strokes with a slight drift
  const side = (x1, y1, x2, y2) => {
    const n = 9;
    let d = "";
    for (let i = 1; i <= n; i += 1) {
      const t = i / n;
      const j = i === n ? 0 : (r() - 0.5) * 0.7;
      const x = x1 + (x2 - x1) * t + (y1 === y2 ? 0 : j);
      const y = y1 + (y2 - y1) * t + (x1 === x2 ? 0 : j);
      d += ` L${x.toFixed(2)} ${y.toFixed(2)}`;
    }
    return d;
  };
  const box = (i) => `M${i} ${i}${side(i, i, W - i, i)}${side(W - i, i, W - i, H - i)}${side(W - i, H - i, i, H - i)}${side(i, H - i, i, i)}Z`;
  const svg = `<svg class="art art--frame" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${box(0.6)}" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><path d="${box(2.2)}" fill="none" stroke="currentColor" stroke-width="0.8" stroke-linejoin="round" opacity="0.6" vector-effect="non-scaling-stroke"/></svg>`;
  handFrames.set(seed, svg);
  return svg;
}

/* Turn any heritage design (a concept, a kept design or the one being worked
   on) into touches: its divider becomes the edge ornament, its corners and
   frame carry over, its header drawings go in the template's header and
   behind the menu, and its palette can colour the ornaments. */
function touchFromDesign(d, label) {
  const scene = (id) => (SCENES.some((x) => x.id === id) ? id : "none");
  const divider = d.divider === "qatt" ? "band" : ORNAMENTS.some((o) => o.id === d.divider) ? d.divider : "laurel";
  const headScene = scene(d.header && d.header.drinks);
  const backScene = scene(d.header && d.header.desserts);
  return {
    on: true,
    from: label,
    edge: divider,
    corners: CORNERS.some((c) => c.id === d.corners) ? d.corners : "none",
    frame: d.frame === "ink" || d.frame === "brass" ? "hand" : "none",
    scene: backScene === "qatt" ? "none" : backScene,
    head: headScene === "none" ? "orn" : headScene,
    palette: d.palette || null,
    colours: "heritage",
    titles: true,
    mounts: ["arch", "tile", "stamp", "polaroid", "frieze"].includes(d.photo),
    strength: 0.08,
    seed: d.seed || touch().seed
  };
}

const touchSources = () => [
  ...CONCEPTS.map((c) => ({ id: `c:${c.id}`, name: c.name, design: { ...fromConcept(c.id), seed: touch().seed } })),
  ...PRESETS.filter((p) => /^h-/.test(p.id) && p.heritage).map((p) => ({ id: `p:${p.id}`, name: p.name, design: p.heritage })),
  ...(state.heritage ? [{ id: "w:heritage", name: `Working on: ${designLabel(state.heritage)}`, design: state.heritage }] : [])
];

const touchPalette = (t) => (t.colours === "heritage" && t.palette ? PALETTES.find((p) => p.id === t.palette) : null);

function touchHtml() {
  const t = touch();
  if (!t.on) return "";
  const parts = [];
  if (t.scene !== "none") parts.push(`<span class="hx-scene" data-css="opacity:${Number(t.strength) || 0.1}">${draw("scene", t.scene, t.seed, 1)}</span>`);
  if (t.frame === "hand") parts.push(`<span class="hx-frame">${handFrame(t.seed)}</span>`);
  if (t.edge === "band") parts.push(`<span class="hx-band hx-band--top">${qattStrip(t.seed, 40)}</span><span class="hx-band hx-band--bottom">${qattStrip(t.seed + 1, 40)}</span>`);
  else if (t.edge !== "none") {
    const o = draw("orn", t.edge, t.seed, 1);
    parts.push(`<span class="hx-edge hx-edge--top"><i></i>${o}<i></i></span><span class="hx-edge hx-edge--bottom"><i></i>${o}<i></i></span>`);
  }
  if (t.corners !== "none") parts.push(["tl", "tr", "bl", "br"].map((c) => `<span class="cn cn--${t.corners} cn--${c}"></span>`).join(""));
  const pal = touchPalette(t);
  const vars = pal ? ` data-hx-accent="${pal.accent}" data-css="--q1:${pal.q[0]};--q2:${pal.q[1]};--q3:${pal.q[2]};--q4:${pal.q[3]}"` : "";
  return `<div class="hx" aria-hidden="true"${vars}>${parts.join("")}</div>`;
}

function withTouches(html) {
  const extra = touchHtml();
  return extra ? html.replace(/<\/article>/g, `${extra}</article>`) : html;
}

/* ---------------- touches that follow the template's own layout ----------------

   After a sheet template is laid out, each place that can carry a drawing is
   measured: the header, the page and section titles and the dessert photos.
   A drawing goes only into empty space that is really there, sized from that
   space, and coloured so it reads against whatever sits behind it. Nothing
   is added to the flow, so pagination, names and prices never change. */

const MM_PAPER = { a4: [210, 297], a5: [148, 210], phone: [118, 236] };

function rgbOf(str) {
  const m = String(str).match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
  return { r, g, b, a };
}
function lum({ r, g, b }) {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrast(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
function hexRgb(hex) {
  const h = hex.replace("#", "");
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: 1 };
}
function backdrop(el) {
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
    const c = rgbOf(getComputedStyle(n).backgroundColor);
    if (c && c.a > 0.5) return { css: getComputedStyle(n).backgroundColor, rgb: c };
  }
  return { css: "#ffffff", rgb: { r: 255, g: 255, b: 255, a: 1 } };
}

/* the colour for a drawing in a slot: the heritage accent when it reads
   well on that background, otherwise the template's own secondary text */
function slotColour(slot, sample, accent) {
  const bg = backdrop(slot);
  const own = getComputedStyle(sample || slot).color;
  let colour = own;
  if (accent && contrast(hexRgb(accent), bg.rgb) >= 2.4) colour = accent;
  return { colour, bg: bg.css };
}

/* text and pictures inside a slot, as boxes */
function contentBoxes(slot) {
  const out = [];
  slot.querySelectorAll("*").forEach((el) => {
    if (el.closest(".hxs")) return;
    const media = /^(IMG|SVG|CANVAS|svg)$/.test(el.tagName);
    const text = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!media && !text) return;
    if (media && el.parentElement && el.parentElement.closest("svg")) return;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    out.push(r);
  });
  ["::before", "::after"].forEach((pseudo) => {
    const cs = getComputedStyle(slot, pseudo);
    if (cs.content && cs.content !== "none" && cs.content !== "normal" && cs.content !== '""' && cs.position !== "absolute") out.push(null);
  });
  return out;
}

/* the widest empty run between two pieces of content, on a shared line */
function innerGap(slot) {
  const boxes = contentBoxes(slot);
  if (boxes.includes(null) && boxes.length < 3) { /* a pseudo element we cannot see may sit there */ }
  const real = boxes.filter(Boolean);
  if (real.length < 2) return null;
  const sr = slot.getBoundingClientRect();
  const spans = real.map((r) => [r.left, r.right, r.top, r.bottom]).sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const sp of spans) {
    const last = merged[merged.length - 1];
    if (last && sp[0] <= last[1]) { last[1] = Math.max(last[1], sp[1]); last[2] = Math.min(last[2], sp[2]); last[3] = Math.max(last[3], sp[3]); }
    else merged.push([...sp]);
  }
  let best = null;
  for (let i = 0; i < merged.length - 1; i++) {
    const a = merged[i], b = merged[i + 1];
    const w = b[0] - a[1];
    // both sides must share a line, or the gap is not a real gap
    const top = Math.max(a[2], b[2]), bottom = Math.min(a[3], b[3]);
    if (bottom - top < 2) continue;
    if (!best || w > best.w) best = { x0: a[1], x1: b[0], w, top: Math.min(a[2], b[2]), bottom: Math.max(a[3], b[3]), mid: (top + bottom) / 2 };
  }
  if (!best) return null;
  return { ...best, sr };
}

function hostOf(slot) {
  if (getComputedStyle(slot).position === "static") slot.classList.add("hxs-host");
  return slot;
}

function putInGap(slot, gap, mmPx, html, wMm, hMm, colour, extra = "") {
  const el = document.createElement("span");
  el.className = `hxs ${extra}`.trim();
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = html;
  const sr = gap.sr;
  const cx = (gap.x0 + gap.x1) / 2 - sr.left;
  const cy = gap.mid - sr.top;
  el.style.setProperty("left", `${(cx / sr.width) * 100}%`);
  el.style.setProperty("top", `${(cy / sr.height) * 100}%`);
  el.style.setProperty("width", `${wMm}mm`);
  if (hMm) el.style.setProperty("height", `${hMm}mm`);
  el.style.setProperty("color", colour.colour);
  el.style.setProperty("--art-bg", colour.bg);
  el.style.setProperty("--hx-bg", colour.bg);
  hostOf(slot).append(el);
  return el;
}

// The drawing that belongs with a heading, from the existing spot art.
const SPOT_RULES = [
  [/cold|iced|ice\b|بارد/i, "iced"],
  [/hot|ساخن/i, "cup"],
  [/tiramisu|تيراميسو/i, "tiramisu"],
  [/cookie|كوكيز/i, "cookies"],
  [/dessert|cake|sweet|حلو|كيك/i, "cake"],
];
// Drawings offered for the Beverages and Desserts page titles.
const PAGE_SPOTS = ["cup", "espresso", "v60", "iced", "finjan", "dallah", "cake", "cookies", "tiramisu"];
// Which kind of title a slot is, so each kind can be switched off on its own.
const TITLE_KINDS = [["page", "Page titles"], ["hot", "Hot drinks"], ["cold", "Cold drinks"], ["desserts", "Desserts"], ["other", "Other categories"]];
function titleKind(slot, sheet) {
  if (slot.classList.contains("s-duo-title")) return sheet.dataset.duo === "desserts" && slot.dataset.ci ? "desserts" : "page";
  const spot = themeSpot(slot, sheet);
  return spot === "cup" ? "hot" : spot === "iced" ? "cold" : ["cake", "cookies", "tiramisu"].includes(spot) || sheet.dataset.duo === "desserts" ? "desserts" : "other";
}
function themeSpot(slot, sheet) {
  // the page titles take the ornament unless a drawing is picked for them
  if (slot.classList.contains("s-duo-title") && titleKind(slot, sheet) === "page") {
    const t = touch();
    const id = sheet.dataset.duo === "desserts" ? t.dessertSpot : t.bevSpot;
    return id && id !== "orn" && SPOTS.some((x) => x.id === id) ? id : null;
  }
  const sec = slot.closest(".s-cat");
  const text = `${sec ? sec.dataset.cat || "" : ""} ${slot.querySelector("h1, h2")?.textContent || ""} ${slot.querySelector("p, .s-ar-title")?.textContent || ""}`;
  for (const [re, id] of SPOT_RULES) if (re.test(text)) return id;
  return null;
}

function placeTouchSlots(root) {
  const t = touch();
  root.querySelectorAll(".hxs").forEach((el) => el.remove());
  if (!t.on) return;
  const pal = touchPalette(t);
  const accent = pal && pal.accent;
  root.querySelectorAll(".sheet").forEach((sheet) => {
    if (sheet.classList.contains("hp")) return;
    const paper = MM_PAPER[sheet.dataset.paper] || MM_PAPER.a4;
    const wide = sheet.dataset.orientation === "landscape" ? paper[1] : paper[0];
    const rect = sheet.getBoundingClientRect();
    if (!rect.width) return;
    const mmPx = wide / rect.width;
    const px = (mm) => mm / mmPx;

    // overlay colour: the heritage accent if it reads on this paper
    const hx = sheet.querySelector(".hx");
    if (hx) {
      const want = hx.dataset.hxAccent;
      const bg = backdrop(sheet).rgb;
      if (want && contrast(hexRgb(want), bg) >= 2.2) hx.style.setProperty("--hx-accent", want);
      else hx.style.removeProperty("--hx-accent");
    }

    // header: a heritage drawing, or an ornament on a fine rule
    const top = sheet.querySelector(".s-top");
    const orn = t.edge === "band" || t.edge === "none" ? "diamond" : t.edge;
    if (top && t.head !== "none") {
      const gap = innerGap(top);
      if (gap) {
        const room = gap.w * mmPx - 10;
        const tall = (gap.bottom - gap.top) * mmPx;
        const colour = slotColour(top, top.querySelector(".s-kicker") || top, accent);
        if (t.head !== "orn" && room >= 34 && tall >= 10) {
          const w = Math.min(room, tall * 3.2, 84);
          putInGap(top, gap, mmPx, draw("scene", t.head, t.seed, 1), w, 0, colour, "hxs--scene");
        } else if (room >= 22) {
          const w = Math.min(room, 70);
          putInGap(top, gap, mmPx, `<i></i>${draw("orn", orn, t.seed, 1)}<i></i>`, w, 0, colour, "hxs--rule");
        } else if (room >= 12) {
          putInGap(top, gap, mmPx, draw("orn", orn, t.seed, 1), Math.min(room, 14), 0, colour, "hxs--orn");
        }
      }
    }

    // page and section titles: a small ornament between English and Arabic
    if (t.titles) {
      sheet.querySelectorAll(".s-duo-title, .s-cat-head").forEach((slot) => {
        if (slot.closest('[data-cont="quiet"]')) return;
        if (String(t.skip || "").split(",").includes(titleKind(slot, sheet))) return;
        const gap = innerGap(slot);
        if (!gap) return;
        const room = gap.w * mmPx;
        const tall = (gap.bottom - gap.top) * mmPx;
        const big = slot.classList.contains("s-duo-title");
        const sample = slot.querySelector("p, .s-ar-title") || slot;
        const colour = slotColour(slot, sample, accent);
        const spot = t.icons !== "orn" && themeSpot(slot, sheet);
        if (spot) {
          // a square drawing that suits the heading: a cup for hot drinks, an
          // iced cup for cold drinks, a dallah for the drinks page
          const side = Math.min(big ? 13 : 7.5, tall * (big ? 1.05 : 1.6), room - 6);
          if (side >= 4) {
            const cls = big && room >= 40 ? "hxs--rule hxs--title hxs--spot" : "hxs--orn hxs--patch hxs--spot";
            const html = big && room >= 40 ? `<i></i>${draw("spot", spot, t.seed, 1)}<i></i>` : draw("spot", spot, t.seed, 1);
            const el = putInGap(slot, gap, mmPx, html, big && room >= 40 ? Math.min(room - 12, 110) : side, 0, colour, cls);
            el.style.setProperty("--spot", `${side}mm`);
            return;
          }
        }
        const ornW = Math.min(big ? 16 : 9, tall * 2.4, room - 6);
        if (ornW < 5) return;
        if (big && room >= 40) putInGap(slot, gap, mmPx, `<i></i>${draw("orn", orn, t.seed, 1)}<i></i>`, Math.min(room - 12, 110), 0, colour, "hxs--rule hxs--title");
        else putInGap(slot, gap, mmPx, draw("orn", orn, t.seed, 1), ornW, 0, colour, "hxs--orn hxs--patch");
      });
    }

    // dessert photos: small photo mounts on the corners of the picture
    if (t.mounts) {
      sheet.querySelectorAll(".s-duo-card").forEach((card) => {
        const img = card.querySelector(".s-duo-photo");
        if (!img) return;
        const mount = () => {
          card.querySelectorAll(".hxs--mount").forEach((m) => m.remove());
          const cr = card.getBoundingClientRect();
          const ir = img.getBoundingClientRect();
          if (!cr.width || !ir.width) return;
          let { left, top: tp, width, height } = ir;
          if (getComputedStyle(img).objectFit === "contain" && img.naturalWidth) {
            const s = Math.min(width / img.naturalWidth, height / img.naturalHeight);
            const w = img.naturalWidth * s, h = img.naturalHeight * s;
            left += (width - w) / 2; tp += getComputedStyle(img).objectPosition.includes("100%") ? height - h : (height - h) / 2; width = w; height = h;
          }
          const size = Math.min(px(4.2), width / 6, height / 6);
          if (size < px(1.6)) return;
          const colour = slotColour(card, card.querySelector(".s-name") || card, accent);
          [["tl", 0, 0], ["tr", 1, 0], ["bl", 0, 1], ["br", 1, 1]].forEach(([k, fx, fy]) => {
            const el = document.createElement("span");
            el.className = `hxs hxs--mount hxs--${k}`;
            el.setAttribute("aria-hidden", "true");
            el.innerHTML = '<svg viewBox="0 0 10 10" aria-hidden="true"><path class="m" d="M0 0H10L0 10Z"/><path class="l" d="M10 0L0 10"/></svg>';
            const x = left + fx * width - cr.left - (fx ? size : 0);
            const y = tp + fy * height - cr.top - (fy ? size : 0);
            el.style.setProperty("left", `${(x / cr.width) * 100}%`);
            el.style.setProperty("top", `${(y / cr.height) * 100}%`);
            el.style.setProperty("width", `${(size / cr.width) * 100}%`);
            el.style.setProperty("aspect-ratio", "1");
            el.style.setProperty("color", colour.colour);
            el.style.setProperty("--hx-bg", colour.bg);
            hostOf(card).append(el);
          });
        };
        if (img.complete) mount();
        else img.addEventListener("load", mount, { once: true });
      });
    }
  });
}

let slotTimer = 0;
function placeTouchesSoon(root) {
  placeTouchSlots(root);
  cancelAnimationFrame(slotTimer);
  slotTimer = requestAnimationFrame(() => placeTouchSlots(root));
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => placeTouchSlots(byId("canvas")));

/* ---------------- canvas ---------------- */

function renderHeritageCanvas() {
  const d = ensureDesign();
  const canvas = byId("canvas");
  // On phones the canvas is hidden while editing. Measure in the offscreen
  // probe so opening Preview or Print doesn't reveal an unfitted draft.
  const root = canvas.clientWidth ? canvas : byId("probe");
  root.innerHTML = pagesHtml(state.heritage).split("</article>").filter((c) => c.includes("class=\"hp")).map((c) => `<div class="sheet-wrap hs-wrap">${c}</article></div>`).join("");
  hydrate(root);
  const tight = fit(root, true);
  if (root !== canvas) canvas.replaceChildren(...root.children);
  const n = canvas.children.length;
  const wide = d.layout.orientation === "landscape";
  const orientation = wide ? "landscape" : "portrait";
  byId("heritageOrientation").value = orientation;
  byId("heritageLogoSize").value = d.header.logoSize || "original";
  byId("stageMeta").textContent = `A4 ${orientation} · ${n} page${n === 1 ? "" : "s"} · ${designLabel(state.heritage)}`;
  const hint = byId("printHint");
  if (hint) hint.textContent = `Heritage design on A4 ${orientation}. Save as PDF in A4 with margins set to None.`;
  [["a4Rule", wide ? "not all" : "print"], ["a4WideRule", wide ? "print" : "not all"], ["a5Rule", "not all"], ["phoneRule", "not all"]].forEach(([id, media]) => {
    const rule = byId(id);
    if (rule) rule.media = media;
  });
  applyZoom();
  if (tight.length) byId("stageMeta").textContent += ` · ${tight.join(" and ")} page is very full`;
  saveEdits();
  if (window.afterRender) window.afterRender();
  if (typeof placeBar === "function") placeBar();
}

window.renderCanvas = function renderCanvas() {
  const on = active();
  document.body.classList.toggle("hs-on", on);
  byId("heritageEditTools").hidden = !on;
  byId("heritageQrSection").hidden = !on;
  if (on) renderHeritageCanvas();
  else {
    orig.renderCanvas();
    hydrate(byId("canvas"));
    placeTouchesSoon(byId("canvas"));
  }
  renderPanels();
};

/* Compare and every other caller of build() see heritage pages for heritage ids. */
window.build = function build(preset) {
  if (isHeritage(preset)) return pagesHtml(designFor(preset));
  return withTouches(orig.build(preset));
};

window.snapshot = function snapshot() {
  const data = JSON.parse(orig.snapshot());
  data.heritage = state.heritage ? normal(state.heritage) : null;
  data.heritageReturn = state.heritageReturn || null;
  data.heritageTouch = state.heritageTouch || null;
  if (exporting) data.heritageUploads = usedUploads([data.heritage, CATEGORIES]);
  return JSON.stringify(data);
};

window.restore = function restore(json) {
  let data;
  try { data = typeof json === "string" ? JSON.parse(json) : json; } catch { return false; }
  if (!orig.restore(data)) return false;
  const design = data.heritage || PRESETS.find((p) => p.id === state.preset)?.heritage;
  state.heritage = design ? normal(clone(design)) : null;
  state.heritageReturn = data.heritageReturn || null;
  state.heritageTouch = data.heritageTouch || null;
  if (Array.isArray(data.heritageUploads)) importUploads(data.heritageUploads);
  return true;
};

window.applyPreset = function applyPreset(id) {
  if (!isHeritage(id)) return orig.applyPreset(id);
  if (!active()) state.heritageReturn = state.preset;
  const entry = PRESETS.find((p) => p.id === id);
  if (entry && entry.heritage) state.heritage = normal(clone(entry.heritage));
  else ensureDesign();
  state.preset = id;
  state.templateName = null;
  state.approved = false;
};

window.currentLook = function currentLook() {
  const look = orig.currentLook();
  if (isHeritage(look.preset) && state.heritage) look.heritage = normal(clone(state.heritage));
  else look.heritageTouch = clone(state.heritageTouch) || null;
  return look;
};

window.applySavedLook = function applySavedLook(look, name) {
  const previous = state.preset;
  orig.applySavedLook(look, name);
  if (active()) {
    if (!isHeritage(previous)) state.heritageReturn = previous;
    const design = look.heritage || PRESETS.find((p) => p.id === state.preset)?.heritage;
    state.heritage = design ? normal(clone(design)) : freshDesign();
  } else if (Object.hasOwn(look, "heritageTouch")) {
    state.heritageTouch = clone(look.heritageTouch);
  }
};

/* Ready made designs: heritage entries get their colours as the swatch and
   the working studio entry stays out of the list. Numbers follow the list. */
window.renderPresets = function renderPresets() {
  orig.renderPresets();
  const box = byId("presets");
  box.querySelectorAll("[data-preset=\"heritage\"]").forEach((b) => b.remove());
  box.querySelectorAll(".preset").forEach((b, i) => {
    const num = b.querySelector(".preset__num");
    if (num) num.textContent = String(i + 1).padStart(2, "0");
    const p = PRESETS.find((x) => x.id === b.dataset.preset);
    if (!p || !p.heritage) return;
    b.classList.add("preset--heritage");
    const sw = b.querySelector(".preset__sw");
    if (sw) {
      sw.removeAttribute("data-ground");
      sw.removeAttribute("data-accent");
      sw.removeAttribute("data-cat-style");
      sw.className = "preset__sw hs-psw";
      sw.innerHTML = `<i class="sw-a pal-${hesc(p.heritage.palette)}"></i><i class="sw-c pal-${hesc(p.heritage.palette)}"></i>`;
    }
  });
  paintSwatches(box);
};

/* ---------------- returning to the sheet designs ---------------- */

function backToSheet() {
  const back = state.heritageReturn && !isHeritage(state.heritageReturn) && PRESETS.some((p) => p.id === state.heritageReturn) ? state.heritageReturn : "classic";
  saveEdits(true);
  state.preset = back;
  state.templateName = null;
  showTemplatePreview(PRESETS.find((p) => p.id === back).name);
}

function useHeritage(mutate, message) {
  saveEdits(true);
  if (!active()) state.heritageReturn = state.preset;
  ensureDesign();
  mutate(state.heritage);
  state.preset = "heritage";
  state.templateName = null;
  state.approved = false;
  showTemplatePreview(designLabel(state.heritage));
  if (message) toast(message);
}

/* A change to the heritage design on the canvas. One undo step each. */
function commit(mutate) {
  if (!active()) return;
  ensureDesign();
  mutate(state.heritage);
  renderCanvas();
  if (window.afterSync) window.afterSync();
}

window.setHeritageFormat = (key, value) => {
  const options = { "layout.orientation": ORIENTATIONS, "header.logoSize": LOGO_SIZES };
  if (!Object.hasOwn(options, key) || !options[key].some(({ id }) => id === value) || !active()) return false;
  commit((d) => setPath(d, key, value));
  saveEdits(true);
  return true;
};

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

/* Within a concept its identity stays and colour, drawings, layout and hand
   vary. Mixing takes each unlocked group from a different concept. Parts the
   owner keeps are never changed. */
let variations = [];
function generate(count = 6) {
  const base = normal(state.heritage || freshDesign());
  const concept = CONCEPTS.find((c) => c.id === base.concept);
  const unlocked = GROUPS.map((g) => g.id).filter((g) => !ui.locks[g]);
  variations = Array.from({ length: count }, () => {
    const d = clone(base);
    d.seed = newSeed();
    d.mix = [];
    if (ui.scope === "concept") {
      applyLook(fromConcept(base.concept), d);
      ["palette", "header", "spots", "layout", "hand"].filter((g) => unlocked.includes(g)).forEach((g) => randomGroup(d, g, concept));
      GROUPS.forEach((g) => { if (ui.locks[g.id]) GROUP_KEYS[g.id].forEach((k) => (d[k] = clone(base[k]))); });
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
    d.layout.orientation = base.layout.orientation;
    d.header.logoSize = base.header.logoSize;
    return normal(d);
  });
  openVariations();
}

/* ---------------- small page previews ---------------- */

function mountPages(holder, d, pageWidthPx) {
  holder.innerHTML = pagesHtml(d).split("</article>").filter((c) => c.includes("class=\"hp")).map((c) => `<div class="hs-pv">${c}</article></div>`).join("");
  holder.querySelectorAll(".hs-pv").forEach((pv) => pv.style.setProperty("zoom", String(pageWidthPx / sheetWidthPx(pv.firstElementChild))));
  hydrate(holder);
  fit(holder);
}

/* Compare renders through build(); its pages need their colours applied. */
function watchCompare() {
  const grid = byId("compareGrid");
  if (!grid) return;
  new MutationObserver(() => {
    if (!grid.querySelector(".hp, .hx")) return;
    hydrate(grid);
    fit(grid, true);
    layoutCompare();
    requestAnimationFrame(() => placeTouchSlots(grid));
  }).observe(grid, { childList: true });
}

/* ---------------- panel building blocks ---------------- */

function paintSwatches(root) {
  root.querySelectorAll(".sw-a, .sw-b, .sw-c").forEach((el) => {
    const id = [...el.classList].find((c) => c.startsWith("pal-"));
    const p = id && PALETTES.find((x) => x.id === id.slice(4));
    if (!p) return;
    const c = el.classList.contains("sw-a") ? p.paper : el.classList.contains("sw-b") ? p.ink : p.accent;
    el.style.setProperty("--c", c);
  });
}

function getPath(o, path) { return path.split(".").reduce((a, k) => (a == null ? a : a[k]), o); }
function setPath(o, path, v) {
  const ks = path.split(".");
  const last = ks.pop();
  const t = ks.reduce((a, k) => (a[k] = a[k] ?? {}), o);
  t[last] = v;
}

const opt = (list, cur) => list.map((o) => `<option value="${hesc(o.id)}"${String(o.id) === String(cur) ? " selected" : ""}>${hesc(o.name)}</option>`).join("");

function selectRow(label, path, list, type = "") {
  const d = state.heritage;
  return `<label class="hs-row"><span>${hesc(label)}</span><select class="hs-select" data-hset="${path}"${type ? ` data-htype="${type}"` : ""}>${opt(list, getPath(d, path))}</select></label>`;
}

function toggleRow(label, path) {
  const on = Boolean(getPath(state.heritage, path));
  return `<label class="hs-row hs-row--switch"><span>${hesc(label)}</span><span class="switch"><input type="checkbox" data-hset="${path}" data-htype="bool"${on ? " checked" : ""}><span></span></span></label>`;
}

function chips(path, list, type = "") {
  const cur = getPath(state.heritage, path);
  return `<div class="hs-chips">${list.map((o) => {
    const on = String(cur) === String(o.id);
    return `<button type="button" class="hs-chip${on ? " is-on" : ""}" data-hset="${path}" data-hval="${hesc(o.id)}"${type ? ` data-htype="${type}"` : ""} aria-pressed="${on}">${hesc(o.name)}</button>`;
  }).join("")}</div>`;
}

const uploadChoices = () => [...UPLOADS.values()].map((u) => ({ id: `up:${u.id}`, name: `Your picture: ${u.name}`, upload: u }));

function artPicker(path, kind, list, { none = true, uploads = true } = {}) {
  const d = state.heritage;
  const cur = getPath(d, path);
  const items = [...(none ? [{ id: "none", name: "None" }] : []), ...list, ...(uploads ? uploadChoices() : [])];
  return `<div class="hs-art hs-art--${kind}">${items.map((it) => {
    const face = it.upload ? `<img src="${it.upload.src}" alt="">` : it.id === "none" ? `<span class="hs-art__none">None</span>` : draw(kind, it.id, d.seed, d.rough);
    const on = cur === it.id;
    return `<button type="button" class="hs-tile${on ? " is-on" : ""}" data-hset="${path}" data-hval="${hesc(it.id)}" aria-pressed="${on}" title="${hesc(it.name)}"><span class="hs-tile__face">${face}</span><span class="hs-tile__name">${hesc(it.name)}</span></button>`;
  }).join("")}</div>`;
}

function tools(id) {
  return `<div class="hs-tools">
    <label class="hs-row hs-row--switch"><span>Keep when generating</span><span class="switch"><input type="checkbox" data-hlock="${id}"${ui.locks[id] ? " checked" : ""}><span></span></span></label>
    <label class="hs-row"><span>Take from</span><select class="hs-select" data-htake="${id}"><option value="">Choose a concept</option>${CONCEPTS.map((c) => `<option value="${c.id}">${hesc(c.name)}</option>`).join("")}</select></label>
  </div>`;
}

const sub = (t) => `<h4 class="hs-sub">${hesc(t)}</h4>`;

/* ---------------- panel sections ---------------- */

function choosePanel() {
  const d = state.heritage;
  const on = active();
  const status = on
    ? `<p class="hs-status"><b>On the canvas:</b> ${hesc(designLabel(d))}${state.preset !== "heritage" ? `, from ${hesc(PRESETS.find((p) => p.id === state.preset)?.name || "")}` : ""}.</p>
       <p class="group__hint">Click a menu item, heading, photo or QR code to edit it on the page.</p>
       <div class="hs-chips">
         <button type="button" class="btn" data-hjump="heritage-look">Colours &amp; layout</button>
         <button type="button" class="btn" data-hjump="menu">Items &amp; prices</button>
         <button type="button" class="btn" data-heritage-edit-qr>Edit QR code</button>
         <button type="button" class="btn" data-hjump="foot">Footer &amp; contact</button>
         <button type="button" class="btn" data-hact="save-copy">Save as my design</button>
         <button type="button" class="btn" data-hact="back">Back to sheet designs</button>
       </div>`
    : `<p class="hs-status">The canvas shows a sheet design. No heritage design is in use.</p>
       ${d ? `<button type="button" class="btn" data-hact="resume">Show my heritage design: ${hesc(designLabel(d))}</button>` : ""}`;
  const cards = CONCEPTS.map((c) => {
    const isOn = on && d && d.concept === c.id;
    const sw = c.palettes.map((pid) => {
      const p = PALETTES.find((x) => x.id === pid);
      return `<button type="button" class="hs-sw" data-hconcept="${c.id}" data-hpalette="${pid}" title="Use ${hesc(c.name)} in ${hesc(p.name)}" aria-label="Use ${hesc(c.name)} in ${hesc(p.name)}"><i class="sw-a pal-${pid}"></i><i class="sw-c pal-${pid}"></i></button>`;
    }).join("");
    const added = templateFor(c.id);
    return `<article class="hs-card${isOn ? " is-on" : ""}">
      <div class="hs-card__thumb" data-hthumb="${c.id}" aria-hidden="true"></div>
      <div class="hs-card__body">
        <h3 class="hs-card__name">${hesc(c.name)}</h3>
        <p class="hs-card__note">${hesc(c.note)}</p>
        <div class="hs-card__acts">
          <button type="button" class="quick__b" data-hconcept="${c.id}">${isOn && state.preset === "heritage" && !state.templateName ? "Reset to original concept" : "Use this template"}</button>
        </div>
        <details class="hs-card__options"><summary>Palette &amp; library options</summary>
          <div class="hs-card__sw">${sw}</div>
          <button type="button" class="quick__b" data-htpl-concept="${c.id}" aria-pressed="${Boolean(added)}">${added ? "In Ready made designs" : "Add to Ready made designs"}</button>
        </details>
      </div>
    </article>`;
  }).join("");
  byId("hsStatus").innerHTML = status;
  byId("hsConcepts").innerHTML = cards;
}

function generatePanel() {
  const d = state.heritage;
  byId("hsGenerate").innerHTML = `<div class="hs-chips">
      <button type="button" class="hs-chip${ui.scope === "concept" ? " is-on" : ""}" data-hscope="concept" aria-pressed="${ui.scope === "concept"}">Within ${hesc(conceptName((d || freshDesign()).concept))}</button>
      <button type="button" class="hs-chip${ui.scope === "mix" ? " is-on" : ""}" data-hscope="mix" aria-pressed="${ui.scope === "mix"}">Mix all concepts</button>
    </div>
    <button type="button" class="btn btn--solid hs-wide" data-hact="generate">Generate six variations</button>`;
}

function templatesPanel() {
  const list = PRESETS.filter((p) => /^h-/.test(p.id));
  const d = state.heritage;
  byId("hsTemplates").innerHTML = `${d ? `<div class="mine__add">
      <input class="mine__in" id="hsTplName" type="text" maxlength="40" autocomplete="off" placeholder="Name, e.g. Heritage olive" aria-label="Name for this heritage design">
      <button type="button" class="btn" data-hact="addtpl">Add</button>
    </div>` : `<p class="note note--tight">Choose a concept first, then add it here.</p>`}
    <div class="mine">${list.length ? list.map((p) => `<div class="mine__row">
        <button type="button" class="mine__apply" data-htpl-use="${p.id}">${hesc(p.name)}<small>${hesc(designLabel(p.heritage))} · A4 ${p.heritage.layout?.orientation === "landscape" ? "landscape" : "portrait"}</small></button>
        <button type="button" class="ed__btn ed__btn--del" data-htpl-del="${p.id}" aria-label="Remove ${hesc(p.name)} from Ready made designs">×</button>
      </div>`).join("") : `<p class="note note--tight">None added yet. Ready made designs shows only the sheet designs.</p>`}</div>`;
}

function touchPanel() {
  const t = touch();
  const box = byId("hsTouch");
  const tile = (key, list, kind) => `<div class="hs-art hs-art--${kind}">${list.map((o) => {
    const on = String(t[key]) === String(o.id);
    const face = o.id === "none" ? `<span class="hs-art__none">None</span>`
      : kind === "edge" ? (o.id === "band" ? qattStrip(t.seed, 40) : draw("orn", o.id, t.seed, 1))
      : kind === "corner" ? `<span class="hs-cnp"><span class="cn cn--${o.id} cn--tl"></span></span>`
      : draw("scene", o.id, t.seed, 1);
    return `<button type="button" class="hs-tile${on ? " is-on" : ""}" data-htouch="${key}" data-hval="${hesc(o.id)}" aria-pressed="${on}" title="${hesc(o.name)}"><span class="hs-tile__face">${face}</span><span class="hs-tile__name">${hesc(o.name)}</span></button>`;
  }).join("")}</div>`;
  box.innerHTML = `<label class="hs-row hs-row--switch"><span>Heritage touches on the sheet templates</span><span class="switch"><input type="checkbox" data-htouch-on="1"${t.on ? " checked" : ""}><span></span></span></label>
    ${active() ? `<p class="note note--tight">Shown on the sheet designs. Use Back to sheet designs to see them on the canvas.</p>` : ""}
    <div class="hs-touch"${t.on ? "" : " hidden"}>
      ${sub("Take from a heritage design")}
      <div class="hs-src">${touchSources().map((x) => {
        const d = x.design;
        const p = PALETTES.find((q) => q.id === d.palette) || PALETTES[0];
        const on = t.from === x.name;
        return `<button type="button" class="hs-srcb${on ? " is-on" : ""}" data-htouch-from="${hesc(x.id)}" aria-pressed="${on}"><span class="hs-srcb__art" data-css="--paper:${p.paper};--ink:${p.ink};--accent:${p.accent};--panel:${p.panel};--q1:${p.q[0]};--q2:${p.q[1]};--q3:${p.q[2]};--q4:${p.q[3]};--art-bg:${p.paper}">${draw("scene", (d.header && d.header.drinks) || "towers", t.seed, 1)}</span><span class="hs-srcb__name">${hesc(x.name)}</span></button>`;
      }).join("")}</div>
      ${t.from ? `<p class="note note--tight">From ${hesc(t.from)}. Change any part below.</p>` : ""}
      ${sub("Colours")}
      <div class="hs-chips">${[["template", "Template colours"], ["heritage", "Heritage colours"]].map(([id, name]) => `<button type="button" class="hs-chip${t.colours === id ? " is-on" : ""}" data-htouch="colours" data-hval="${id}" aria-pressed="${t.colours === id}"${id === "heritage" && !t.palette ? " disabled" : ""}>${name}</button>`).join("")}</div>
      ${sub("In the header")}
      <div class="hs-chips">${[{ id: "none", name: "Nothing" }, { id: "orn", name: "Ornament" }, ...SCENES].map((o) => `<button type="button" class="hs-chip${t.head === o.id ? " is-on" : ""}" data-htouch="head" data-hval="${o.id}" aria-pressed="${t.head === o.id}">${hesc(o.name)}</button>`).join("")}</div>
      <p class="note note--tight">It goes into the empty part of the template's header and is sized to fit. If a header has no room, nothing is added.</p>
      <label class="hs-row hs-row--switch"><span>Ornaments between English and Arabic titles</span><span class="switch"><input type="checkbox" data-htouch-flag="titles"${t.titles ? " checked" : ""}><span></span></span></label>
      ${t.titles ? `<div class="hs-chips">${[["theme", "Drawings that match each title"], ["orn", "The same ornament everywhere"]].map(([id, name]) => `<button type="button" class="hs-chip${(t.icons || "theme") === id ? " is-on" : ""}" data-htouch="icons" data-hval="${id}" aria-pressed="${(t.icons || "theme") === id}">${name}</button>`).join("")}</div>
      <p class="note note--tight">Matching drawings: a cup for hot drinks, an iced cup for cold drinks and cake drawings for dessert categories. Other titles keep the ornament.</p>
      ${(t.icons || "theme") === "theme" ? [["bevSpot", "Beverages title"], ["dessertSpot", "Desserts title"]].map(([key, label]) => `${sub(label)}<div class="hs-chips">${[{ id: "orn", name: "Ornament" }, ...SPOTS.filter((x) => PAGE_SPOTS.includes(x.id))].map((o) => `<button type="button" class="hs-chip${(t[key] || "orn") === o.id ? " is-on" : ""}" data-htouch="${key}" data-hval="${o.id}" aria-pressed="${(t[key] || "orn") === o.id}">${hesc(o.name)}</button>`).join("")}</div>`).join("") : ""}
      ${sub("Show them on")}
      <div class="hs-chips">${TITLE_KINDS.map(([id, name]) => { const on = !String(t.skip || "").split(",").includes(id); return `<button type="button" class="hs-chip${on ? " is-on" : ""}" data-htouch-skip="${id}" aria-pressed="${on}">${name}</button>`; }).join("")}</div>` : ""}
      <label class="hs-row hs-row--switch"><span>Photo mounts on dessert photos</span><span class="switch"><input type="checkbox" data-htouch-flag="mounts"${t.mounts ? " checked" : ""}><span></span></span></label>
      ${sub("Quick sets")}
      <div class="hs-chips">${TOUCH_SETS.map((x) => `<button type="button" class="hs-chip" data-htouch-set="${x.id}">${hesc(x.name)}</button>`).join("")}</div>
      ${sub("Top and bottom edge")}${tile("edge", EDGES, "edge")}
      ${sub("Page corners")}${tile("corners", CORNERS, "corner")}
      ${sub("Drawing behind the menu")}${tile("scene", [{ id: "none", name: "None" }, ...SCENES.filter((x) => x.id !== "qatt")], "scene")}
      ${t.scene !== "none" ? `<label class="hs-row hs-row--range"><span>Strength</span><input type="range" min="0.04" max="0.2" step="0.01" value="${t.strength}" data-htouch-strength="1"></label>` : ""}
      ${toggleTouch("Hand drawn page frame", t.frame === "hand")}
      <button type="button" class="btn hs-wide" data-htouch-redraw="1">Redraw by hand</button>
    </div>`;
  hydrate(box);
}

function toggleTouch(label, on) {
  return `<label class="hs-row hs-row--switch"><span>${hesc(label)}</span><span class="switch"><input type="checkbox" data-htouch-frame="1"${on ? " checked" : ""}><span></span></span></label>`;
}

function setTouch(patch, message) {
  state.heritageTouch = { ...touch(), ...patch };
  renderCanvas();
  if (window.afterSync) window.afterSync();
  if (message) toast(message);
}

function lookPanels() {
  const d = state.heritage;
  const on = active() && d;
  byId("hsLookOff").hidden = Boolean(on);
  $$(".hs-look").forEach((g) => (g.hidden = !on));
  if (!on) return;
  const body = (id) => byId(`hsB-${id}`);
  const p = heritagePalette(d);
  const colorFields = [["paper", "Page"], ["panel", "Cards"], ["ink", "Text"], ["accent", "Accent"]].map(([k, label]) =>
    `<label class="hs-row"><span>${label}</span><input type="color" data-hcolour="${k}" value="${p[k]}"></label>`).join("");
  const lowContrast = Math.min(contrast(hexRgb(p.ink), hexRgb(p.paper)), contrast(hexRgb(p.ink), hexRgb(p.panel))) < 4.5;
  body("palette").innerHTML = `<label class="hs-row"><span>Palette</span><select class="hs-select" data-hpalette-select>${opt(PALETTES, d.palette)}</select></label>
    <div class="hs-colours">${colorFields}</div>${lowContrast ? '<p class="note note--tight">Choose a darker or lighter text colour for easier reading.</p>' : ""}
    ${Object.keys(d.colours).length ? '<button type="button" class="btn" data-hact="reset-colours">Reset to palette colours</button>' : ""}${tools("palette")}`;
  body("type").innerHTML = selectRow("English", "latin", FONTS_LATIN) + selectRow("Arabic", "arabic", FONTS_ARABIC) + tools("type");
  body("header").innerHTML = `${selectRow("Logo size", "header.logoSize", LOGO_SIZES)}${sub("Drinks page")}${artPicker("header.drinks", "scene", SCENES)}${sub("Desserts page")}${artPicker("header.desserts", "scene", SCENES)}${selectRow("Drawing position", "header.size", [{ id: "tall", name: "Soft background behind the logo" }, { id: "compact", name: "Beside the logo" }])}${tools("header")}`;
  body("spots").innerHTML = `${toggleRow("Show section drawings", "layout.spotsOn")}${SLOTS.map((s) => `<details class="hs-slot"${s.id === "hot" ? " open" : ""}><summary>${hesc(s.name)}</summary>${artPicker(`spots.${s.id}`, "spot", SPOTS)}</details>`).join("")}${tools("spots")}`;
  body("frame").innerHTML = `${sub("Section frame")}${chips("frame", FRAMES)}${sub("Section title")}${chips("title", TITLES)}${tools("frame")}`;
  body("ornament").innerHTML = `${sub("Rule ornament")}${artPicker("divider", "orn", ORNAMENTS, { uploads: false })}${sub("Page corners")}${chips("corners", CORNERS)}${sub("Paper")}${chips("texture", TEXTURES)}${tools("ornament")}`;
  const ups = (cur) => [...UPLOADS.values()].map((u) => `<option value="${u.id}"${cur === u.id ? " selected" : ""}>${hesc(u.name)}</option>`).join("");
  const photoRows = menu().desserts.items.map((it) => `<label class="hs-row"><span>${hesc(it.en)}</span><select class="hs-select" data-hphoto="${hesc(it.key)}"><option value="">Original photo</option>${ups(d.photos[it.key] || "")}</select></label>`).join("");
  const wide = d.layout.orientation === "landscape";
  const cols = (wide ? [5, 3, 4, 6] : [3, 2, 4]).map((id) => ({ id, name: String(id) }));
  const photoSizes = (wide ? [30, 34, 40] : [34, 30, 40]).map((id) => ({ id, name: { 30: "Compact", 34: "Standard", 40: "Larger" }[id] }));
  body("photo").innerHTML = `${sub("Photo frame")}${chips("photo", PHOTO_FRAMES)}${selectRow("Cards per row", wide ? "layout.dessertColsWide" : "layout.dessertCols", cols, "num")}${selectRow("Photo size", "layout.photoHeight", photoSizes, "num")}${toggleRow("Number the cards", "layout.numbers")}<p class="group__hint">Each photo shows in full by default. Click it in Preview to edit its framing.</p>${sub("Replace a photo with your own")}${UPLOADS.size ? photoRows : `<p class="note note--tight">Add pictures in Heritage pictures to use them here.</p>`}${tools("photo")}`;
  body("layout").innerHTML = selectRow("Page orientation", "layout.orientation", ORIENTATIONS) + selectRow("Drinks layout", "layout.drinks", DRINK_LAYOUTS) + selectRow("First list", "layout.first", [{ id: "hot", name: "Hot drinks first" }, { id: "cold", name: "Cold drinks first" }]) + selectRow("Item lines", "layout.lines", LINES) + selectRow("Languages", "layout.lang", LANG) + selectRow("Prices", "layout.price", PRICE) + toggleRow("Item descriptions", "layout.descriptions") + toggleRow("V60 and Espresso panels", "layout.brew") + toggleRow("Show contact details", "layout.footer") + toggleRow("Drinks page", "pages.drinks") + toggleRow("Desserts page", "pages.desserts") + tools("layout");
  body("hand").innerHTML = `${chips("rough", ROUGH, "num")}<button type="button" class="btn hs-wide" data-hact="reseed">Redraw by hand</button>${tools("hand")}`;
}

let picked = null;
function picturesPanel() {
  const d = state.heritage;
  const on = active() && d;
  byId("hsPicOff").hidden = Boolean(on);
  $$(".hs-pic").forEach((g) => (g.hidden = !on));
  if (!on) return;
  const slotSel = (u) => `<label class="hs-row"><span>Section drawing</span><select class="hs-select" data-hslot-up="${u.id}"><option value="">Choose a section</option>${SLOTS.map((s) => `<option value="${s.id}">${hesc(s.name)}</option>`).join("")}</select></label>`;
  const dessertSel = (u) => `<label class="hs-row"><span>Dessert photo</span><select class="hs-select" data-hdessert-up="${u.id}"><option value="">Choose a dessert</option>${menu().desserts.items.map((it) => `<option value="${hesc(it.key)}">${hesc(it.en)}</option>`).join("")}</select></label>`;
  byId("hsLib").innerHTML = UPLOADS.size ? [...UPLOADS.values()].map((u) => `<article class="hs-up">
      <img class="hs-up__img" src="${u.src}" alt="">
      <div class="hs-up__body">
        <input class="mine__in" data-hrename="${u.id}" value="${hesc(u.name)}" maxlength="60" aria-label="Picture name">
        <div class="quick">
          <button type="button" class="quick__b" data-hplace="${u.id}" data-hpage="drinks">Place on drinks page</button>
          <button type="button" class="quick__b" data-hplace="${u.id}" data-hpage="desserts">Place on desserts page</button>
          <button type="button" class="quick__b" data-hheader="${u.id}" data-hpage="drinks">Drinks header</button>
          <button type="button" class="quick__b" data-hheader="${u.id}" data-hpage="desserts">Desserts header</button>
          <button type="button" class="quick__b quick__b--wide" data-hbg="${u.id}">Page background</button>
        </div>
        ${slotSel(u)}${dessertSel(u)}
        <button type="button" class="btn hs-wide hs-warn" data-hdel="${u.id}">Delete picture</button>
      </div>
    </article>`).join("") : `<p class="note note--tight">No pictures yet.</p>`;
  const range = (s, k, label, min, max, step = 1) => `<label class="hs-row hs-row--range"><span>${label}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${s[k]}" data-hstk="${s.id}" data-hk="${k}"></label>`;
  byId("hsPlaced").innerHTML = (d.stickers || []).length ? d.stickers.map((s) => {
    const u = UPLOADS.get(s.upload);
    return `<article class="hs-stk${picked === s.id ? " is-on" : ""}">
      <header class="hs-stk__head">${u ? `<img src="${u.src}" alt="">` : ""}<b>${hesc(u ? u.name : "Missing picture")}</b><span>${s.page === "drinks" ? "Drinks page" : "Desserts page"}</span></header>
      ${range(s, "x", "Across", 0, 100)}${range(s, "y", "Down", 0, 100)}${range(s, "w", "Width", 4, 100)}${range(s, "rot", "Turn", -180, 180)}${range(s, "opacity", "Strength", 0.1, 0.4, 0.05)}
      <button type="button" class="btn hs-wide hs-warn" data-hunstk="${s.id}">Remove from page</button>
    </article>`;
  }).join("") : `<p class="note note--tight">Nothing placed yet. Use Place on drinks page or Place on desserts page below.</p>`;
  const bg = d.background || {};
  byId("hsBg").innerHTML = bg.upload && UPLOADS.has(bg.upload)
    ? `<label class="hs-row hs-row--range"><span>Strength</span><input type="range" min="0.05" max="1" step="0.05" value="${bg.opacity}" data-hbgop="1"></label><button type="button" class="btn hs-wide" data-hbg="">Remove background</button>`
    : `<p class="note note--tight">No background picture. Use Page background on any picture below.</p>`;
}

function metaLines() {
  const d = state.heritage;
  const set = (key, text) => { const el = document.querySelector(`[data-meta="${key}"]`); if (el) el.textContent = text; };
  const tOn = touch().on && !active();
  set("heritage", active() && d ? `In use: ${designLabel(d)}` : [d ? `Kept: ${designLabel(d)}` : "Optional illustrated designs", tOn ? "Touches on" : ""].filter(Boolean).join(" · "));
  set("heritage-look", active() && d ? `${PALETTES.find((p) => p.id === d.palette)?.name || ""} · ${FONTS_LATIN.find((f) => f.id === d.latin)?.name || ""}` : "For heritage designs");
  set("heritage-pictures", `${UPLOADS.size} picture${UPLOADS.size === 1 ? "" : "s"}${active() && d && d.stickers.length ? ` · ${d.stickers.length} placed` : ""}`);
}

let lastPanelKey = "";
function renderPanels(force = false) {
  if (!byId("hsConcepts")) return;
  const key = JSON.stringify([state.preset, state.heritage, state.heritageTouch, UPLOADS.size, [...UPLOADS.values()].map((u) => u.name), ui, PRESETS.filter((p) => /^h-/.test(p.id)).map((p) => p.id + p.name), picked, active() ? menu().desserts.items.map(({ key, en }) => [key, en]) : []]);
  metaLines();
  if (!force && key === lastPanelKey) return;
  lastPanelKey = key;
  const scrollBox = document.querySelector(".panel");
  const top = scrollBox ? scrollBox.scrollTop : 0;
  choosePanel();
  generatePanel();
  templatesPanel();
  touchPanel();
  lookPanels();
  picturesPanel();
  paintSwatches(byId("hsFolds") || document);
  $$(".hs-fold").forEach((f) => paintSwatches(f));
  if (scrollBox) scrollBox.scrollTop = top;
  thumbsDirty = true;
  if (byId("hsChooseFold")?.open) renderThumbs();
}

/* Concept thumbnails use the live menu, one per frame so the panel stays quick. */
let thumbsDirty = true;
let thumbToken = 0;
function renderThumbs() {
  if (!thumbsDirty) return;
  thumbsDirty = false;
  const token = ++thumbToken;
  const list = $$("[data-hthumb]");
  const base = state.heritage || freshDesign();
  const step = () => {
    if (token !== thumbToken || !list.length) return;
    const h = list.shift();
    mountPages(h, normal({ ...base, ...fromConcept(h.dataset.hthumb), seed: base.seed, pages: { drinks: true, desserts: false } }), 64);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------------- variations overlay (styled like Compare) ---------------- */

function buildOverlay() {
  const el = document.createElement("div");
  el.className = "compare hs-vars";
  el.id = "hsVars";
  el.hidden = true;
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-labelledby", "hsVarsTitle");
  el.innerHTML = `<div class="compare__inner">
      <div class="compare__head">
        <h2 id="hsVarsTitle">Heritage variations</h2>
        <p class="hs-vars__lede">Nothing changes until you choose. Use one on the canvas, keep it in My designs, or add it to Ready made designs.</p>
        <button type="button" class="btn" data-hact="generate">Generate again</button>
        <button type="button" class="btn" data-hact="closevars">Close</button>
      </div>
      <div class="hs-vars__grid" id="hsVarsGrid"></div>
    </div>`;
  document.body.append(el);
  el.addEventListener("click", onClick);
  el.addEventListener("keydown", (e) => { if (e.key === "Escape") closeVariations(); });
}

function openVariations() {
  const grid = byId("hsVarsGrid");
  grid.innerHTML = variations.map((v, i) => `<div class="compare__cell hs-var">
      <h3>${hesc(designLabel(v))}</h3>
      <div class="compare__frame hs-var__pages" data-hvar="${i}"></div>
      <div class="hs-var__acts">
        <button type="button" class="btn btn--solid" data-huse="${i}">Use this</button>
        <button type="button" class="btn" data-hkeep="${i}">Keep in My designs</button>
        <button type="button" class="btn" data-hvtpl="${i}">Add to Ready made</button>
      </div>
    </div>`).join("");
  byId("hsVars").hidden = false;
  const w = grid.clientWidth || 900;
  const cols = w > 1100 ? 3 : w > 640 ? 2 : 1;
  const each = (w - (cols - 1) * 18) / cols;
  variations.forEach((v, i) => mountPages(grid.querySelector(`[data-hvar="${i}"]`), v, Math.max(90, (each - 16) / 2)));
  const first = grid.querySelector("[data-huse]");
  if (first) first.focus();
}

function closeVariations() {
  byId("hsVars").hidden = true;
  const g = $("[data-hact=\"generate\"]", byId("hsGenerate"));
  if (g) g.focus();
}

/* ---------------- events ---------------- */

function coerce(v, type) {
  if (type === "num") return Number(v);
  if (type === "bool") return Boolean(v);
  return v;
}

function keepInMine(design, label) {
  const name = `${label}`.slice(0, 40);
  const look = { ...orig.currentLook(), preset: "heritage", heritage: clone(design) };
  const at = mine.findIndex((m) => m.name.toLowerCase() === name.toLowerCase());
  if (at >= 0) mine[at] = { name, look };
  else mine.push({ name, look });
  writeMine();
  renderMine();
  toast(`${name} saved in Saved templates.`);
}

function openSaveCopy() {
  window.goToFold?.("start", "savedTemplates");
  const name = byId("mineName");
  name.value = `${designLabel(state.heritage)} copy`.slice(0, 40);
  name.focus();
  name.select();
}

function onClick(e) {
  const b = e.target.closest("button");
  if (!b || b.disabled) return;
  const ds = b.dataset;
  if (ds.hjump) { window.goToFold?.(ds.hjump); return; }
  if (ds.hact === "save-copy") { openSaveCopy(); return; }
  if (ds.hact === "reset-colours") { commit((d) => (d.colours = {})); return; }
  if (ds.hset !== undefined && ds.hval !== undefined) {
    const v = coerce(ds.hval, ds.htype || (ds.hset === "rough" ? "num" : ""));
    commit((d) => setPath(d, ds.hset, v));
    return;
  }
  if (ds.hconcept) {
    const look = fromConcept(ds.hconcept, ds.hpalette);
    const reset = !ds.hpalette && state.preset === "heritage" && !state.templateName && state.heritage?.concept === ds.hconcept;
    useHeritage((d) => {
      const { orientation } = d.layout;
      const { logoSize } = d.header;
      const { qrPages } = d;
      applyLook(look, d);
      if (!reset) {
        d.layout.orientation = orientation;
        d.header.logoSize = logoSize;
        d.qrPages = qrPages;
      }
      d.seed = newSeed();
    });
    if (!window.matchMedia("(max-width: 980px)").matches) {
      $(`[data-hconcept="${CSS.escape(ds.hconcept)}"]:not([data-hpalette])`)?.focus({ preventScroll: true });
    }
    return;
  }
  if (ds.htplConcept) {
    const has = templateFor(ds.htplConcept);
    if (has) {
      removeTemplate(has.id);
      toast(`${has.name} removed from Ready made designs.`);
    } else {
      const d = normal({ ...(state.heritage ? clone(state.heritage) : freshDesign()), ...fromConcept(ds.htplConcept) });
      addTemplate(conceptName(ds.htplConcept), d, ds.htplConcept);
      toast(`${conceptName(ds.htplConcept)} added to Ready made designs, in Start here.`);
    }
    renderPresets();
    renderPanels(true);
    return;
  }
  if (ds.htplUse) {
    saveEdits(true);
    applyPreset(ds.htplUse);
    showTemplatePreview(PRESETS.find((p) => p.id === ds.htplUse).name);
    return;
  }
  if (ds.htplDel) {
    const gone = removeTemplate(ds.htplDel);
    if (gone) toast(`${gone.name} removed from Ready made designs. Your heritage design is unchanged.`);
    syncUI();
    return;
  }
  if (ds.htouch && ds.hval !== undefined) { setTouch({ [ds.htouch]: ds.hval }); return; }
  if (ds.htouchSet) {
    const set = TOUCH_SETS.find((x) => x.id === ds.htouchSet);
    if (set) setTouch({ strength: 0.1, from: null, colours: "template", head: "orn", ...set.t, on: true }, `${set.name} touches on every sheet template. Undo goes back.`);
    return;
  }
  if (ds.htouchFrom) {
    const src = touchSources().find((x) => x.id === ds.htouchFrom);
    if (src) setTouch(touchFromDesign(normal(clone(src.design)), src.name), `${src.name} now dresses the sheet templates, placed to fit each one.`);
    return;
  }
  if (ds.htouchSkip) {
    const skip = new Set(String(touch().skip || "").split(",").filter(Boolean));
    if (skip.has(ds.htouchSkip)) skip.delete(ds.htouchSkip); else skip.add(ds.htouchSkip);
    setTouch({ skip: [...skip].join(",") });
    return;
  }
  if (ds.htouchRedraw) { setTouch({ seed: newSeed() }); return; }
  if (ds.hscope) { ui.scope = ds.hscope; saveUi(); renderPanels(true); return; }
  if (ds.huse !== undefined) {
    const v = variations[+ds.huse];
    if (!v) return;
    useHeritage((d) => applyLook(v, d), "Variation is on the canvas. Undo goes back.");
    closeVariations();
    return;
  }
  if (ds.hkeep !== undefined) {
    const v = variations[+ds.hkeep];
    if (v) keepInMine(v, `Heritage ${mine.length + 1}: ${conceptName(v.concept)}`);
    return;
  }
  if (ds.hvtpl !== undefined) {
    const v = variations[+ds.hvtpl];
    if (!v) return;
    addTemplate(`Heritage ${PRESETS.filter((p) => /^h-/.test(p.id)).length + 1}: ${conceptName(v.concept)}`, v);
    renderPresets();
    renderPanels(true);
    toast("Added to Ready made designs, in Start here.");
    return;
  }
  if (ds.hplace) {
    commit((d) => {
      d.stickers.push({ id: uid(), upload: ds.hplace, page: ds.hpage, x: 50, y: 50, w: 30, rot: 0, opacity: 0.22, layer: "below" });
      d.pages[ds.hpage] = true;
    });
    toast("Placed. Drag it on the page or use the sliders under Placed on the pages.");
    return;
  }
  if (ds.hheader) { commit((d) => (d.header[ds.hpage] = `up:${ds.hheader}`)); return; }
  if (ds.hbg !== undefined) { commit((d) => (d.background = { upload: ds.hbg || null, opacity: d.background ? d.background.opacity : 0.18 })); return; }
  if (ds.hunstk) { commit((d) => (d.stickers = d.stickers.filter((s) => s.id !== ds.hunstk))); return; }
  if (ds.hdel) { removeUpload(ds.hdel); return; }
  switch (ds.hact) {
    case "generate": generate(); break;
    case "closevars": closeVariations(); break;
    case "reseed": commit((d) => (d.seed = newSeed())); break;
    case "back": backToSheet(); break;
    case "resume": useHeritage(() => {}, "Your heritage design is back on the canvas."); break;
    case "addtpl": {
      if (!state.heritage) return;
      const input = byId("hsTplName");
      const name = (input && input.value.trim()) || `Heritage ${PRESETS.filter((p) => /^h-/.test(p.id)).length + 1}: ${conceptName(state.heritage.concept)}`;
      const id = addTemplate(name, state.heritage);
      if (active()) {
        state.preset = id;
        state.templateName = null;
      }
      syncUI();
      saveEdits(true);
      toast(`${name} added to Ready made designs, in Start here.`);
      break;
    }
  }
}

function onChange(e) {
  const el = e.target;
  const ds = el.dataset;
  if (ds.hcolour) {
    commit((d) => { if (/^#[0-9a-f]{6}$/i.test(el.value)) d.colours[ds.hcolour] = el.value; });
    return;
  }
  if (Object.hasOwn(ds, "hpaletteSelect")) {
    commit((d) => { d.palette = el.value; d.colours = {}; });
    return;
  }
  if (ds.hset) {
    const v = ds.htype === "bool" ? el.checked : coerce(el.value, ds.htype);
    if (window.setHeritageFormat(ds.hset, v)) return;
    if (!v && ds.hset.startsWith("pages.") && state.heritage &&
        !state.heritage.pages[ds.hset === "pages.drinks" ? "desserts" : "drinks"]) {
      el.checked = true;
      toast("Keep at least one page on.");
      return;
    }
    commit((d) => setPath(d, ds.hset, v));
    return;
  }
  if (ds.htouchOn) { setTouch({ on: el.checked }, el.checked ? "Heritage touches on. They sit in the margins and behind the menu, in each template's own colours." : "Heritage touches off."); return; }
  if (ds.htouchFlag) { setTouch({ [ds.htouchFlag]: el.checked }); return; }
  if (ds.htouchFrame) { setTouch({ frame: el.checked ? "hand" : "none" }); return; }
  if (ds.htouchStrength) { setTouch({ strength: Number(el.value) }); return; }
  if (ds.hlock) { ui.locks[ds.hlock] = el.checked; saveUi(); return; }
  if (ds.htake) {
    const c = CONCEPTS.find((x) => x.id === el.value);
    if (!c) return;
    commit((d) => {
      GROUP_KEYS[ds.htake].forEach((k) => (d[k] = clone(c.look[k])));
      if (c.id !== d.concept) d.mix = [...(d.mix || []), c.id];
    });
    return;
  }
  if (ds.hphoto) { commit((d) => { if (el.value) d.photos[ds.hphoto] = el.value; else delete d.photos[ds.hphoto]; }); return; }
  if (ds.hslotUp && el.value) { commit((d) => (d.spots[el.value] = `up:${ds.hslotUp}`)); return; }
  if (ds.hdessertUp && el.value) { commit((d) => (d.photos[el.value] = ds.hdessertUp)); return; }
  if (ds.hrename) {
    const u = UPLOADS.get(ds.hrename);
    if (u) { u.name = el.value.trim().slice(0, 60) || u.name; uploadPut(u).catch(() => {}); renderPanels(true); }
    return;
  }
  if (ds.hstk) { commit((d) => { const s = d.stickers.find((x) => x.id === ds.hstk); if (s) s[ds.hk] = Number(el.value); }); return; }
  if (ds.hbgop) { commit((d) => (d.background.opacity = Number(el.value))); return; }
  if (el.id === "hsFile") { addFiles(el.files); el.value = ""; }
}

/* Slider feedback without rebuilding the pages on every step. */
function onInput(e) {
  const el = e.target;
  if (el.type !== "range") return;
  const map = { x: ["--x", "%"], y: ["--y", "%"], w: ["--w", "%"], rot: ["--r", "deg"], opacity: ["--o", ""] };
  if (el.dataset.hstk) {
    const img = document.querySelector(`#canvas [data-stk="${el.dataset.hstk}"]`);
    const m = map[el.dataset.hk];
    if (img && m) img.style.setProperty(m[0], el.value + m[1]);
  }
  if (el.dataset.htouchStrength) $$("#canvas .hx-scene").forEach((x) => x.style.setProperty("opacity", el.value));
  if (el.dataset.hbgop) $$("#canvas .bg-up").forEach((img) => img.style.setProperty("--o", el.value));
}

/* Drag a placed picture on the canvas. */
function onPointerDown(e) {
  if (!active()) return;
  const img = e.target.closest("#canvas .stk");
  if (!img) return;
  e.preventDefault();
  const id = img.dataset.stk;
  const rect = img.closest(".hp").getBoundingClientRect();
  picked = id;
  img.classList.add("hs-picked");
  img.setPointerCapture(e.pointerId);
  let x = null;
  let y = null;
  const move = (ev) => {
    x = Math.max(0, Math.min(100, ((ev.clientX - rect.left) / rect.width) * 100));
    y = Math.max(0, Math.min(100, ((ev.clientY - rect.top) / rect.height) * 100));
    img.style.setProperty("--x", `${x}%`);
    img.style.setProperty("--y", `${y}%`);
  };
  const up = () => {
    img.removeEventListener("pointermove", move);
    img.removeEventListener("pointerup", up);
    img.removeEventListener("pointercancel", up);
    if (x !== null) commit((d) => { const s = d.stickers.find((q) => q.id === id); if (s) { s.x = Math.round(x * 10) / 10; s.y = Math.round(y * 10) / 10; } });
    else renderPanels(true);
  };
  img.addEventListener("pointermove", move);
  img.addEventListener("pointerup", up);
  img.addEventListener("pointercancel", up);
}

/* ---------------- uploads ---------------- */

function usedUploads(designs) {
  const ids = new Set();
  designs.filter(Boolean).forEach((d) => JSON.stringify(d).replace(/"(?:up:)?([a-z0-9]{8})"/g, (_, id) => { if (UPLOADS.has(id)) ids.add(id); return ""; }));
  return [...ids].map((id) => UPLOADS.get(id));
}

function importUploads(list) {
  const good = list.filter((u) => u && /^[a-z0-9]{8}$/.test(String(u.id)) && /^data:image\//.test(String(u.src)));
  good.forEach((u) => UPLOADS.set(u.id, u));
  Promise.all(good.map((u) => uploadPut(u))).catch(() => toast("Pictures cannot be stored in this browser, so they last for this visit."));
  if (good.length) setTimeout(() => renderCanvas(), 0);
}

async function addFiles(files) {
  const list = [...(files || [])];
  let added = 0;
  for (const f of list) {
    try {
      const img = await readImage(f);
      const u = { id: uid(), name: f.name.replace(/\.[a-z0-9]+$/i, "").slice(0, 60) || "Picture", ...img, at: Date.now() };
      UPLOADS.set(u.id, u);
      added++;
      await uploadPut(u).catch(() => toast("Pictures cannot be stored in this browser, so they last for this visit."));
    } catch (err) {
      toast(`${f.name} could not be read as a picture.`);
    }
  }
  if (added) toast(`${added} picture${added > 1 ? "s" : ""} added. Choose where to use ${added > 1 ? "them" : "it"}.`);
  renderPanels(true);
}

/* Own photos for menu items on the sheet's photo pages. The item keeps only
   the picture id; the picture itself stays in this browser with the other
   uploads, and Export carries it along. */
window.sheetUploadSrc = (id) => UPLOADS.get(id)?.src || "";
window.heritagePhotoInfo = (it, ii) => photoInfo(it, ii, state.heritage);
window.setHeritagePhotoFrame = (it, ii, frame) => {
  const edits = ensureDesign().photoEdits;
  const key = itemKey(it, ii);
  if (frame) edits[key] = frame;
  else delete edits[key];
};
window.setHeritagePhotoVisible = (it, ii, visible) => {
  const d = ensureDesign();
  d.photoVisibility[itemKey(it, ii)] = !visible;
};
window.clearHeritagePhoto = (it, ii) => { delete ensureDesign().photos[itemKey(it, ii)]; };
window.pickItemPhoto = (it, done, ii = null) => {
  const design = ii == null ? null : state.heritage;
  const preset = state.preset;
  const key = design ? itemKey(it, ii) : "";
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.addEventListener("change", async () => {
    const f = input.files && input.files[0];
    if (!f) return;
    try {
      const img = await readImage(f);
      const u = { id: uid(), name: (it.en || f.name.replace(/\.[a-z0-9]+$/i, "")).slice(0, 60) || "Picture", ...img, at: Date.now() };
      UPLOADS.set(u.id, u);
      await uploadPut(u).catch(() => toast("Pictures cannot be stored in this browser, so this one lasts for this visit."));
      if (design) {
        if (!active() || state.preset !== preset || state.heritage?.seed !== design.seed) return;
        const current = ensureDesign();
        current.photos[key] = u.id;
        current.photoVisibility[key] = false;
      } else {
        it.sheetUpload = u.id;
        it.sheetPhotoHidden = false;
      }
      done();
      renderPanels(true);
      toast(`New photo for ${it.en || it.ar}. Original photo puts the menu photo back.`);
    } catch {
      toast(`${f.name} could not be read as a picture.`);
    }
  });
  input.click();
};

async function removeUpload(id) {
  if (!confirm("Delete this picture? Designs that use it will show nothing in its place.")) return;
  await uploadDelete(id).catch(() => {});
  UPLOADS.delete(id);
  renderCanvas();
}

/* ---------------- sheet folds while a heritage design is in use ---------------- */

function markSheetFolds() {
  $$("#panelDesign > .fold").forEach((f) => {
    if (f.classList.contains("hs-fold")) return;
    if (f.dataset.fold === "start") {
      $$(":scope > .group", f).forEach((g) => {
        if (!g.querySelector("#presets, #mineList")) g.classList.add("hs-sheet-only");
      });
      return;
    }
    f.classList.add("hs-dim");
    const note = document.createElement("div");
    note.className = "hs-dim-note";
    note.innerHTML = `<p>These settings shape the sheet designs. The heritage design on the canvas is styled in Heritage look and Heritage pictures.</p><button type="button" class="btn" data-hact="back">Back to sheet designs</button>`;
    f.querySelector("summary").after(note);
    note.addEventListener("click", onClick);
  });
}

/* ---------------- start ---------------- */

function adoptSaved() {
  if (state.heritage !== undefined) return;
  state.heritage = null;
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
    if (saved && Object.hasOwn(saved, "heritage")) {
      state.heritage = saved.heritage ? normal(saved.heritage) : null;
      state.heritageReturn = saved.heritageReturn || null;
      state.heritageTouch = saved.heritageTouch || null;
    }
  } catch (e) { /* nothing saved */ }
  /* The earlier standalone studio kept its work under its own key. */
  try {
    const old = JSON.parse(localStorage.getItem(OLD_KEY) || "null");
    if (old && old.design && !state.heritage) state.heritage = normal(old.design);
    if (old && old.locks && !Object.keys(ui.locks).length) { ui.locks = old.locks; saveUi(); }
  } catch (e) { /* nothing to carry over */ }
}

function wireOnce() {
  byId("heritageSaveCopy").addEventListener("click", openSaveCopy);
  byId("heritageEditTools").addEventListener("change", onChange);
  $$(".hs-fold").forEach((f) => {
    f.addEventListener("click", onClick);
    f.addEventListener("change", onChange);
    f.addEventListener("input", onInput);
  });
  byId("canvas").addEventListener("pointerdown", onPointerDown);
  // The short editing debounce should not drop a just-entered value on reload.
  window.addEventListener("pagehide", () => { if (active() && history.last !== null) saveEdits(true); });
  const drop = byId("hsDrop");
  drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("is-over"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("is-over"));
  drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("is-over"); addFiles(e.dataTransfer.files); });
  byId("hsChooseFold").addEventListener("toggle", () => { if (byId("hsChooseFold").open) renderThumbs(); });

  /* Save file carries the pictures a heritage design uses. */
  byId("exportBtn").addEventListener("click", () => { exporting = true; setTimeout(() => (exporting = false), 0); }, true);

  /* Surprise me picks among the sheet designs only, as before. */
  document.querySelectorAll("[data-quick=\"surprise\"]").forEach((b) => b.addEventListener("click", () => {
    const held = PRESETS.filter((p) => isHeritage(p.id));
    held.forEach((p) => PRESETS.splice(PRESETS.indexOf(p), 1));
    setTimeout(() => held.forEach((p) => PRESETS.push(p)), 0);
  }, true));

  /* The sheet's Escape and print keep working; heritage pages print as A4. */
  window.addEventListener("resize", () => { if (!byId("hsVars").hidden && variations.length) openVariations(); });
}

function start() {
  if (!byId("hsConcepts")) return;
  adoptSaved();
  buildOverlay();
  markSheetFolds();
  watchCompare();
  wireOnce();
  const booted = history.last !== null;
  if (booted) {
    syncUI();
    history.last = snapshot();
  }
  uploadsAll()
    .then((all) => { all.forEach((u) => UPLOADS.set(u.id, u)); if (byId("canvas").children.length) renderCanvas(); else renderPanels(true); })
    .catch(() => renderPanels(true));
}

start();
