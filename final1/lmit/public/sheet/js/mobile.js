/* Phone and small tablet layout.
   Below 980px the studio shows one view at a time: Edit (the panel) or
   Preview (the sheet), switched from a bar fixed to the bottom of the screen.
   On wider screens this file does nothing visible; the CSS only applies the
   switch inside the narrow media query. */
(function () {
  "use strict";
  const nav = document.getElementById("mview");
  if (!nav) return;
  const narrow = window.matchMedia("(max-width: 980px)");
  const buttons = [...nav.querySelectorAll("[data-mview]")];
  const dot = nav.querySelector(".mview__dot");
  let view = "preview";
  // Remember where each view was scrolled to, so switching back is painless.
  const scrollAt = { edit: 0, preview: 0 };

  function setView(next, opts) {
    const o = opts || {};
    if (next === view && document.body.dataset.mview === next) return;
    if (narrow.matches) scrollAt[view] = window.scrollY;
    view = next;
    document.body.dataset.mview = next;
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mview === next)));
    if (next === "preview") {
      if (dot) dot.classList.remove("is-on");
      // the sheet was hidden, so measure the fit again now it has a width
      if (typeof applyZoom === "function") applyZoom();
    } else if (typeof closeBar === "function") {
      closeBar();
    }
    if (narrow.matches && !o.keepScroll) window.scrollTo(0, scrollAt[next] || 0);
  }
  window.setMobileView = setView;

  nav.addEventListener("click", (e) => {
    const b = e.target.closest("[data-mview]");
    if (b) setView(b.dataset.mview);
  });

  // "More options" in the edit bar and the Go to strip open the panel.
  const goTo = window.goToFold;
  if (typeof goTo === "function") {
    window.goToFold = function (...args) {
      if (narrow.matches && view !== "edit") setView("edit", { keepScroll: true });
      return goTo(...args);
    };
  }

  // Editing on the sheet always happens in Preview.
  const open = window.openBar;
  if (typeof open === "function") {
    window.openBar = function () {
      if (narrow.matches && view !== "preview") setView("preview", { keepScroll: true });
      return open.apply(this, arguments);
    };
  }

  // A change made in Edit lights a dot on Preview, so it is clear the sheet moved.
  const after = window.afterRender;
  window.afterRender = function () {
    if (narrow.matches && view === "edit" && dot) dot.classList.add("is-on");
    if (typeof after === "function") return after.apply(this, arguments);
  };

  // On a phone the edit bar sits at the bottom of the screen. Keep the thing
  // being edited in sight above it.
  const bar = document.getElementById("qbar");
  if (bar && "MutationObserver" in window) {
    new MutationObserver(() => {
      if (!narrow.matches || bar.hidden) return;
      const picked = document.querySelector("#canvas .is-picked");
      if (!picked) return;
      requestAnimationFrame(() => {
        const r = picked.getBoundingClientRect();
        const limit = bar.getBoundingClientRect().top - 12;
        if (r.bottom > limit) window.scrollBy({ top: r.bottom - limit, behavior: "smooth" });
        else if (r.top < 8) window.scrollBy({ top: r.top - 60, behavior: "smooth" });
      });
    }).observe(bar, { attributes: true, attributeFilter: ["hidden"] });
  }

  narrow.addEventListener("change", () => {
    if (typeof applyZoom === "function") applyZoom();
  });
  setView("preview", { keepScroll: true });
})();
