/* Design check: reads the finished sheet the way a printer or a guest would and
   lists anything worth fixing before it is printed, each with a one click fix.
   A chip above the sheet shows the result at all times. Loaded last. */

(() => {
  const chip = byId("checkChip");
  const box = byId("checks");
  if (!chip || !box) return;

  /* ---------- colour helpers ---------- */

  // computed colours arrive as rgb(), rgba() or color(srgb r g b / a)
  function rgba(str) {
    const s = String(str || "");
    let m = s.match(/rgba?\(([^)]+)\)/);
    if (m) {
      const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
    }
    m = s.match(/color\(srgb\s+([^)]+)\)/);
    if (m) {
      const p = m[1].split(/[\s/]+/).filter(Boolean).map(Number);
      return [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 ? p[3] : 1];
    }
    return null;
  }
  const over = (fg, bg) => {
    const a = fg[3];
    return [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a)).concat(1);
  };
  const lum = (c) => {
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };

  // the colour behind an element: the first opaque background on the way up
  function groundOf(el) {
    const paper = el.closest(".sheet, .hp");
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const c = rgba(getComputedStyle(n).backgroundColor);
      if (c && c[3] > 0.6) return c;
      if (n === paper) break;
    }
    return [255, 255, 255, 1];
  }
  function contrastOf(el) {
    const bg = groundOf(el);
    const fg = rgba(getComputedStyle(el).color);
    return fg ? ratio(over(fg, bg), bg) : 21;
  }

  /* printed size in points: the share of the sheet's own size, times the sheet's size */
  const BASE_PT = { s: 8.5, m: 9.2, l: 10.1 };
  function printedPt(el, sheet) {
    const k = parseFloat(getComputedStyle(el).fontSize) / parseFloat(getComputedStyle(sheet).fontSize);
    const fit = parseFloat(getComputedStyle(sheet).getPropertyValue("--fit")) || 1;
    return k * BASE_PT[state.scale || "m"] * fit;
  }

  /* ---------- the checks ---------- */

  const visibleItems = () => {
    const out = [];
    CATEGORIES.forEach((cat, ci) => {
      if (cat.hidden || !inActiveSection(cat)) return;
      cat.items.forEach((it, ii) => {
        if (!it.off && (String(it.en || "").trim() || String(it.ar || "").trim())) out.push({ it, ci, ii, cat });
      });
    });
    return out;
  };
  const names = (list) => {
    const n = list.slice(0, 3).map((x) => x.it.en || x.it.ar || "Unnamed").join(", ");
    return list.length > 3 ? `${n} and ${list.length - 3} more` : n;
  };
  const editItem = (x) => ({
    label: "Edit it",
    run: () => {
      const el = byId("canvas").querySelector(`.s-item[data-ci="${x.ci}"][data-ii="${x.ii}"]`);
      if (el) el.scrollIntoView({ block: "center", behavior: "smooth" });
      closeBox();
      setTimeout(() => openBar("item", x.ci, x.ii), 350);
    }
  });
  const set = (label, patch, msg) => ({
    label,
    run: () => {
      Object.assign(state, patch);
      syncUI();
      toast(msg);
    }
  });
  const quickFix = (label, key) => ({ label, run: () => QUICK[key]() });

  function runChecks() {
    const res = [];
    const add = (level, title, detail, fixes = []) => res.push({ level, title, detail, fixes });
    const heritage = [...byId("canvas").querySelectorAll(".hp")];
    if (heritage.length) {
      const tight = heritage.some((p) => p.dataset.tight === "true");
      if (tight) add("warn", "Some Heritage content may be clipped", "Shorten long names, descriptions or footer text and check again.");
      else add("ok", `Content fits across ${heritage.length} A4 pages`, "");
      const labels = heritage.flatMap((p) => [...p.querySelectorAll(".it-en, .it-ar, .it-pr, .dc-en, .dc-ar, .dc-pr, .st-names > *, .hd-names > *")]);
      if (labels.some((el) => el.textContent.trim() && contrastOf(el) < 3)) {
        add("warn", "Low contrast on Heritage text", "Choose a darker text colour on light paper, or a lighter text colour on dark paper.");
      } else add("ok", "No low-contrast item or category text found", "");
      if (heritage.some((p) => heritageQr(state.heritage, p.dataset.page).enabled && !p.querySelector(".s-qr svg"))) {
        add("warn", "QR code is missing", "Set a short, valid menu URL in the footer.");
      }
      return res;
    }
    const sheets = [...byId("canvas").querySelectorAll(usesPhotoPages() ? `.sheet[data-duo="${activeScope()}"]` : ".sheet")];
    const first = sheets[0];
    if (!first) return res;
    const items = visibleItems();

    // 1 pages
    const n = sheets.length;
    if (usesPhotoPages()) {
      if (n > 1) add("info", `${SCOPE_LABEL[activeScope()]} use ${n} pages`, "Continuation pages keep extra products visible.");
      else add("ok", `${SCOPE_LABEL[activeScope()]} fit on one page`, "");
    } else if (state.paper === "a4" && n > 1) add("warn", `The A4 menu runs to ${n} pages`, "Most counters want the whole menu on one sheet.", [quickFix("Fit one page", "fit")]);
    else add("ok", state.paper === "a4" ? "Fits one A4 page" : `${n} ${state.paper === "a5" ? "A5" : "phone"} page${n > 1 ? "s" : ""}`, "");

    // 2 prices
    const noPrice = items.filter((x) => !hasPrice(x.it));
    if (noPrice.length) add("warn", `${noPrice.length} item${noPrice.length > 1 ? "s have" : " has"} no price`, names(noPrice), [editItem(noPrice[0])]);
    else add("ok", "Every item has a price", "");
    const odd = items.filter((x) => hasPrice(x.it) && Number(x.it.price) % 1 !== 0);
    if (odd.length) add("info", `${odd.length} price${odd.length > 1 ? "s are" : " is"} not a whole riyal`, names(odd), [quickFix("Round prices", "round")]);

    // 3 both languages present
    if (state.lang === "both") {
      const noAr = items.filter((x) => !String(x.it.ar || "").trim());
      const noEn = items.filter((x) => !String(x.it.en || "").trim());
      if (noAr.length) add("warn", `${noAr.length} item${noAr.length > 1 ? "s are" : " is"} missing the Arabic name`, names(noAr), [editItem(noAr[0])]);
      if (noEn.length) add("warn", `${noEn.length} item${noEn.length > 1 ? "s are" : " is"} missing the English name`, names(noEn), [editItem(noEn[0])]);
      if (!noAr.length && !noEn.length) add("ok", "Every item is in English and Arabic", "");
    }

    // 4 repeated names inside a category
    const dup = [];
    CATEGORIES.forEach((cat) => {
      const seen = new Set();
      items.filter((x) => x.cat === cat).forEach((x) => {
        const k = String(x.it.en || x.it.ar).trim().toLowerCase();
        if (seen.has(k)) dup.push(x);
        seen.add(k);
      });
    });
    if (dup.length) add("info", "The same name appears twice in a category", names(dup), [editItem(dup[0])]);

    // 5 reading contrast on the paper, measured on the sheet
    // only text that is actually printed counts; hidden languages are skipped
    const shown = (el) => el && el.getClientRects().length > 0 && getComputedStyle(el).display !== "none";
    const pick = (sel) => {
      const all = [...first.querySelectorAll(`.s-cat:not([data-card="true"]) ${sel}`), ...first.querySelectorAll(sel)];
      return all.find(shown) || null;
    };
    const nameEl = pick(".s-name");
    const arEl = pick(".s-ar");
    const priceEl = pick(".s-price");
    const titleEl = pick(".s-cat-head h2");
    const low = [];
    if (nameEl && contrastOf(nameEl) < 4.5) low.push("item names");
    if (arEl && state.lang !== "en" && contrastOf(arEl) < 3.6) low.push("Arabic names");
    if (priceEl && contrastOf(priceEl) < 3.6) low.push("prices");
    if (titleEl && contrastOf(titleEl) < 3) low.push("category titles");
    if (low.length) {
      const fixes = [];
      if (state.tint) fixes.push(set("Accent off text", { tint: false }, "Titles and prices are back in ink."));
      fixes.push(set("Ink accent", { accent: "ink" }, "The accent is now ink, the clearest choice."));
      add("warn", `Low contrast on ${low.join(", ")}`, "These may be hard to read in dim light or from across the counter.", fixes);
    } else add("ok", "Text reads clearly on the paper", "");

    // 6 printed type size
    // capitals stand taller than lower case at the same size, so they get a little more room
    let small = 99;
    let which = "";
    let need = 6.5;
    // when Arabic leads, English becomes the smaller second line; Latin letters stay legible a touch smaller
    const enSecond = state.lead === "ar" && state.lang === "both";
    [[nameEl, enSecond ? "English names" : "Item names"], [state.lang !== "en" && arEl, "Arabic names"], [priceEl, "Prices"]].forEach(([el, label]) => {
      if (!el) return;
      const pt = printedPt(el, first);
      const min = getComputedStyle(el).textTransform === "uppercase" || (enSecond && el === nameEl) ? 6 : 6.5;
      if (pt - min < small - need) {
        small = pt;
        which = label;
        need = min;
      }
    });
    if (small < need) add("warn", `${which} print at ${small.toFixed(1)} pt`, `Below about ${need} pt is hard to read at arm's length.`, [quickFix("Bigger text", "bigger")]);
    else if (small < 99) add("ok", `Smallest menu text prints at ${small.toFixed(1)} pt`, "");

    // 7 QR code
    if (boolValue("qr")) {
      const url = String(BRAND.qrUrl || "");
      if (!/^https?:\/\//i.test(url)) add("warn", "The QR link does not start with https://", "Phones may not open it. Check the link in Content, Foot and contact.", [{ label: "Go there", run: () => (closeBox(), window.goToFold("foot")) }]);
      else if (state.qrSize === "s" && state.qrLook === "dots") add("info", "Small dotted QR codes are the hardest to scan", "Squares or a larger size scan more reliably on older phones.", [set("Use squares", { qrLook: "square" }, "QR in squares."), set("Make it larger", { qrSize: "m" }, "QR now medium.")]);
      else add("ok", "QR code opens " + (/maps\./i.test(url) ? "Google Maps" : "your link"), "");
    } else add("info", "No QR code on the sheet", "A code to the café on Google Maps helps guests find and review you.", [set("Add the QR code", { qr: true }, "QR code added to the foot. Click it on the sheet to style it.")]);

    // 8 things left off the sheet
    const offItems = CATEGORIES.reduce((k, c) => k + c.items.filter((it) => it.off).length, 0);
    const offCats = CATEGORIES.filter((c) => c.hidden).length;
    if (offItems || offCats) {
      const parts = [offItems && `${offItems} item${offItems > 1 ? "s" : ""}`, offCats && `${offCats} categor${offCats > 1 ? "ies" : "y"}`].filter(Boolean);
      add("info", `${parts.join(" and ")} hidden from the sheet`, "Fine if on purpose, for example sold out.", [quickFix("Show hidden", "showAll")]);
    }

    // 9 ink use
    if (isDarkGround(state.ground) || state.head === "banner" || state.catStyle === "band") {
      add("info", "This design prints a lot of ink", "Dark grounds and solid bands look rich but cost more on office printers.", [quickFix("Ink saver", "ink")]);
    }
    return res;
  }

  /* ---------- chip and list ---------- */

  let last = [];
  function paint() {
    last = runChecks();
    const warn = last.filter((r) => r.level === "warn").length;
    const tips = last.filter((r) => r.level === "info").length;
    chip.dataset.state = warn ? "warn" : "ok";
    chip.innerHTML = warn
      ? `<i aria-hidden="true">!</i>${warn} to check before printing`
      : `<i aria-hidden="true">✓</i>Ready to print${tips ? ` · ${tips} tip${tips > 1 ? "s" : ""}` : ""}`;
    if (!box.hidden) drawBox();
  }

  function drawBox() {
    const order = { warn: 0, info: 1, ok: 2 };
    const rows = [...last].sort((a, b) => order[a.level] - order[b.level]);
    const ok = rows.filter((r) => r.level === "ok");
    const rest = rows.filter((r) => r.level !== "ok");
    const row = (r, i) => `<li class="chk chk--${r.level}">
        <span class="chk__dot" aria-hidden="true"></span>
        <span class="chk__txt"><b>${esc(r.title)}</b>${r.detail ? `<small>${esc(r.detail)}</small>` : ""}</span>
        <span class="chk__fix">${r.fixes.map((f, j) => `<button class="chk__b" type="button" data-fix="${i}:${j}">${esc(f.label)}</button>`).join("")}</span>
      </li>`;
    box.innerHTML = `<div class="checks__head"><span>Design check</span><button class="qbar__x" type="button" data-close aria-label="Close">×</button></div>
      <p class="checks__lede">${rest.some((r) => r.level === "warn") ? "Worth a look before you print. Each fix can be undone." : "Nothing stands in the way of printing. A few ideas below."}</p>
      <ul class="checks__list">${rest.map((r) => row(r, rows.indexOf(r))).join("")}</ul>
      ${ok.length ? `<details class="checks__ok"><summary>${ok.length} checks passed</summary><ul class="checks__list">${ok.map((r) => row(r, rows.indexOf(r))).join("")}</ul></details>` : ""}`;
    box._rows = rows;
  }

  function openBox() {
    drawBox();
    box.hidden = false;
    chip.setAttribute("aria-expanded", "true");
  }
  function closeBox() {
    box.hidden = true;
    chip.setAttribute("aria-expanded", "false");
  }

  chip.addEventListener("click", () => (box.hidden ? openBox() : closeBox()));
  box.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) return closeBox();
    const b = e.target.closest("[data-fix]");
    if (!b) return;
    const [i, j] = b.dataset.fix.split(":").map(Number);
    const f = box._rows[i] && box._rows[i].fixes[j];
    if (f) f.run();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !box.hidden) closeBox();
  });
  document.addEventListener("click", (e) => {
    if (!box.hidden && !box.contains(e.target) && !chip.contains(e.target)) closeBox();
  });

  // run after every redraw, once the browser has laid the sheet out
  let t = null;
  window.afterRender = () => {
    clearTimeout(t);
    t = setTimeout(paint, 120);
  };
  window.designCheck = () => runChecks();
  paint();
})();
