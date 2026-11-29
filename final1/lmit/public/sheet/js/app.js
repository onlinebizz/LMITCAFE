/* Menu Studio: state, renderers, controls. */

const state = {
  preset: "classic",
  paper: "a4",
  ground: "cream",
  scale: "m",
  density: "std",
  lang: "both",
  ar: "m",
  latin: "bodoni",
  arfont: "plex",
  price: "symbol",
  rules: "hair",
  numbers: false,
  showPlace: true,
  hotMode: true,
  tagline: true,
  socialIG: true,
  socialTT: true,
  approved: false,
  zoom: null,
  compare: ["classic", "price", "night"]
};

const PX = 96 / 25.4;
const PAPER = { a4: { w: 210, h: 297 }, phone: { w: 118, h: 236 } };
const PAPER_LABEL = { a4: "A4 portrait", phone: "Phone" };

const byId = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const priceHTML = (v) => {
  if (v === "" || v === null || v === undefined) return "";
  if (state.price === "sar") return `<span class="s-price">${v}<em>SAR</em></span>`;
  if (state.price === "bare") return `<span class="s-price">${v}</span>`;
  return `<span class="s-price"><i class="s-cur" role="img" aria-label="Saudi riyal"></i>${v}</span>`;
};
const itemHTML = (it, index) =>
  `<span class="s-num">${String(index + 1).padStart(2, "0")}</span><span class="s-name">${esc(it.en)}</span><span class="s-ar">${esc(it.ar)}</span>${priceHTML(it.price)}`;
/* The live catalog names the category "hot-drinks"; the committed copy uses "hot". */
const isHot = (cat) => /(^|-)hot(-|$)/i.test(String(cat.id || "")) || /hot drinks/i.test(String(cat.en || ""));
const columnsFor = (paper) => (paper === "phone" ? 1 : 3);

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
  pin: `<svg class="s-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 21.2c-.5 0-6.2-5.2-6.2-9.6a6.2 6.2 0 0 1 12.4 0c0 4.4-5.7 9.6-6.2 9.6z"/>
    <circle cx="12" cy="11.4" r="2.15"/>
  </svg>`
};

