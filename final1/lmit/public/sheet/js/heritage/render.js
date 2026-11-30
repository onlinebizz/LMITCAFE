/* Builds printable A4 pages from a design and the live menu. All text comes
   from the catalog and the existing brand data. Inline style attributes are
   not allowed by the site's security policy, so per page values travel as
   data-css and are applied with the CSSOM by hydrate(). */

import { draw, frameSvg, qattStrip } from "./art.js";
import { PALETTES, FONTS_LATIN, FONTS_ARABIC } from "./concepts.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[c]);
const pad = (n) => String(n).padStart(2, "0");

function money(n, style) {
  if (n === "" || n == null || !Number.isFinite(Number(n))) return "";
  const v = Number(n);
  const num = Number.isInteger(v) ? String(v) : v.toFixed(2);
  if (style === "bare") return `<b>${num}</b>`;
  if (style === "ar") return `<b>${num}</b> <i lang="ar">ر.س</i>`;
  if (style === "symbol") return `<b>${num}</b> <i class="riyal" role="img" aria-label="SAR"></i>`;
  return `<b>${num}</b> <i>SR</i>`;
}

export function heritagePalette(d) {
  const p = PALETTES.find((x) => x.id === d.palette) || PALETTES[0];
  const custom = (key, fallback) => /^#[0-9a-f]{6}$/i.test(d.colours?.[key] || "") ? d.colours[key] : fallback;
  return { ...p, paper: custom("paper", p.paper), panel: custom("panel", p.panel),
    ink: custom("ink", p.ink), accent: custom("accent", p.accent),
    q: p.q.map((color, i) => i === 0 ? custom("accent", color) : color) };
}

function vars(d) {
  const p = heritagePalette(d);
  const lf = (FONTS_LATIN.find((x) => x.id === d.latin) || FONTS_LATIN[0]).family;
  const af = (FONTS_ARABIC.find((x) => x.id === d.arabic) || FONTS_ARABIC[0]).family;
  const v = {
    "--paper": p.paper, "--panel": p.panel, "--ink": p.ink, "--accent": p.accent, "--band": p.band, "--band-ink": p.bandInk,
    "--q1": p.q[0], "--q2": p.q[1], "--q3": p.q[2], "--q4": p.q[3], "--latin": lf, "--arabic": af
  };
  return Object.entries(v).map(([k, val]) => `${k}:${val}`).join(";");
}

function art(kind, value, d, uploads, cls, edit = "") {
  if (!value || value === "none") return "";
  if (String(value).startsWith("up:")) {
    const u = uploads.get(value.slice(3));
    return u ? `<img class="${cls} up-art" src="${u.src}" alt=""${edit}>` : "";
  }
  return `<div class="${cls}"${edit}>${draw(kind, value, d.seed, d.rough)}</div>`;
}

const spotEdit = (slot) => ` data-h-art="spots.${slot}" tabindex="0" role="button" aria-label="Edit section illustration"`;

function orn(d, flip = false) {
  if (!d.divider || d.divider === "none") return "";
  return `<span class="orn${flip ? " orn--flip" : ""}">${draw("orn", d.divider, d.seed, d.rough)}</span>`;
}

function title(d, sec, index) {
  const ar = `<span class="st-ar" lang="ar" dir="rtl">${esc(sec.ar)}</span>`;
  const en = `<span class="st-en">${esc(sec.en)}</span>`;
  const names = `<span class="st-names">${ar}${en}</span>`;
  const n = `<b class="st-num">${pad(index)}</b>`;
  const content = {
    laurel: () => `${orn({ ...d, divider: "laurel" })}${names}${orn({ ...d, divider: "laurel" }, true)}`,
    numeral: () => `${n}${names}`, stamp: () => `<span class="st-seal">${n}</span>${names}`,
    qattchip: () => `<span class="st-tri"></span>${names}<span class="st-tri"></span>`
  };
  const edit = Number.isInteger(sec.ci) ? ` data-h-cat="${sec.ci}" tabindex="0" role="button" aria-label="Edit ${esc(sec.en || sec.ar)}"` : "";
  return `<header class="st st--${esc(d.title)}"${edit}>${Object.hasOwn(content, d.title) ? content[d.title]() : names}</header>`;
}

function editItem(it) {
  return `data-key="${esc(it.key)}" data-h-item data-ci="${it.ci}" data-ii="${it.ii}" tabindex="0" role="button" aria-label="Edit ${esc(it.en || it.ar)}"`;
}

