/* Builds printable A4 pages from a design and the live menu. All text comes
   from the catalog and the existing brand data. Inline style attributes are
   not allowed by the site's security policy, so per page values travel as
   data-css and are applied with the CSSOM by hydrate(). */

import { draw, frameSvg, qattStrip } from "./art.js";
import { PALETTES, FONTS_LATIN, FONTS_ARABIC } from "./concepts.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[c]);
const pad = (n) => String(n).padStart(2, "0");

function money(n, style) {
  const v = Number(n);
  const num = Number.isInteger(v) ? String(v) : v.toFixed(2);
  if (style === "bare") return `<b>${num}</b>`;
  if (style === "ar") return `<b>${num}</b> <i lang="ar">ر.س</i>`;
  if (style === "symbol") return `<b>${num}</b> <i class="riyal" role="img" aria-label="SAR"></i>`;
  return `<b>${num}</b> <i>SR</i>`;
}

function vars(d) {
  const p = PALETTES.find((x) => x.id === d.palette) || PALETTES[0];
  const lf = (FONTS_LATIN.find((x) => x.id === d.latin) || FONTS_LATIN[0]).family;
  const af = (FONTS_ARABIC.find((x) => x.id === d.arabic) || FONTS_ARABIC[0]).family;
  const v = {
    "--paper": p.paper, "--panel": p.panel, "--ink": p.ink, "--accent": p.accent, "--band": p.band, "--band-ink": p.bandInk,
    "--q1": p.q[0], "--q2": p.q[1], "--q3": p.q[2], "--q4": p.q[3], "--latin": lf, "--arabic": af
  };
  return Object.entries(v).map(([k, val]) => `${k}:${val}`).join(";");
}

function art(kind, value, d, uploads, cls) {
  if (!value || value === "none") return "";
  if (String(value).startsWith("up:")) {
    const u = uploads.get(value.slice(3));
    return u ? `<img class="${cls} up-art" src="${u.src}" alt="">` : "";
  }
  return `<div class="${cls}">${draw(kind, value, d.seed, d.rough)}</div>`;
}

function orn(d, flip = false) {
  if (!d.divider || d.divider === "none") return "";
  return `<span class="orn${flip ? " orn--flip" : ""}">${draw("orn", d.divider, d.seed, d.rough)}</span>`;
}

function title(d, sec, index) {
  const ar = `<span class="st-ar" lang="ar" dir="rtl">${esc(sec.ar)}</span>`;
  const en = `<span class="st-en">${esc(sec.en)}</span>`;
  const names = `<span class="st-names">${ar}${en}</span>`;
  const n = `<b class="st-num">${pad(index)}</b>`;
  switch (d.title) {
    case "laurel": return `<header class="st st--laurel">${orn({ ...d, divider: "laurel" })}${names}${orn({ ...d, divider: "laurel" }, true)}</header>`;
    case "numeral": return `<header class="st st--numeral">${n}${names}</header>`;
    case "stamp": return `<header class="st st--stamp"><span class="st-seal">${n}</span>${names}</header>`;
    case "qattchip": return `<header class="st st--qattchip"><span class="st-tri"></span>${names}<span class="st-tri"></span></header>`;
    default: return `<header class="st st--${esc(d.title)}">${names}</header>`;
  }
}

function itemRow(d, it, i) {
  const ar = `<span class="it-ar" lang="ar" dir="rtl">${esc(it.ar)}</span>`;
  const en = `<span class="it-en">${esc(it.en)}</span>`;
  const pr = `<span class="it-pr">${money(it.price, d.layout.price)}</span>`;
  const lead = `<span class="it-lead" aria-hidden="true"></span>`;
  if (d.layout.lang === "split") return `<li class="it it--split" data-key="${esc(it.key)}">${ar}${lead}${en}${pr}</li>`;
  const names = d.layout.lang === "arstack" ? `<span class="it-names">${ar}${en}</span>` : `<span class="it-names">${en}${ar}</span>`;
  return `<li class="it it--stack" data-key="${esc(it.key)}">${names}${lead}${pr}</li>`;
}

function section(d, sec, slot, index, uploads, extra = "") {
  const items = (sec.items || []).filter((it) => !d.hidden.includes(it.key));
  const frame = d.frame === "ink" ? `<span class="frs-ink">${frameSvg(d.seed + index, d.rough)}</span>` : "";
  const edges = d.frame === "qatt" ? `<span class="frs-qatt frs-qatt--top">${qattStrip(d.seed, 40)}</span><span class="frs-qatt frs-qatt--bottom">${qattStrip(d.seed + 1, 40)}</span>` : "";
  const spot = d.layout.spotsOn ? art("spot", d.spots[slot], d, uploads, "spot") : "";
  const body = sec.note !== undefined
    ? `<div class="hnote"><p lang="ar" dir="rtl">${esc(sec.noteAr)}</p><p>${esc(sec.note)}</p></div>`
    : `<ul class="items lines--${esc(d.layout.lines)}">${items.map((it, i) => itemRow(d, it, i)).join("")}</ul>`;
  return `<section class="sec sec--${slot} fr fr--${esc(d.frame)} ${extra}" data-slot="${slot}">${frame}${edges}${title(d, sec, index)}${body}${spot}</section>`;
}

