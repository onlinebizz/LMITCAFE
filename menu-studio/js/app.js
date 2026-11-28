/* Menu Studio: state, renderers, controls. */

const state = {
  preset: "classic",
  paper: "a4",
  ground: "cream",
  scale: "m",
  density: "std",
  lang: "both",
  hotMode: true,
  approved: false,
  zoom: null,
  compare: ["classic", "price", "night"]
};

const PX = 96 / 25.4;
const PAPER = { a4: { w: 210, h: 297 }, phone: { w: 118, h: 236 } };
const PAPER_LABEL = { a4: "A4 portrait", phone: "Phone" };

const byId = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const priceHTML = (v) => `<span class="s-price"><i class="s-cur" role="img" aria-label="Saudi riyal"></i>${v}</span>`;
const itemHTML = (it) =>
  `<span class="s-name">${esc(it.en)}</span><span class="s-ar">${esc(it.ar)}</span>${priceHTML(it.price)}`;
const columnsFor = (paper) => (paper === "phone" ? 1 : 3);

function attrs(ground) {
  return `data-preset="${state.preset}" data-ground="${ground}" data-scale="${state.scale}"
    data-density="${state.density}" data-lang="${state.lang}" data-paper="${state.paper}"
    data-hot="${state.hotMode ? "on" : "off"}"`;
}

function masthead() {
  const dark = state.preset === "night" || state.ground === "dark";
  const logo = dark ? "lockup-cream" : "lockup-forest";
  return `<header class="s-top">
    <div>
      <img class="s-logo" src="assets/brand/${logo}.png" alt="LMIT">
      <small class="s-tag">Light Moments · Inspiration · Taste</small>
    </div>
    <div class="s-kicker">
      <strong><span class="s-ar-inline">القائمة</span> Menu</strong>
      <span>${esc(BRAND.place)}</span>
      <span class="s-ar-inline">${esc(BRAND.placeAr)}</span>
      <span>${esc(BRAND.phone)}</span>
    </div>
  </header>`;
}

function footer() {
  return `<footer class="s-foot">
    <span class="s-foot-place">${esc(BRAND.place)} <i class="s-dot">·</i> <span class="s-ar-inline">${esc(BRAND.placeAr)}</span></span>
    <span>${esc(BRAND.phone)}</span>
  </footer>`;
}

function catSection(cat, continuation) {
  const card = cat.id === "hot" && state.hotMode ? ` data-card="true"` : "";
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
    art.setAttribute("data-hot", state.hotMode ? "on" : "off");
    if (fit !== 1) art.style.setProperty("--fit", String(fit));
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

  CATEGORIES.forEach((cat) => {
    // one category per column group, so the hierarchy reads in catalog order
    if (page.cols[page.col].children.length > 0) nextColumn(cat);
    let target = page.cols[page.col];
    let sec = catSection(cat, false);
    target.appendChild(sec);
    page.section = { cat, sec };

    cat.items.forEach((it) => {
      const el = document.createElement("div");
      el.className = "s-item";
      if (it.variant) el.dataset.variant = "true";
      el.innerHTML = itemHTML(it);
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
  byId("pageRule").textContent = `@page { size: ${PAPER[state.paper].w}mm ${PAPER[state.paper].h}mm; margin: 0; }`;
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

function renderCats() {
  byId("catList").innerHTML = CATEGORIES.map(
    (c, i) => `<div class="cat">
      <div class="cat__head"><span class="cat__name">${String(i + 1).padStart(2, "0")} ${esc(c.en)}</span><span class="cat__count">${c.items.length}</span></div>
    </div>`
  ).join("");
}

function syncSegments() {
  document.querySelectorAll(".seg").forEach((seg) => {
    const key = seg.dataset.opt;
    seg.querySelectorAll("button").forEach((b) =>
      b.classList.toggle("is-active", String(state[key]) === b.dataset.value)
    );
  });
}

function syncUI() {
  renderPresets();
  syncSegments();
  byId("hotMode").checked = state.hotMode;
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

byId("emptyNote").textContent =
  "V60 Drinks and Espresso exist in the catalog with no products yet, so they are held back rather than printed empty.";
wire();
renderCats();
syncUI();
