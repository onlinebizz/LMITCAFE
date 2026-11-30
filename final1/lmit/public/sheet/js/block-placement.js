/* Manual placement is an optional layer over automatic layout. Offsets are in
   unscaled paper pixels, so changing preview zoom doesn't affect print. */
function normalizeBlockPlacement(data) {
  return Object.fromEntries(Object.entries(data && typeof data === "object" ? data : {}).slice(0, 600)
    .filter(([key, v]) => key.length < 240 && Array.isArray(v) && v.length === 2 && v.every(Number.isFinite))
    .map(([key, v]) => [key, v.map((n) => Math.max(-1200, Math.min(1200, Math.round(n))))]));
}

(() => {
  const canvas = document.getElementById("canvas");
  const toggle = document.getElementById("moveBlocks");
  const tools = document.getElementById("placementTools");
  const message = document.getElementById("placementMessage");
  const nudge = [...tools.querySelectorAll("[data-nudge], [data-placement-reset]")];
  const snap = 4;
  let mode = "text", selected = null, drag = null, ignoreClick = false;
  const textSelector = ".s-cat-head, .s-duo-title, .s-name, .s-ar, .st-names, .hd-names, .hd-tag, .it-en, .it-ar, .dc-en, .dc-ar";
  const categorySelector = ".sheet .s-cat[data-ci], .hp .body > .sec, .hp .body--desserts, .sheet[data-duo=desserts] .s-duo-content";
  const occupiedSelector = ".s-cat-head, .s-duo-title, .s-name, .s-ar, .s-price, .s-duo-desc, .s-duo-photo, .s-top, .s-feature, .s-brews, .s-foot, .s-note, .st, .hd-title, .hd-brand, .it-en, .it-ar, .it-pr, .hp-desc, .dc-en, .dc-ar, .dc-pr, .dc-photo, .hp-footer, .brew, .s-qr";
  const mapFor = (page) => page.matches(".hp") ? state.heritage?.blockPlacement || {} : state.blockPlacement || {};
  const categoryKey = (node) => node.dataset.cat || node.dataset.slot || "desserts";
  const onPage = (page, selector) => [...page.querySelectorAll(selector)].filter((n) => n.getClientRects().length && n.offsetWidth && n.offsetHeight);
  const pageList = () => [...canvas.querySelectorAll(".sheet, .hp")];
  const encode = (s) => encodeURIComponent(String(s ?? "")).slice(0, 78);
  const keyForPage = (page) => {
    const kind = page.dataset.page || page.dataset.duo || "full";
    const index = pageList().filter((n) => n.dataset.page === page.dataset.page && n.dataset.duo === page.dataset.duo).indexOf(page);
    return [page.dataset.preset || state.heritage?.concept || "heritage", kind, page.dataset.paper, page.dataset.orientation || "portrait", index].join("|");
  };
  function groups(page, choice) {
    const catMode = choice === "category";
    const found = new Map();
    const count = new Map();
    for (const node of onPage(page, catMode ? categorySelector : textSelector)) {
      const row = node.closest("[data-ci][data-ii]");
      const cat = node.closest(".s-cat, .sec");
      const item = row && CATEGORIES[row.dataset.ci]?.items[row.dataset.ii];
      const category = cat && categoryKey(cat);
      const name = catMode ? categoryKey(node) : (item ? `item:${item.productId ?? `${row.dataset.ci}:${row.dataset.ii}`}` : category || "page");
      const type = catMode ? "category" : node.classList[0];
      const base = `${keyForPage(page)}|${choice}|${encode(name)}|${type}`;
      const index = count.get(base) || 0;
      count.set(base, index + 1);
      const key = catMode ? base : `${base}|${index}`;
      const group = found.get(key) || { key, page, nodes: [], label: catMode ? "Category selected" : "Text selected" };
      group.nodes.push(node);
      found.set(key, group);
    }
    if (catMode) {
      // The dessert heading and its photo grid travel together.
      for (const group of found.values()) {
        if (!group.nodes[0].matches(".body--desserts, .s-duo-content")) continue;
        const title = page.querySelector(".hd-title, .s-duo-title");
        if (title) group.nodes.push(title);
      }
    }
    return [...found.values()];
  }
  const setOffset = (group, [x, y]) => group.nodes.forEach((node) => {
    if (x || y) {
      node.style.translate = `${x}px ${y}px`;
      node.dataset.blockOffset = "";
    } else {
      node.style.removeProperty("translate");
      delete node.dataset.blockOffset;
    }
  });
  const scaleFor = (page) => page.getBoundingClientRect().width / page.offsetWidth || 1;
  const boxes = (el) => [...el.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
  const moveBox = (r, x, y) => ({ left: r.left + x, right: r.right + x, top: r.top + y, bottom: r.bottom + y });
  const overlap = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
    Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

  function fits(group, current, next) {
    const scale = scaleFor(group.page);
    const p = group.page.getBoundingClientRect();
    const inset = 12 * scale;
    const ox = current[0] * scale, oy = current[1] * scale;
    const dx = (next[0] - current[0]) * scale, dy = (next[1] - current[1]) * scale;
    const blocked = onPage(group.page, occupiedSelector)
      .filter((other) => group.nodes.every((node) => other !== node && !node.contains(other) && !other.contains(node)))
      .flatMap(boxes);
    return group.nodes.flatMap(boxes).every((old) => {
      const initial = moveBox(old, -ox, -oy);
      const moved = moveBox(old, dx, dy);
      return moved.left >= Math.min(p.left + inset, initial.left) - 0.5 &&
        moved.right <= Math.max(p.right - inset, initial.right) + 0.5 &&
        moved.top >= Math.min(p.top + inset, initial.top) - 0.5 &&
        moved.bottom <= Math.max(p.bottom - inset, initial.bottom) + 0.5 &&
        blocked.every((b) => overlap(moved, b) <= overlap(initial, b) + scale * scale * 4);
    });
  }

  function updateTools() {
    nudge.forEach((button) => (button.disabled = !selected));
    message.textContent = selected ? `${selected.label}. Drag or use the arrows.` : `Select ${mode === "text" ? "text" : "a category"} on the preview.`;
  }
  function markSelection(group) {
    canvas.querySelectorAll(".is-block-selected").forEach((e) => e.classList.remove("is-block-selected"));
    selected = group || null;
    selected?.nodes.forEach((el) => el.classList.add("is-block-selected"));
    updateTools();
  }
  window.refreshBlockPlacement = function refreshBlockPlacement() {
    if (!canvas.clientWidth || drag) return;
    canvas.querySelectorAll("[data-block-offset]").forEach((node) => setOffset({ nodes: [node] }, [0, 0]));
    const prior = selected?.key;
    let next = null;
    for (const page of pageList()) {
      const place = mapFor(page);
      if (!prior && !Object.keys(place).length) continue;
      for (const group of [...groups(page, "category"), ...groups(page, "text")]) {
        const saved = place[group.key];
        if (saved && fits(group, [0, 0], saved)) setOffset(group, saved);
        if (group.key === prior) next = group;
      }
    }
    if (prior) markSelection(next);
  };
  function saveMove(group, next) {
    if (!Object.hasOwn(mapFor(group.page), group.key) && !next.some(Boolean)) return;
    saveEdits(true);
    const data = { ...mapFor(group.page) };
    if (next.some(Boolean)) data[group.key] = next;
    else delete data[group.key];
    if (group.page.matches(".hp")) state.heritage.blockPlacement = data;
    else state.blockPlacement = data;
    saveEdits(true);
    window.refreshBlockPlacement();
  }
  function selectAt(target) {
    const page = target.closest(".sheet, .hp");
    if (!page) return null;
    return groups(page, mode).find((group) => group.nodes.some((node) => node === target || node.contains(target))) || null;
  }
  function closePlacement() {
    if (drag) {
      setOffset(drag.group, drag.start);
      drag = null;
    }
    markSelection(null);
    tools.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    delete canvas.dataset.placementMode;
  }
  window.closeBlockPlacement = closePlacement;
  document.getElementById("pageOptionsShortcut").addEventListener("click", () => {
    closePlacement();
    if (!heritageDesignOn()) return window.goToFold?.("layout", "pagesToShow");
    window.goToFold?.("heritage-look", "hsG-layout");
    const layout = byId("hsG-layout");
    if (layout?.tagName === "DETAILS") layout.open = true;
  });
  toggle.addEventListener("click", () => {
    if (!tools.hidden) return closePlacement();
    closeBar();
    tools.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    canvas.dataset.placementMode = mode;
    updateTools();
  });
  tools.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.moveKind) {
      mode = b.dataset.moveKind;
      canvas.dataset.placementMode = mode;
      tools.querySelectorAll("[data-move-kind]").forEach((el) => el.setAttribute("aria-pressed", String(el === b)));
      return markSelection(null);
    }
    if (b.hasAttribute("data-placement-reset") && selected) return saveMove(selected, [0, 0]);
    if (!b.dataset.nudge || !selected) return;
    const current = selected.nodes.some((node) => node.hasAttribute("data-block-offset")) ? mapFor(selected.page)[selected.key] : [0, 0];
    const delta = b.dataset.nudge.split(",").map(Number);
    const next = current.map((v, idx) => v + delta[idx] * snap);
    if (fits(selected, current, next)) saveMove(selected, next);
    else message.textContent = "That move would overlap other content or leave the page.";
  });
  canvas.addEventListener("pointerdown", (e) => {
    if (tools.hidden || e.button !== 0 || e.target.closest("button")) return;
    const group = selectAt(e.target);
    if (!group) return;
    markSelection(group);
    const start = group.nodes.some((node) => node.hasAttribute("data-block-offset")) ? mapFor(group.page)[group.key] : [0, 0];
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, group, start, end: start, moved: false };
    canvas.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const z = scaleFor(drag.group.page);
    const round = (v) => Math.round(v / (z * snap)) * snap;
    const next = [drag.start[0] + round(e.clientX - drag.x), drag.start[1] + round(e.clientY - drag.y)];
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return;
    drag.moved = true;
    if (!fits(drag.group, drag.end, next)) {
      message.textContent = "That move would overlap other content or leave the page.";
      return;
    }
    message.textContent = `${drag.group.label}. Release to place it here.`;
    drag.end = next;
    setOffset(drag.group, next);
  });
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const { group, start, end, moved } = drag;
    drag = null;
    setOffset(group, start);
    if (e.type !== "pointercancel" && moved && end.some((v, i) => v !== start[i])) saveMove(group, end);
    ignoreClick = true;
    setTimeout(() => (ignoreClick = false), 0);
    updateTools();
  }
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("click", (e) => {
    if (tools.hidden) return;
    e.stopImmediatePropagation();
    if (!ignoreClick) markSelection(selectAt(e.target));
  }, true);
  document.addEventListener("keydown", (e) => {
    if (!tools.hidden && e.key === "Escape" && !document.getElementById("photoFrameDialog").open) closePlacement();
  });
  document.fonts?.ready.then(() => window.refreshBlockPlacement());
})();