function itemRow(d, it) {
  const ar = `<span class="it-ar" lang="ar" dir="rtl">${esc(it.ar)}${it.tagAr ? `<small class="hp-badge">${esc(it.tagAr)}</small>` : ""}</span>`;
  const en = `<span class="it-en">${esc(it.en)}${it.tagEn ? `<small class="hp-badge">${esc(it.tagEn)}</small>` : ""}</span>`;
  const pr = `<span class="it-pr">${money(it.price, d.layout.price)}</span>`;
  const lead = `<span class="it-lead" aria-hidden="true"></span>`;
  const cls = it.variant ? " it--variant" : "";
  if (d.layout.lang === "split" && !it.description) return `<li class="it it--split${cls}" ${editItem(it)}>${ar}${lead}${en}${pr}</li>`;
  const names = `<span class="it-names">${d.layout.lang === "arstack" ? ar + en : en + ar}${it.description}</span>`;
  return `<li class="it it--stack${cls}" ${editItem(it)}>${names}${lead}${pr}</li>`;
}

function section(d, sec, slot, index, uploads, extra = "") {
  const items = (sec.items || []).filter((it) => !d.hidden.includes(it.key));
  const frame = d.frame === "ink" ? `<span class="frs-ink">${frameSvg(d.seed + index, d.rough)}</span>` : "";
  const edges = d.frame === "qatt" ? `<span class="frs-qatt frs-qatt--top">${qattStrip(d.seed, 40)}</span><span class="frs-qatt frs-qatt--bottom">${qattStrip(d.seed + 1, 40)}</span>` : "";
  const spot = d.layout.spotsOn ? art("spot", d.spots[slot], d, uploads, "spot", spotEdit(slot)) : "";
  const body = sec.note !== undefined
    ? `<div class="hnote"><p lang="ar" dir="rtl">${esc(sec.noteAr)}</p><p>${esc(sec.note)}</p></div>`
    : `<ul class="items lines--${esc(d.layout.lines)}">${items.map((it) => itemRow(d, it)).join("")}</ul>`;
  return `<section class="sec sec--${slot} fr fr--${esc(d.frame)} ${extra}" data-slot="${slot}">${frame}${edges}${title(d, sec, index)}${body}${spot}</section>`;
}

function corners(d) {
  if (!d.corners || d.corners === "none") return "";
  return ["tl", "tr", "bl", "br"].map((c) => `<span class="cn cn--${esc(d.corners)} cn--${c}"></span>`).join("");
}

function header(d, page, menu, uploads) {
  const scene = d.header[page];
  const lock = page === "drinks" ? "lockup" : "mark";
  const sceneHtml = art("scene", scene, d, uploads, "hd-scene", ` data-h-art="header.${page}" tabindex="0" role="button" aria-label="Edit ${page} illustration"`);
  const heading = page === "desserts" && (menu.desserts.ar || menu.desserts.en)
    ? `<div class="hd-title"${Number.isInteger(menu.desserts.ci) ? ` data-h-cat="${menu.desserts.ci}" tabindex="0" role="button" aria-label="Edit dessert category"` : ""}>${orn(d)}<span class="hd-names"><span lang="ar" dir="rtl">${esc(menu.desserts.ar)}</span><span>${esc(menu.desserts.en)}</span></span>${orn(d, true)}</div>`
    : "";
  const logo = ["small", "large"].includes(d.header.logoSize) ? d.header.logoSize : "original";
  return `<header class="hd hd--${esc(d.header.size)} hd--${page}" data-logo-size="${logo}">${sceneHtml}<div class="hd-brand" data-h-top tabindex="0" role="button" aria-label="Edit masthead"><span class="brand brand--${lock}" role="img" aria-label="LMIT, Light Moments Inspiration Taste"></span>${menu.tagline && (page === "desserts" || menu.customTagline) ? `<span class="hd-tag">${esc(menu.tagline)}</span>` : ""}</div>${heading}</header>`;
}

function background(d, uploads) {
  const bg = d.background && d.background.upload && uploads.get(d.background.upload);
  const tex = `<span class="tex tex--${esc(d.texture)}"></span>`;
  if (!bg) return tex;
  return `${tex}<img class="bg-up" src="${bg.src}" alt="" data-css="--o:${Number(d.background.opacity) || 0.2}">`;
}

