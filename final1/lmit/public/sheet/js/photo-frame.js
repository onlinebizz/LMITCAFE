/* Non-destructive framing. The same numeric settings drive preview and print. */
const photoFrameDefaults = { fit: "default", turn: 0, zoom: 100, x: 0, y: 0 };
const photoFrameLimit = (value, min, max, fallback) =>
  Number.isFinite(Number(value)) ? Math.max(min, Math.min(max, Math.round(Number(value)))) : fallback;

function normalizePhotoFrame(edit) {
  return {
    fit: ["whole", "fill"].includes(edit?.fit) ? edit.fit : "default",
    turn: ((Math.round(photoFrameLimit(edit?.turn, -360, 360, 0) / 90) % 4) + 4) % 4 * 90,
    zoom: photoFrameLimit(edit?.zoom, 100, 250, 100),
    x: photoFrameLimit(edit?.x, -50, 50, 0),
    y: photoFrameLimit(edit?.y, -50, 50, 0)
  };
}

const photoFrameChanged = (value) => Object.keys(photoFrameDefaults).some((key) => value[key] !== photoFrameDefaults[key]);
const photoFrameVars = (edit) => ({
  "--photo-turn": `${edit.turn}deg`, "--photo-zoom": edit.zoom / 100,
  "--photo-x": `${edit.x}%`, "--photo-y": `${edit.y}%`
});
const photoFrameEditButton = '<button class="photo-frame__button" type="button">Edit photo in frame</button>';

function photoFrameAttrs(edit) {
  const value = normalizePhotoFrame(edit);
  if (!photoFrameChanged(value)) return "";
  const css = Object.entries(photoFrameVars(value)).map(([key, v]) => `${key}:${v}`).join(";");
  return ` data-photo-edit="${value.fit}"${value.turn % 180 ? " data-photo-quarter" : ""} data-css="${css}"`;
}

function openPhotoFrame(frame) {
  const image = frame?.querySelector("img");
  const [ci, ii] = frame?.dataset.photoItem?.split(":").map(Number) || [];
  const item = CATEGORIES[ci]?.items[ii];
  const dialog = byId("photoFrameDialog");
  if (!image || !item || dialog.open) return;
  const heritage = Boolean(frame.closest(".hp"));
  const title = item.en || item.ar;
  const target = frame.dataset.photoItem;
  const preview = byId("photoFramePreview");
  const controls = dialog.querySelector("form");
  const previewFrame = frame.cloneNode(true);
  previewFrame.querySelector("button")?.remove();
  delete previewFrame.dataset.photoItem;
  delete previewFrame.dataset.css;
  previewFrame.classList.add("photo-frame__sample");
  previewFrame.classList.remove("s-duo-photo");
  const computed = getComputedStyle(frame);
  const ratio = frame.offsetWidth / frame.offsetHeight;
  previewFrame.style.setProperty("--sample-ratio", Number.isFinite(ratio) && ratio > 0 ? ratio : 1.5);
  previewFrame.style.setProperty("--sample-height", `${Math.min(215, 340 / (ratio || 1.5))}px`);
  previewFrame.style.backgroundColor = computed.backgroundColor;
  previewFrame.style.borderRadius = computed.borderRadius;
  previewFrame.style.setProperty("--photo-object", getComputedStyle(image).getPropertyValue("--photo-object").trim() || "contain");
  previewFrame.style.setProperty("--photo-align", getComputedStyle(image).getPropertyValue("--photo-align").trim() || "center");
  preview.className = `photo-frame__preview${heritage ? ` ${Array.from(frame.parentElement.classList).find((c) => c.startsWith("ph--")) || ""}` : ""}`;
  preview.replaceChildren(previewFrame);
  byId("photoFrameProduct").textContent = title;
  let value = normalizePhotoFrame(heritage ? window.heritagePhotoInfo?.(item, ii)?.frame : item.sheetPhotoFrame);
  const writePreview = () => {
    for (const k of ["fit", "zoom", "x", "y"]) controls.elements[k].value = value[k];
    for (const k of ["zoom", "x", "y"]) byId(`photoFrame-${k}`).value = `${value[k]}%`;
    byId("photoFrameAngle").value = `${value.turn}°`;
    if (photoFrameChanged(value)) previewFrame.dataset.photoEdit = value.fit;
    else delete previewFrame.dataset.photoEdit;
    previewFrame.toggleAttribute("data-photo-quarter", Boolean(value.turn % 180));
    for (const [key, v] of Object.entries(photoFrameVars(value))) previewFrame.style.setProperty(key, v);
  };
  writePreview();
  controls.oninput = (event) => {
    const k = event.target.name;
    if (!["fit", "zoom", "x", "y"].includes(k)) return;
    value = normalizePhotoFrame({ ...value, [k]: event.target.value });
    writePreview();
  };
  controls.onclick = (event) => {
    const action = event.target.closest("[data-photo-action]")?.dataset.photoAction;
    if (action === "left" || action === "right") {
      value = normalizePhotoFrame({ ...value, turn: value.turn + (action === "left" ? -90 : 90) });
      writePreview();
    } else if (action === "reset") {
      value = { ...photoFrameDefaults };
      writePreview();
    } else if (action === "replace") {
      window.pickItemPhoto?.(item, () => {
        dialog.close();
        refreshContent();
        saveEdits(true);
      }, heritage ? ii : null);
    }
  };
  controls.onsubmit = (event) => {
    event.preventDefault();
    dialog.close();
    if (event.submitter?.value !== "apply") return;
    saveEdits(true);
    const saved = photoFrameChanged(value) ? value : null;
    if (heritage) window.setHeritagePhotoFrame?.(item, ii, saved);
    else if (saved) item.sheetPhotoFrame = saved;
    else delete item.sheetPhotoFrame;
    refreshContent();
    saveEdits(true);
    byId("canvas").querySelector(`[data-photo-item="${target}"] button`)?.focus({ preventScroll: true });
    toast("Photo frame updated.");
  };
  closeBar();
  dialog.showModal();
}
