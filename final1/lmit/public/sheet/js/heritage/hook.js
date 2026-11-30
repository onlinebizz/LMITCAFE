/* Heritage designs join the sheet's ready made designs. This runs after
   data.js and before app.js, so a heritage design the owner chose last time
   is still recognised when the sheet restores its saved work. It only adds
   entries; the existing presets are left exactly as they are. */

(() => {
  const KEY = "lmit-sheet-heritage-v1";
  let saved = [];
  try {
    saved = JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch (e) {
    saved = [];
  }
  (Array.isArray(saved) ? saved : []).forEach((t) => {
    if (!t || !/^h-[a-z0-9-]+$/.test(String(t.id)) || !t.name || !t.design) return;
    if (PRESETS.some((p) => p.id === t.id)) return;
    PRESETS.push({ id: t.id, name: String(t.name).slice(0, 60), note: String(t.note || "Heritage · two A4 pages").slice(0, 80), look: {}, heritage: t.design, fromConcept: t.fromConcept || null });
  });
  /* The working heritage design. It is not listed with the ready made
     designs; it lives in the Heritage designs section of the panel. */
  PRESETS.push({ id: "heritage", name: "Heritage studio", note: "Heritage, two A4 pages", look: {}, heritage: null, studio: true });
})();