function stickers(d, page, uploads) {
  return (d.stickers || []).filter((s) => s.page === page).map((s) => {
    const u = uploads.get(s.upload);
    if (!u) return "";
    return `<img class="stk stk--below" data-stk="${esc(s.id)}" src="${u.src}" alt="" data-css="--x:${s.x}%;--y:${s.y}%;--w:${s.w}%;--r:${s.rot}deg;--o:${Math.min(.4, Number(s.opacity) || 0)}">`;
  }).join("");
}

function pageWrap(d, page, inner, uploads, menu) {
  const cls = [
    "hp", `hp--${page}`, `c-${d.concept}`, `pal-${d.palette}`, `fr-${d.frame}`, `ti-${d.title}`, `ph-${d.photo}`,
    `lay-${d.layout.drinks}`, `lang-${d.layout.lang}`, `rough-${d.rough}`,
    d.corners && d.corners !== "none" ? "has-cn" : ""
  ].filter(Boolean).join(" ");
  const footer = menu.footer(page);
  const orientation = d.layout.orientation === "landscape" ? "landscape" : "portrait";
  return `<article class="${cls}" data-page="${page}" data-paper="a4" data-orientation="${orientation}" data-css="${vars(d)};--k:1">${background(d, uploads)}${stickers(d, page, uploads)}${corners(d)}<div class="hp-in">${header(d, page, menu, uploads)}${page === "drinks" ? menu.feature : ""}${inner}${footer ? `<div class="hp-footer">${footer}</div>` : ""}</div></article>`;
}

function drinksPage(d, menu, uploads) {
  const order = d.layout.first === "hot" ? ["hot", "cold"] : ["cold", "hot"];
  const secs = order.map((slot, i) => section(d, menu[slot], slot, i + 1, uploads));
  let body;
  if (d.layout.drinks === "scroll") {
    const col = d.layout.spotsOn ? ["hot", "cold"].map((s) => art("spot", d.spots[s], d, uploads, "col-art", spotEdit(s))).join("") + orn(d) : "";
    body = `<div class="body body--scroll">${secs[0]}<div class="col">${col}</div>${secs[1]}</div>`;
  } else {
    body = `<div class="body body--${esc(d.layout.drinks)}">${secs.join("")}</div>`;
  }
  let brew = "";
  if (d.layout.brew) {
    const b = menu.brand;
    const v = section(d, { en: b.v60TitleEn, ar: b.v60TitleAr, note: b.v60NoteEn, noteAr: b.v60NoteAr }, "v60", 3, uploads, "sec--brew");
    const e = section(d, { en: b.espressoTitleEn, ar: b.espressoTitleAr, note: b.espressoNoteEn, noteAr: b.espressoNoteAr }, "espresso", 4, uploads, "sec--brew");
    brew = `<div class="brew">${v}${e}</div>`;
  }
  return pageWrap(d, "drinks", `${body}${brew}`, uploads, menu);
}

/* Desserts that share one photo share one card, as on the previous menu. */
function dessertGroups(d, menu) {
  const out = [];
  menu.desserts.items.filter((it) => !d.hidden.includes(it.key)).forEach((it) => {
    const photo = it.img || "";
    const last = out[out.length - 1];
    if (last && photo && last.photo === photo && !d.photos[it.key]) last.items.push(it);
    else out.push({ photo, photoHidden: it.photoHidden, items: [it] });
  });
  return out;
}

function photoTag(photo, uploads) {
  if (!photo) return `<span class="ph-empty">${draw("spot", "cake", 1, 1)}</span>`;
  if (photo.startsWith("up:")) {
    const u = uploads.get(photo.slice(3));
    return u ? `<img src="${u.src}" alt="">` : "";
  }
  return `<img src="${esc(photo)}" alt="" loading="eager" decoding="async">`;
}

