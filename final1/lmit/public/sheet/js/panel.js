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
    setTimeout(() => {
      syncFoldAll();
      if (finder.value) runFind();
    }, 0);
  }));

  /* ---------- finder ---------- */

  // extra words people reach for, keyed by the group title
  const ALSO = {
    "Smart edits": "automatic auto fit page copy borrow match style",
    "Draft checks": "audit proofread fix missing translation price description cleanup whitespace smart",
    "Quick edits": "one click fit page bigger smaller swap ink surprise reset colours font pair round sort",
    "Ready made designs": "template preset style theme",
    "Saved templates": "my designs save saved keep favourite",
    "Paper size": "size a4 a5 phone print",
    "Paper colour": "background colour color paper board dark light",
    "Accent colour": "color highlight brass rose navy teal olive plum",
    "Accent on titles and prices": "tint colour color",
    "Paper texture": "pattern linen dots grid background",
    "Faint logo behind the menu": "watermark mark logo background",
    "Hot drinks in white and grey": "card hot box",
    "English font": "english latin typeface type font",
    "Arabic font": "typeface type font arabic",
    "Text size": "text size bigger smaller",
    "Arabic size": "text size bigger smaller",
    "Columns on A4": "column two three",
    "Category placement": "flow stack follow",
    "Space between items": "spacing space compact airy tight",
    "Masthead layout": "header top centre center logo banner band strip",
    "Logo size": "logo small large",
    "Page border": "frame border corners line double",
    Language: "english arabic both",
    "Leading language": "order first rtl arabic",
    "Second language": "beside below line",
    "Category title style": "heading title band box ornament caps number numbered panel card",
    "Item name case": "name case capitals uppercase caps",
    "Price style": "price chip pill tag badge solid outline",
    "Lines between columns": "column rule divider line vertical separator",
    Currency: "riyal sar currency price",
    "Hairlines under titles": "rules lines divider",
    "Dot leaders to the price": "dots leaders lines",
    "Number the items": "numbers numbering",
    "Space between categories": "gap spacing category section space between",
    "Line colour": "rule hairline line colour color accent",
    "Category title size": "heading title size bigger smaller",
    "Item name weight": "bold heavy weight name",
    "Price weight": "bold heavy weight price",
    "Menu and place lines": "kicker menu place location address top header hide",
    "Foot of the page": "address location instagram tiktok social footer",
    "QR code": "qr scan link code map maps location google website logo dots caption",
    "Opening hours": "hours open close time timing",
    "Today's pick": "special feature highlight offer promotion pick banner",
    "Brew features": "coffee v60 pour over espresso coffee beans feature callout illustration",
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
    return [...panel.querySelectorAll(".group")].filter((g) => !g.closest("[hidden]") &&
      !(document.body.classList.contains("hs-on") && g.closest(".hs-dim, .hs-sheet-only")) &&
      words.every((w) => {
        const title = g.querySelector(".group__title")?.textContent.trim() || "";
        return `${g.dataset.find} ${ALSO[title] || ""} ${g.textContent}`.toLowerCase().includes(w);
      }));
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
    panel.querySelectorAll(".group").forEach((g) => {
      const visible = hit.has(g) || [...hit].some((match) => g.contains(match));
      g.classList.toggle("is-filtered", !visible);
      if (visible && g.matches("details.compact-tools")) g.open = true;
    });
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
    colour: () => join(seg("ground"), seg("accent"), on(state.tint, "Accent titles"), on(state.watermark, "Watermark")),
    type: () => join(`${seg("latin")} with ${seg("arfont")}`, `Text ${seg("scale")}`, state.itemTypeSize !== "standard" && `${seg("itemTypeSize")} names`),
    layout: () =>
      join(usesPhotoPages() ? join(SCOPE_LABEL[activeScope()], state.paper === "a4" ? `A4 ${seg("duoOrientation")}` : seg("paper"), activeScope() === "desserts" && seg("dessertLayout")) : seg("paper"), !usesPhotoPages() && state.paper === "a4" && `${state.cols} columns`, seg("density"), state.frame !== "none" && `${seg("frame")} border`, state.texture !== "none" && seg("texture")),
    head: () => join(seg("head"), `Logo ${seg("logo").toLowerCase()}`, !state.kicker && "No menu lines"),
    cats: () => join(seg("catStyle"), state.titleSize !== "m" && `${seg("titleSize")} titles`, state.nameCase === "caps" && "Capital names", state.nameWeight === "bold" && "Bold names", on(state.numbers, "Numbered")),
    lang: () => join(seg("lang"), state.lang === "both" && seg("lead")),
    detail: () =>
      join(seg("price"), state.chip !== "none" && seg("chip"), state.priceWeight === "bold" && "Bold", state.priceSize && state.priceSize !== "standard" && `${seg("priceSize")} prices`, state.rules === "none" ? "No rules" : state.ruleTone === "accent" && "Accent lines", on(state.leaders, "Leaders"), on(state.colRule, "Column lines")),
    menu: () => {
      const cats = CATEGORIES.filter(inActiveSection);
      return join(`${cats.length} categories`, `${cats.reduce((n, c) => n + c.items.length, 0)} items`);
    },
    words: () => join(on(state.tagline, "Tagline"), on(state.feature || (activeScope() === "desserts" && state.dessertFeature), "Today's pick"), on(state.noteOn, "Note")) || "All off",
    foot: () => join(on(state.showPlace, "Address"), on(state.showHours, "Hours"), on(state.socialIG, "Instagram"), on(state.socialTT, "TikTok"), on(boolValue("qr"), "QR")) || "Foot off"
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
    if (finder.value) runFind();
    renderJump();
  };

  /* ---------- QR code address ---------- */

  if (qrField) {
    let t = null;
    qrField.addEventListener("input", () => {
      clearTimeout(t);
      BRAND.qrUrl = qrField.value.trim();
      t = setTimeout(() => {
        if (boolValue("qr")) renderCanvas();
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

  /* ---------- where to go: a Go to strip and jump links ---------- */

  const jump = byId("jump");
  const scroller = document.querySelector(".panel");

  function goToFold(id, targetId) {
    const f = document.querySelector(`.fold[data-fold="${id}"]`);
    if (!f) return;
    const panel = f.closest(".tabpanel");
    if (!panel.classList.contains("is-active")) document.querySelector(`.tab[data-tab="${panel.dataset.panel}"]`).click();
    if (finder.value) {
      finder.value = "";
      clearFind();
    }
    f.open = true;
    saveFolds();
    const pinned = document.querySelector(".panel__nav").offsetHeight;
    const target = byId(targetId) || f;
    if (target.matches("details")) target.open = true;
    // On a phone the panel is part of the page, so the window scrolls instead.
    if (scroller.scrollHeight > scroller.clientHeight + 1) {
      const top = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - pinned - 4;
      scroller.scrollTo({ top, behavior: "smooth" });
    } else {
      window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - pinned - 4, behavior: "smooth" });
    }
    f.classList.remove("is-flash");
    void f.offsetWidth;
    f.classList.add("is-flash");
    const heading = target === f ? f.querySelector(".fold__sum") : target.querySelector("h2, summary");
    if (heading && target !== f) heading.tabIndex = -1;
    heading?.focus({ preventScroll: true });
  }
  window.goToFold = goToFold;

  function renderJump() {
    if (!jump) return;
    const key = `${activePanel().dataset.panel}:${document.body.classList.contains("hs-on")}`;
    if (jump.dataset.mode === key) return;
    jump.dataset.mode = key;
    const nav = activePanel().dataset.panel === "content"
      ? [["Menu content", ["menu", "words"]], ["Contact & QR", ["foot"]]]
      : document.body.classList.contains("hs-on")
        ? [["Templates", ["start", "heritage"]], ["Customize Heritage", ["heritage-look", "heritage-pictures"]]]
        : [["Templates", ["start", "heritage"]], ["Page design", ["layout", "head", "cats", "detail"]],
          ["Colour, fonts & languages", ["colour", "type", "lang"]]];
    const names = { foot: "Footer & QR", menu: "Items, prices & categories", words: "Titles, notes & features", head: "Header & logo", cats: "Category titles", "heritage-pictures": "Heritage photos & backgrounds" };
    jump.innerHTML = `<label class="jump__k" for="toolCategory">Jump to a section</label><select id="toolCategory" class="finder__input">
      <option value="">Choose a section…</option>${nav.map(([name, ids]) =>
        `<optgroup label="${esc(name)}">${ids.map((id) => {
          const fold = folds.find((f) => f.dataset.fold === id);
          return `<option value="${id}">${esc(names[id] || fold.dataset.short)}</option>`;
        }).join("")}</optgroup>`).join("")}</select>`;
  }
  if (jump) {
    jump.addEventListener("change", (e) => {
      if (e.target.id !== "toolCategory" || !e.target.value) return;
      const value = e.target.value;
      e.target.value = "";
      goToFold(value);
    });
    // the tab switch itself runs after this listener, so redraw on the next tick
    document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => setTimeout(renderJump, 0)));
    renderJump();
  }
  document.querySelectorAll("[data-goto]").forEach((b) => b.addEventListener("click", () => window.goToFold(b.dataset.goto, b.dataset.goTarget)));
  const menus = [...document.querySelectorAll(".bar-menu")];
  document.addEventListener("click", (e) => {
    menus.forEach((menu) => {
      if (e.target.closest(".bar-menu") !== menu || e.target.closest(".bar-menu__list")) menu.open = false;
    });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    menus.filter((menu) => menu.open).forEach((menu) => {
      menu.open = false;
      menu.querySelector("summary").focus();
    });
  });

  syncFoldAll();
  window.afterSync();
})();