function corners(d) {
  if (!d.corners || d.corners === "none") return "";
  return ["tl", "tr", "bl", "br"].map((c) => `<span class="cn cn--${esc(d.corners)} cn--${c}"></span>`).join("");
}

function header(d, page, menu, uploads) {
  const scene = d.header[page];
  const lock = page === "drinks" ? "lockup" : "mark";
  const sceneHtml = art("scene", scene, d, uploads, "hd-scene");
  const heading = page === "desserts"
    ? `<div class="hd-title">${orn(d)}<span class="hd-names"><span lang="ar" dir="rtl">${esc(menu.desserts.ar)}</span><span>${esc(menu.desserts.en)}</span></span>${orn(d, true)}</div>`
    : "";
  return `<header class="hd hd--${esc(d.header.size)} hd--${page}">${sceneHtml}<div class="hd-brand"><span class="brand brand--${lock}" role="img" aria-label="LMIT, Light Moments Inspiration Taste"></span>${page === "desserts" ? `<span class="hd-tag">${esc(menu.tagline)}</span>` : ""}</div>${heading}</header>`;
}

function footer(d, menu) {
  if (!d.layout.footer) return "";
  const handles = [...new Set([menu.social.instagram, menu.social.tiktok].filter(Boolean))];
  return `<footer class="ft">${orn(d)}<span class="ft-social">${handles.map((h) => `<span>@${esc(h)}</span>`).join("")}</span><span class="ft-place"><span lang="ar" dir="rtl">${esc(menu.brand.placeAr)}</span> <span>${esc(menu.brand.place)}</span></span></footer>`;
}

function background(d, uploads) {
  const bg = d.background && d.background.upload && uploads.get(d.background.upload);
  const tex = `<span class="tex tex--${esc(d.texture)}"></span>`;
  if (!bg) return tex;
  return `${tex}<img class="bg-up" src="${bg.src}" alt="" data-css="--o:${Number(d.background.opacity) || 0.2}">`;
}

function stickers(d, page, uploads, layer) {
  return (d.stickers || []).filter((s) => s.page === page && (s.layer || "above") === layer).map((s) => {
    const u = uploads.get(s.upload);
    if (!u) return "";
    return `<img class="stk stk--${layer}" data-stk="${esc(s.id)}" src="${u.src}" alt="" data-css="--x:${s.x}%;--y:${s.y}%;--w:${s.w}%;--r:${s.rot}deg;--o:${s.opacity}">`;
  }).join("");
}

function pageWrap(d, page, inner, uploads, menu) {
  const cls = [
    "hp", `hp--${page}`, `c-${d.concept}`, `pal-${d.palette}`, `fr-${d.frame}`, `ti-${d.title}`, `ph-${d.photo}`,
    `lay-${d.layout.drinks}`, `lang-${d.layout.lang}`, `rough-${d.rough}`,
    d.corners && d.corners !== "none" ? "has-cn" : ""
  ].filter(Boolean).join(" ");
  return `<article class="${cls}" data-page="${page}" data-css="${vars(d)};--k:1">${background(d, uploads)}${stickers(d, page, uploads, "below")}${corners(d)}<div class="hp-in">${header(d, page, menu, uploads)}${inner}${footer(d, menu)}</div>${stickers(d, page, uploads, "above")}</article>`;
}

function drinksPage(d, menu, uploads) {
  const order = d.layout.first === "hot" ? ["hot", "cold"] : ["cold", "hot"];
  const secs = order.map((slot, i) => section(d, menu[slot], slot, i + 1, uploads));
  let body;
  if (d.layout.drinks === "scroll") {
    const col = d.layout.spotsOn ? ["hot", "cold"].map((s) => art("spot", d.spots[s], d, uploads, "col-art")).join("") + orn(d) : "";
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
    const photo = d.photos[it.key] ? `up:${d.photos[it.key]}` : it.img || "";
    const last = out[out.length - 1];
    if (last && photo && last.photo === photo && !d.photos[it.key]) last.items.push(it);
    else out.push({ photo, items: [it] });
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
    const names = g.items.map((it) => `<div class="dc-row" data-key="${esc(it.key)}"><span class="dc-names"><span class="dc-ar" lang="ar" dir="rtl">${esc(it.ar)}</span><span class="dc-en">${esc(it.en)}</span></span><span class="dc-pr">${money(it.price, d.layout.price)}</span></div>`).join("");
    const num = d.layout.numbers ? `<b class="dc-num">${pad(i + 1)}</b>` : "";
    return `<figure class="dc ph ph--${esc(d.photo)}" data-key="${esc(g.items[0].key)}">${num}<div class="dc-photo">${photoTag(g.photo, uploads)}</div><figcaption class="dc-cap">${names}</figcaption></figure>`;
  }).join("");
  const spot = d.layout.spotsOn ? art("spot", d.spots.desserts, d, uploads, "spot spot--desserts") : "";
  const body = `<div class="body body--desserts" data-css="--cols:${Number(d.layout.dessertCols) || 3}"><div class="grid">${cards}</div>${spot}</div>`;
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
  next.querySelectorAll(".stk, .brew, .it, .dc").forEach((el) => el.remove());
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