function dessertsPage(d, menu, uploads) {
  const groups = dessertGroups(d, menu);
  const cards = groups.map((g, i) => {
    const names = g.items.map((it) => `<div class="dc-row" ${editItem(it)}><span class="dc-names"><span class="dc-ar" lang="ar" dir="rtl">${esc(it.ar)}${it.tagAr ? `<small class="hp-badge">${esc(it.tagAr)}</small>` : ""}</span><span class="dc-en">${esc(it.en)}${it.tagEn ? `<small class="hp-badge">${esc(it.tagEn)}</small>` : ""}</span>${it.description}</span><span class="dc-pr">${money(it.price, d.layout.price)}</span></div>`).join("");
    const num = d.layout.numbers ? `<b class="dc-num">${pad(i + 1)}</b>` : "";
    const first = g.items[0];
    const photo = photoTag(g.photo, uploads);
    const edit = g.photo && photo ? `data-photo-item="${Number(first.ci)}:${Number(first.ii)}"${photoFrameAttrs(first.photoFrame)}` :
      `tabindex="0" role="button" aria-label="Add photo for ${esc(first.en || first.ar)}"`;
    return `<figure class="dc ph ph--${esc(d.photo)}" data-key="${esc(first.key)}">${g.photoHidden ? "" : `<div class="dc-photo" ${edit}>${photo}${g.photo && photo ? photoFrameEditButton : ""}</div>`}<figcaption class="dc-cap${num ? " dc-cap--numbered" : ""}">${num}${names}</figcaption></figure>`;
  }).join("");
  const spot = d.layout.spotsOn ? art("spot", d.spots.desserts, d, uploads, "spot spot--desserts", spotEdit("desserts")) : "";
  const wide = d.layout.orientation === "landscape";
  const photoHeight = [30, 34, 40].includes(d.layout.photoHeight) ? d.layout.photoHeight : wide ? 30 : 34;
  const columns = wide ? d.layout.dessertColsWide : d.layout.dessertCols;
  const cols = [2, 3, 4, 5, 6].includes(columns) ? columns : wide ? 5 : 3;
  const body = `<div class="body body--desserts" data-css="--cols:${cols};--photo-h:${photoHeight}mm"><div class="grid">${cards}</div>${spot}</div>`;
  return pageWrap(d, "desserts", body, uploads, menu);
}

export function renderPages(d, menu, uploads) {
  const out = [];
  if (d.pages.drinks) out.push(drinksPage(d, menu, uploads));
  if (d.pages.desserts) out.push(dessertsPage(d, menu, uploads));
  return out.join("");
}

/* Apply data-css with the CSSOM. Safe under a strict style-src policy. */
export function hydrate(root) {
  root.querySelectorAll("[data-css]").forEach((el) => {
    el.dataset.css.split(";").forEach((pair) => {
      const i = pair.indexOf(":");
      if (i > 0) el.style.setProperty(pair.slice(0, i).trim(), pair.slice(i + 1).trim());
    });
  });
}

const rowsOn = (pg) => Array.from(pg.querySelectorAll(".body .items > .it, .body .grid > .dc"));

function hideEmptySections(pg) {
  pg.querySelectorAll(".body > .sec").forEach((s) => (s.hidden = !s.querySelector(".it")));
  pg.querySelector(".body").hidden = !rowsOn(pg).length;
}

function nextPage(pg) {
  const next = pg.cloneNode(true);
  next.dataset.continuation = "true";
  // Placed pictures belong to the original page, not all continuations.
  next.querySelectorAll(".stk, .brew, .it, .dc, .s-feature").forEach((el) => el.remove());
  const wrap = pg.parentElement.cloneNode(false);
  wrap.append(next);
  pg.parentElement.after(wrap);
  return next;
}

/* Keep a readable minimum, and move whole rows/cards rather than hiding the
   bottom of a full fixed-size page. Thumbnails use the same fit calculation
   but don't grow new pages inside the concept picker. */
export function fit(root, paginate = false) {
  const tight = [];
  const fitOne = (pg) => {
    const inner = pg.querySelector(".hp-in");
    const overflows = () => inner.scrollHeight > inner.clientHeight + 1 || inner.scrollWidth > inner.clientWidth + 1;
    for (const k of [1, .96, .92, .88, .84, .80]) {
      pg.style.setProperty("--k", k);
      pg.dataset.k = k;
      if (!overflows()) return true;
    }
    return false;
  };
  root.querySelectorAll(".hp").forEach((first) => {
    let pg = first;
    while (pg) {
      hideEmptySections(pg);
      delete pg.dataset.tight;
      let next = null;
      let moved = false;
      if (paginate) {
        while (!fitOne(pg)) {
          const rows = rowsOn(pg);
          const brew = pg.querySelector(".brew");
          if (!rows.length || (!brew && rows.length === 1)) break;
          next ||= nextPage(pg);
          if (brew) next.querySelector(".body").after(brew);
          else {
            const row = rows.at(-1);
            const slot = row.closest("[data-slot]")?.dataset.slot;
            const target = slot ? next.querySelector(`[data-slot="${slot}"] .items`) : next.querySelector(".grid");
            target.prepend(row);
          }
          moved = true;
          hideEmptySections(pg);
        }
      }
      if (!fitOne(pg)) { pg.dataset.tight = "true"; tight.push(pg.dataset.page); }
      pg = moved ? next : null;
    }
  });
  return tight;
}