function masthead() {
  const dark = state.preset === "night" || state.ground === "dark";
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

function footer() {
  const place = state.showPlace
    ? `<span class="s-foot-place">${ICON.pin}<span class="s-foot-place-text">${esc(BRAND.place)} <i class="s-dot">·</i> <span class="s-ar-inline">${esc(BRAND.placeAr)}</span></span></span>`
    : "";
  const social = socialHTML();
  if (!place && !social) return "";
  return `<footer class="s-foot">
    ${place}
    ${social}
  </footer>`;
}

function catSection(cat, continuation) {
  const card = isHot(cat) && state.hotMode ? ` data-card="true"` : "";
  const cont = continuation ? `<span class="s-cont">continued</span>` : "";
  const sec = document.createElement("section");
  sec.className = "s-cat";
  sec.setAttribute("data-cat", cat.id);
  if (card) sec.setAttribute("data-card", "true");
  sec.innerHTML = `<div class="s-cat-head"><h2>${esc(cat.en)}</h2>${cont}<span class="s-ar-title">${esc(cat.ar)}</span></div>
    <div class="s-items"></div>`;
  return sec;
}

/* ---------------- pagination: categories in catalog order, columns filled top to bottom ---------------- */

function buildPages(fit = 1) {
  const probe = byId("probe");
  probe.innerHTML = "";
  const nCols = columnsFor(state.paper);
  const pages = [];

  const newPage = (index) => {
    const ground = state.preset === "night" ? "dark" : state.ground;
    const art = document.createElement("article");
    art.className = "sheet";
    art.setAttribute("data-preset", state.preset);
    art.setAttribute("data-ground", ground);
    art.setAttribute("data-scale", state.scale);
    art.setAttribute("data-density", state.density);
    art.setAttribute("data-lang", state.lang);
    art.setAttribute("data-paper", state.paper);
    art.setAttribute("data-ar", state.ar);
    art.setAttribute("data-latin", state.latin);
    art.setAttribute("data-arfont", state.arfont);
    art.setAttribute("data-price", state.price);
    art.setAttribute("data-rules", state.rules);
    art.setAttribute("data-numbers", state.numbers ? "on" : "off");
    art.setAttribute("data-hot", state.hotMode ? "on" : "off");
    // a data attribute, not an inline style: the site CSP has no 'unsafe-inline'
    // for styles, so a style attribute is dropped once the markup is re-parsed
    if (fit !== 1) art.setAttribute("data-fit", String(Math.round(fit * 100)));
    art.innerHTML =
      masthead() +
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
    if (page.cols[page.col].children.length > 0) nextColumn(cat);
    let target = page.cols[page.col];
    let sec = catSection(cat, false);
    target.appendChild(sec);
    page.section = { cat, sec };

    cat.items
      .filter((it) => String(it.en || "").trim() || String(it.ar || "").trim())
      .forEach((it, index) => {
      const el = document.createElement("div");
      el.className = "s-item";
      if (it.variant) el.dataset.variant = "true";
      el.innerHTML = itemHTML(it, index);
      sec.querySelector(".s-items").appendChild(el);

      if (el.getBoundingClientRect().bottom > page.limit) {
        el.remove();
        const empty = sec.querySelectorAll(".s-item").length === 0;
        if (empty) sec.remove();

        target = nextColumn(cat);
        if (!page.section || page.section.cat !== cat) {
          sec = catSection(cat, true);
          target.appendChild(sec);
          page.section = { cat, sec };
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
    for (const next of [0.97, 0.94, 0.9]) {
      const retry = buildPages(next);
      if (!/data-spill="true"/.test(retry)) return retry;
    }
  }
  return spill ? html.replace(/<article class="sheet"/g, '<article class="sheet" data-spill="true"') : html;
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

async function loadCatalog() {
  try {
    const res = await fetch("/api/menu", { headers: { accept: "application/json" } });
    if (!res.ok) return null;
    const data = await res.json();
    const cats = (data.categories || []).filter((c) => (c.products || []).length);
    if (!cats.length) return null;
    return withItalianos(
      cats.map((c) => ({
        id: c.slug || String(c.id),
        en: c.name_en,
        ar: c.name_ar,
        items: (c.products || []).map((p) => ({
          en: p.name_en,
          ar: p.name_ar,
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

function build(preset) {
  const saved = state.preset;
  state.preset = preset;
  const html = buildPages();
  state.preset = saved;
  return html;
}

const RENDERERS = {
  classic: () => build("classic"),
  price: () => build("price"),
  night: () => build("night")
};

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
  byId("stageMeta").textContent = `${PAPER_LABEL[state.paper]} · ${n} page${n > 1 ? "s" : ""}`;
  const hint = byId("printHint");
  if (hint) {
    hint.textContent =
      state.paper === "phone"
        ? "The phone card prints on narrow pages. A4 fits the whole menu on one page."
        : "Saving a PDF? Set margins to None. The ground prints even with background graphics off.";
  }
  const phoneRule = byId("phoneRule");
  if (phoneRule) phoneRule.media = state.paper === "phone" ? "print" : "print not all";
  applyZoom();
}

function sheetWidthPx() {
  return PAPER[state.paper].w * PX;
}

function applyZoom() {
  const canvas = byId("canvas");
  const avail = canvas.clientWidth - 52;
  const fit = Math.min(1.1, avail / sheetWidthPx());
  const z = state.zoom ?? fit;
  canvas.querySelectorAll(".sheet-wrap").forEach((w) => (w.style.zoom = z));
  byId("zoomLabel").textContent = state.zoom ? `${Math.round(z * 100)}%` : "Fit";
}

/* ---------------- controls ---------------- */

function renderPresets() {
  byId("presets").innerHTML = PRESETS.map(
    (p, i) => `<button class="preset${p.id === state.preset ? " is-active" : ""}" data-preset="${p.id}">
      <span class="preset__num">${String(i + 1).padStart(2, "0")}</span>
      <span><span class="preset__name">${esc(p.name)}</span><span class="preset__note">${esc(p.note)}</span></span>
    </button>`
  ).join("");

  byId("presets").querySelectorAll(".preset").forEach((b) =>
    b.addEventListener("click", () => {
      state.preset = b.dataset.preset;
      state.zoom = null;
      syncUI();
    })
  );
}

/* ---------------- content editing ---------------- */

/* Edits live in memory for this session. The preview sandbox blocks browser
   storage, so nothing is written to disk and a reload returns to the catalog. */
function saveEdits() {}

function loadEdits() {}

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
    </div>`
  ).join("");
}

function renderItemsEditor() {
  byId("itemsEditor").innerHTML = CATEGORIES.map(
    (c, ci) => `<details class="ed" ${ci === 0 ? "open" : ""}>
      <summary class="ed__head"><span>${esc(c.en)}</span><span class="ed__count">${c.items.length}</span></summary>
      <div class="ed__rows">
        ${c.items
          .map(
            (it, ii) => `<div class="ed__row">
              <input class="ed__in" data-ci="${ci}" data-ii="${ii}" data-k="en" value="${esc(it.en)}" placeholder="Name" aria-label="Name">
              <input class="ed__in ed__in--ar" data-ci="${ci}" data-ii="${ii}" data-k="ar" value="${esc(it.ar)}" placeholder="الاسم" aria-label="Arabic name">
              <input class="ed__in ed__in--p" data-ci="${ci}" data-ii="${ii}" data-k="price" value="${it.price === "" ? "" : it.price}" inputmode="decimal" placeholder="0" aria-label="Price">
              <button class="ed__btn" data-move="-1" data-ci="${ci}" data-ii="${ii}" aria-label="Move up">↑</button>
              <button class="ed__btn" data-move="1" data-ci="${ci}" data-ii="${ii}" aria-label="Move down">↓</button>
              <button class="ed__btn" data-dup="1" data-ci="${ci}" data-ii="${ii}" aria-label="Duplicate">⧉</button>
              <button class="ed__btn ed__btn--del" data-del="1" data-ci="${ci}" data-ii="${ii}" aria-label="Remove">×</button>
            </div>`
          )
          .join("")}
        <button class="ed__add" data-add="${ci}">+ Add item</button>
      </div>
    </details>`
  ).join("");
}

function wireContent() {
  byId("catsEditor").addEventListener("input", (e) => {
    const el = e.target.closest(".ed__in");
    if (!el) return;
    const ci = +el.dataset.ci;
    const cat = CATEGORIES[ci];
    if (!cat) return;
    cat[el.dataset.ck] = el.value;
    const head = byId("itemsEditor").querySelectorAll(".ed__head span")[ci];
    if (head) head.textContent = cat.en;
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
    const hide = e.target.closest("[data-chide]");
    if (!hide) return;
    const cat = CATEGORIES[+hide.dataset.ci];
    if (!cat) return;
    cat.hidden = hide.checked;
    saveEdits();
    renderCanvas();
    toast(hide.checked ? `${cat.en} is hidden from the sheet.` : `${cat.en} is back on the sheet.`);
  });

  byId("addCat").addEventListener("click", () => {
    CATEGORIES.push({ id: `custom-${Date.now()}`, en: "New category", ar: "قسم جديد", items: [] });
    saveEdits();
    renderCatsEditor();
    renderItemsEditor();
    renderCanvas();
    toast("Category added. Rename it and add its items.");
  });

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
    CATEGORIES.forEach((c) =>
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
    saveEdits();
    rerenderSheet();
  });

  byId("itemsEditor").addEventListener("click", (e) => {
    const add = e.target.closest("[data-add]");
    const del = e.target.closest("[data-del]");
    const mv = e.target.closest("[data-move]");
    const dup = e.target.closest("[data-dup]");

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
    CATEGORIES.length = 0;
    ORIGINAL_CATS.forEach((c) =>
      CATEGORIES.push({ ...c, hidden: false, items: c.items.map((it) => ({ ...it })) })
    );
    Object.assign(SOCIAL, ORIGINAL_SOCIAL);
    Object.assign(BRAND, ORIGINAL_BRAND);
    state.showPlace = true;
    state.taglineText = "";
    state.tagline = true;
    state.socialIG = true;
    state.socialTT = true;
    saveEdits();
    renderSocialFields();
    renderCatsEditor();
    renderItemsEditor();
    renderCanvas();
    toast("Back to the catalog as it was supplied.");
  });
}

function syncSegments() {
  document.querySelectorAll(".seg").forEach((seg) => {
    const key = seg.dataset.opt;
    seg.querySelectorAll("button").forEach((b) =>
      b.classList.toggle("is-active", String(state[key]) === b.dataset.value)
    );
  });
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

function syncUI() {
  renderPresets();
  syncSegments();
  byId("hotMode").checked = state.hotMode;
  syncSocialSwitches();
  byId("barTitle").textContent = PRESETS.find((p) => p.id === state.preset).name;
  byId("approveBtn").textContent = state.approved ? "Approved" : "Approve design";
  byId("approveBtn").classList.toggle("is-approved", state.approved);
  renderCanvas();
}

function wire() {
  document.querySelectorAll(".seg").forEach((seg) =>
    seg.querySelectorAll("button").forEach((b) =>
      b.addEventListener("click", () => {
        state[seg.dataset.opt] = b.dataset.value;
        syncUI();
      })
    )
  );

  document.querySelectorAll(".tab").forEach((t) =>
    t.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("is-active", x === t));
      document.querySelectorAll(".tabpanel").forEach((p) =>
        p.classList.toggle("is-active", p.dataset.panel === t.dataset.tab)
      );
    })
  );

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
    toast("Opening the print dialog. Choose A4 and margins none.");
    setTimeout(() => window.print(), 350);
  });

  byId("compareBtn").addEventListener("click", openCompare);
  byId("closeCompare").addEventListener("click", () => (byId("compare").hidden = true));

  window.addEventListener("resize", applyZoom);
}

/* ---------------- compare ---------------- */

function openCompare() {
  const picks = byId("picks");
  picks.innerHTML = PRESETS.map(
    (p) => `<button class="pick${state.compare.includes(p.id) ? " is-on" : ""}" data-id="${p.id}">${esc(p.name)}</button>`
  ).join("");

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
      const markup = RENDERERS[id]();
      const first = markup.slice(0, markup.indexOf("</article>") + 10);
      return `<div class="compare__cell">
        <h3>${esc(PRESETS.find((p) => p.id === id).name)}</h3>
        <div class="compare__frame"><div class="sheet-wrap">${first}</div></div>
      </div>`;
    })
    .join("");

  grid.querySelectorAll(".sheet-wrap").forEach((w) => (w.style.zoom = 0.34));
  byId("compare").hidden = false;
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

  loadEdits();
  renderCatsEditor();
  wire();
  wireContent();
  renderSocialFields();
  renderItemsEditor();
  syncUI();
}

bootSheet();
