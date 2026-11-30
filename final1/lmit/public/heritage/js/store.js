/* Storage for the Heritage Studio. Designs, the shortlist and the owner's
   approval live in localStorage. Uploaded pictures can be large, so they live
   in IndexedDB as data URLs (the site's policy allows data: images). */

const KEY = "lmit-heritage-v1";
const DB = "lmit-heritage";

export function loadState() {
  try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; }
}

export function saveState(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}

function db() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("uploads", { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx(mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction("uploads", mode);
    const out = fn(t.objectStore("uploads"));
    t.oncomplete = () => resolve(out && "result" in out ? out.result : undefined);
    t.onerror = () => reject(t.error);
  });
}

export const uploadsAll = () => tx("readonly", (s) => s.getAll());
export const uploadPut = (u) => tx("readwrite", (s) => s.put(u));
export const uploadDelete = (id) => tx("readwrite", (s) => s.delete(id));

/* Read a picked file, keep its transparency, and cap the long side so the
   browser storage stays small. SVG files are kept as they are. */
export function readImage(file, max = 2400) {
  return new Promise((resolve, reject) => {
    if (!/^image\//.test(file.type)) { reject(new Error("not an image")); return; }
    const fr = new FileReader();
    fr.onerror = () => reject(fr.error);
    fr.onload = () => {
      const src = String(fr.result);
      if (file.type === "image/svg+xml") { resolve({ src, w: 0, h: 0 }); return; }
      const img = new Image();
      img.onerror = () => reject(new Error("unreadable image"));
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.round(img.naturalWidth * s), h = Math.round(img.naturalHeight * s);
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        c.getContext("2d").drawImage(img, 0, 0, w, h);
        let out = c.toDataURL("image/webp", 0.9);
        if (!out.startsWith("data:image/webp")) out = c.toDataURL("image/png");
        resolve({ src: out, w, h });
      };
      img.src = src;
    };
    fr.readAsDataURL(file);
  });
}
