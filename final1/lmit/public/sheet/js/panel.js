/* The side panel: folding sections that remember themselves, a one line
   summary of what each section is set to, a finder that searches both tabs,
   and the QR code address field. Loaded after app.js and quick.js. */

(() => {
  const FOLD_KEY = "lmit-sheet-folds-v1";
  const folds = [...document.querySelectorAll(".fold")];
  const finder = byId("findSetting");
  const foldAll = byId("foldAll");
  const none = byId("findNone");
  let filtering = false;

  /* ---------- open and closed, kept between visits ---------- */

  let remembered = {};
  try {
    remembered = JSON.parse(localStorage.getItem(FOLD_KEY) || "{}") || {};
  } catch (e) {
    remembered = {};
  }
  folds.forEach((f) => {
    if (f.dataset.fold in remembered) f.open = Boolean(remembered[f.dataset.fold]);
  });

  const saveFolds = () => {
    if (filtering) return;
    folds.forEach((f) => (remembered[f.dataset.fold] = f.open));
    try {
      localStorage.setItem(FOLD_KEY, JSON.stringify(remembered));
    } catch (e) {
      /* storage full or blocked: the panel still works */
    }
    syncFoldAll();
  };

  const activePanel = () => document.querySelector(".tabpanel.is-active");
  const panelFolds = () => [...activePanel().querySelectorAll(".fold")];

  function syncFoldAll() {
    const all = panelFolds();
    foldAll.textContent = all.length && all.every((f) => f.open) ? "Close all" : "Open all";
  }

  folds.forEach((f) => f.addEventListener("toggle", saveFolds));
  foldAll.addEventListener("click", () => {
    const all = panelFolds();
    const open = !all.every((f) => f.open);
    all.forEach((f) => (f.open = open));
    saveFolds();
  });
  document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => {
    syncFoldAll();
    if (finder.value) runFind();
  }));

  /* ---------- finder ---------- */

  // extra words people reach for, keyed by the group title
  const ALSO = {
    "Quick edits": "one click fit page bigger smaller swap ink surprise reset colours font pair round sort",
    "Ready made designs": "template preset style theme",
    "My designs": "save saved keep favourite",
    Paper: "size a4 a5 phone print",
    Ground: "background colour color paper board dark light",
    "Accent colour": "color highlight brass rose navy teal olive plum",
    "Accent on titles and prices": "tint colour color",
    "Paper texture": "pattern linen dots grid background",
    "Faint logo behind the menu": "watermark mark logo background",
    "Hot drinks in white and grey": "card hot box",
    "Name font": "english latin typeface type font",
    "Arabic font": "typeface type font arabic",
    "Type scale": "text size bigger smaller",
    "Arabic size": "text size bigger smaller",
    "Columns on A4": "column two three",
    "Category placement": "flow stack follow",
    Density: "spacing space compact airy tight",
    Masthead: "header top centre center logo banner band strip",
    "Logo size": "logo small large",
    "Page border": "frame border corners line double",
    Language: "english arabic both",
    "Leading language": "order first rtl arabic",
    "Second language": "beside below line",
    "Category titles": "heading title band box ornament caps number numbered panel card",
    "Item names": "name case capitals uppercase caps",
    "Price style": "price chip pill tag badge solid outline",
    "Lines between columns": "column rule divider line vertical separator",
    Prices: "riyal sar currency price",
    Hairlines: "rules lines divider",
    "Dot leaders to the price": "dots leaders lines",
    "Number the items": "numbers numbering",
    "Foot of the page": "address location instagram tiktok social footer",
    "QR code": "qr scan link code map maps location google website logo dots caption",
    "Opening hours": "hours open close time timing",
    "Today's pick": "special feature highlight offer promotion pick banner",
    "Note line": "vat allergy note",
    "Masthead line": "tagline slogan header",
    Categories: "category section reorder rename",
    "Menu items": "items drinks dishes price name edit"
  };

  const groups = [...document.querySelectorAll(".tabpanel .group")];
  groups.forEach((g) => {
    const title = g.querySelector(".group__title")?.textContent.trim() || "";
    g.dataset.find = `${title} ${ALSO[title] || ""} ${g.textContent}`.toLowerCase().replace(/\s+/g, " ");
  });

  function clearFind() {
    filtering = false;
    groups.forEach((g) => g.classList.remove("is-filtered"));
    folds.forEach((f) => {
      f.classList.remove("is-filtered");
      f.open = Boolean(remembered[f.dataset.fold] ?? f.hasAttribute("data-default-open"));
    });
    none.hidden = true;
    syncFoldAll();
  }

  function matches(panel, words) {
    return [...panel.querySelectorAll(".group")].filter((g) => words.every((w) => g.dataset.find.includes(w)));
  }

  function runFind() {
    const words = finder.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!words.length) return clearFind();
    filtering = true;
    // stay on the current tab when it has an answer, otherwise move to the one that does
    let panel = activePanel();
    if (!matches(panel, words).length) {
      const other = [...document.querySelectorAll(".tabpanel")].find((p) => p !== panel && matches(p, words).length);
      if (other) {
        document.querySelector(`.tab[data-tab="${other.dataset.panel}"]`).click();
        panel = other;
      }
    }
    const hit = new Set(matches(panel, words));
    panel.querySelectorAll(".group").forEach((g) => g.classList.toggle("is-filtered", !hit.has(g)));
    panel.querySelectorAll(".fold").forEach((f) => {
      const any = [...f.querySelectorAll(".group")].some((g) => hit.has(g));
      f.classList.toggle("is-filtered", !any);
      if (any) f.open = true;
    });
    none.hidden = hit.size > 0;
  }

  folds.forEach((f) => f.open && f.setAttribute("data-default-open", ""));
  finder.addEventListener("input", runFind);
  finder.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      finder.value = "";
      clearFind();
    }
  });

  /* ---------- one line summaries on each folded section ---------- */

  const seg = (opt) => {
    const b = document.querySelector(`.seg[data-opt="${opt}"] button.is-active`);
    return b ? b.lastChild.textContent.trim() : "";
  };
  const on = (v, label) => (v ? label : "");
  const join = (...parts) => parts.filter(Boolean).join(" · ");

  const META = {
    start: () => `Design: ${PRESETS.find((p) => p.id === state.preset)?.name || ""}`,
    colour: () => join(seg("ground"), seg("accent"), state.texture !== "none" && seg("texture"), on(state.watermark, "Watermark")),
    type: () => join(`${seg("latin")} with ${seg("arfont")}`, `Text ${seg("scale")}`),
    layout: () => join(seg("paper"), state.paper === "a4" && `${state.cols} columns`, seg("density"), state.frame !== "none" && `${seg("frame")} border`),
    lang: () => join(seg("lang"), state.lang === "both" && seg("lead")),
    detail: () =>
      join(seg("catStyle"), seg("price"), state.chip !== "none" ? seg("chip") : "", on(state.leaders, "Leaders"), on(state.colRule, "Column lines"), on(state.numbers, "Numbered")),
    menu: () => {
      const items = CATEGORIES.reduce((n, c) => n + c.items.length, 0);
      return join(`${CATEGORIES.length} categories`, `${items} items`);
    },
    words: () => join(on(state.tagline, "Tagline"), on(state.feature, "Today's pick"), on(state.noteOn, "Note")) || "All off",
    foot: () => join(on(state.showPlace, "Address"), on(state.showHours, "Hours"), on(state.socialIG, "Instagram"), on(state.socialTT, "TikTok"), on(state.qr, "QR")) || "Foot off"
  };

  const qrField = byId("qrUrl");

  /* bilingual text fields that switch their line on as soon as something is typed */
  const TEXT_FIELDS = { hoursEn: "showHours", hoursAr: "showHours", featEn: "feature", featAr: "feature", qrCapEn: "qrCap", qrCapAr: "qrCap" };
  Object.entries(TEXT_FIELDS).forEach(([id, flag]) => {
    const el = byId(id);
    if (!el) return;
    let t = null;
    el.addEventListener("input", () => {
      // keep the text at once; only the redraw waits for a pause in typing
      BRAND[id] = el.value;
      if (el.value.trim() && !state[flag]) {
        state[flag] = true;
        syncBools();
      }
      clearTimeout(t);
      t = setTimeout(() => {
        renderCanvas();
        window.afterSync();
      }, 250);
    });
  });

  window.afterSync = () => {
    document.querySelectorAll("[data-meta]").forEach((el) => {
      const fn = META[el.dataset.meta];
      if (fn) el.textContent = fn();
    });
    if (qrField && document.activeElement !== qrField) qrField.value = BRAND.qrUrl || "";
    Object.keys(TEXT_FIELDS).forEach((id) => {
      const el = byId(id);
      if (el && document.activeElement !== el) el.value = BRAND[id] || "";
    });
  };

  /* ---------- QR code address ---------- */

  if (qrField) {
    let t = null;
    qrField.addEventListener("input", () => {
      clearTimeout(t);
      BRAND.qrUrl = qrField.value.trim();
      t = setTimeout(() => {
        if (state.qr) renderCanvas();
        else saveEdits();
      }, 250);
    });
    qrField.addEventListener("change", () => {
      if (!qrField.value.trim()) {
        BRAND.qrUrl = "https://maps.app.goo.gl/Wo3iYXSmp9XaVnyAA";
        qrField.value = BRAND.qrUrl;
        renderCanvas();
      }
    });
  }

  syncFoldAll();
  window.afterSync();
})();
