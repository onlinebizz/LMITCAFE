import { start } from './shell.js';
import { displayGallery, displayNav, signMarkup } from './display-view.js';
import { openCounterDetail, counterDetailMarkup } from './counter-detail.js';

const lang = document.documentElement.lang;
const boot = JSON.parse(document.getElementById('boot').textContent);
// A pointer tap must not leave a lingering focus frame on the tapped control.
// The brass outline returns as soon as a keyboard is used again.
const markPointerUse = () => document.documentElement.classList.add('using-pointer');
document.addEventListener('pointerdown', markPointerUse, { capture: true, passive: true });
document.addEventListener('mousedown', markPointerUse, { capture: true, passive: true });
document.addEventListener('keydown', () => document.documentElement.classList.remove('using-pointer'), { capture: true });
let categories = boot.categories || [];
let screenSettings = boot.site?.screen || {};
const panel = document.getElementById('screen-panel');
const nav = document.getElementById('screen-categories');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let autoEnabled = boot.site?.screen?.auto_scroll === true;
let paused = !autoEnabled || motion.matches;
let active;
let wakeLock;
let lastFrame = 0;
let holdUntil = performance.now() + 8000;
let navFrame = 0;
let remainder = 0;
let detailDialog;

function setPaused(value) {
  paused = !autoEnabled || value;
  holdUntil = performance.now() + 3000;
}
function watchGroups() {
  const top = panel.getBoundingClientRect().top;
  const visible = [...panel.querySelectorAll('.screen-group')].find((group) =>
    group.getBoundingClientRect().bottom > top + Math.min(100, panel.clientHeight / 3));
  if (!visible || visible.dataset.category === active) return;
  active = visible.dataset.category;
  for (const button of nav.querySelectorAll('button')) {
    if (button.dataset.screenCategory === active) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
}
// Observe actual scroll positions, including the final fractional pixel of a
// smooth scroll. Intersection thresholds can miss a nearly-out-of-view group.
panel.addEventListener('scroll', () => {
  if (navFrame) return;
  navFrame = requestAnimationFrame(() => { navFrame = 0; watchGroups(); });
}, { passive: true });
window.addEventListener('resize', watchGroups);
nav.addEventListener('click', (event) => {
  const button = event.target.closest('[data-screen-category]');
  if (!button) return;
  setPaused(true);
  const group = document.getElementById(`screen-cat-${button.dataset.screenCategory}`);
  if (group) panel.scrollTo({ top: panel.scrollTop + group.getBoundingClientRect().top - panel.getBoundingClientRect().top, behavior: motion.matches ? 'instant' : 'smooth' });
});
for (const type of ['wheel', 'touchstart', 'pointerdown']) panel.addEventListener(type, () => setPaused(true), { passive: true });
panel.addEventListener('click', (event) => {
  const button = event.target.closest('[data-screen-product]');
  if (!button || detailDialog?.open) return;
  const id = Number(button.dataset.screenProduct);
  const product = categories.flatMap((category) => category.products || []).find((item) => item.id === id);
  if (!product) return;
  setPaused(true);
  const scrollTop = panel.scrollTop;
  detailDialog = openCounterDetail(product, lang, () => {
    detailDialog = null;
    panel.scrollTop = scrollTop;
    (panel.querySelector(`[data-screen-product="${id}"]`) || panel).focus({ preventScroll: true });
  });
});
panel.addEventListener('keydown', (event) => {
  if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) setPaused(true);
});
motion.addEventListener('change', () => { if (motion.matches) setPaused(true); });
async function keepAwake() {
  try {
    if ('wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    }
  } catch { /* Unsupported or power-saving mode. */ }
}
// Kiosk lock. Entering fullscreen never asks for anything. Once the screen is
// in kiosk mode, leaving fullscreen or switching language needs the PIN, and an
// unexpected exit (Esc, a swipe) shows the PIN pad until staff unlock it.
const KIOSK_KEY = 'lmit-screen-kiosk';
const fsButton = document.getElementById('screen-fullscreen');
const T = lang === 'ar'
  ? { enter: 'ملء الشاشة', exit: 'إنهاء ملء الشاشة', title: 'أدخل رمز الموظف', hint: 'هذه الشاشة مقفلة لعرض القائمة.', wrong: 'الرمز غير صحيح. حاول مرة أخرى.', back: 'العودة إلى ملء الشاشة', cancel: 'إلغاء', del: 'حذف', digits: 'أرقام الرمز' }
  : { enter: 'Fullscreen', exit: 'Exit fullscreen', title: 'Enter staff PIN', hint: 'This screen is locked to show the menu.', wrong: 'Incorrect PIN. Try again.', back: 'Back to fullscreen', cancel: 'Cancel', del: 'Delete', digits: 'PIN digits' };
let kiosk = false;
try { kiosk = localStorage.getItem(KIOSK_KEY) === '1'; } catch { /* private mode */ }
let pinDialog;
const setKiosk = (value) => {
  kiosk = value;
  try { if (value) localStorage.setItem(KIOSK_KEY, '1'); else localStorage.removeItem(KIOSK_KEY); } catch { /* private mode */ }
};
async function hashPin(pin) {
  const data = new TextEncoder().encode(`lmit-screen:${pin}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function enterFullscreen() {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
  } catch { /* Browser kiosk mode is also supported. */ }
  setKiosk(true);
  await keepAwake();
}
// Resolves true once the right PIN is entered, false when cancelled.
function askPin({ locked = false } = {}) {
  if (pinDialog?.open) return Promise.resolve(false);
  return new Promise((resolve) => {
    let code = '';
    let done = false;
    const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" class="pin-key" data-pin-key="${n}">${n}</button>`).join('');
    pinDialog = document.createElement('dialog');
    pinDialog.className = 'screen-pin';
    pinDialog.setAttribute('aria-labelledby', 'screen-pin-title');
    pinDialog.innerHTML = `<div class="pin-inner">
      <img class="pin-mark" src="/brand/logo-mark-cream.png" alt="" width="252" height="416">
      <h2 id="screen-pin-title">${T.title}</h2>
      <p class="pin-hint">${T.hint}</p>
      <div class="pin-dots" role="status" aria-label="${T.digits}" dir="ltr"><span></span><span></span><span></span><span></span></div>
      <p class="pin-error" aria-live="assertive"></p>
      <div class="pin-pad" dir="ltr">${keys}<span></span><button type="button" class="pin-key" data-pin-key="0">0</button><button type="button" class="pin-key pin-del" data-pin-del aria-label="${T.del}">⌫</button></div>
      <button type="button" class="pin-leave" data-pin-cancel>${locked ? T.back : T.cancel}</button>
    </div>`;
    document.body.append(pinDialog);
    const dots = pinDialog.querySelector('.pin-dots');
    const error = pinDialog.querySelector('.pin-error');
    const draw = () => {
      const length = Math.max(4, code.length);
      dots.innerHTML = Array.from({ length }, (_, i) => `<span${i < code.length ? ' class="is-on"' : ''}></span>`).join('');
    };
    const finish = (ok) => {
      if (done) return;
      done = true;
      pinDialog.close();
      pinDialog.remove();
      pinDialog = null;
      resolve(ok);
    };
    const check = async () => {
      const expected = boot.site?.screen?.pin_hash;
      if (expected && await hashPin(code) === expected) return finish(true);
      if (code.length < 8 && (!expected || code.length < 4)) return;
      if (code.length >= 4) {
        const tries = code;
        setTimeout(() => {
          if (code !== tries) return;
          error.textContent = T.wrong;
          dots.classList.remove('is-wrong'); void dots.offsetWidth; dots.classList.add('is-wrong');
          code = ''; draw();
        }, code.length >= 8 ? 0 : 900);
      }
    };
    const press = (key) => {
      error.textContent = '';
      if (key === 'del') code = code.slice(0, -1);
      else if (code.length < 8) code += key;
      draw();
      check();
    };
    pinDialog.addEventListener('click', (event) => {
      const key = event.target.closest('[data-pin-key]');
      if (key) return press(key.dataset.pinKey);
      if (event.target.closest('[data-pin-del]')) return press('del');
      if (event.target.closest('[data-pin-cancel]')) {
        if (locked) { enterFullscreen(); finish(false); } else finish(false);
      }
    });
    pinDialog.addEventListener('keydown', (event) => {
      if (/^\d$/.test(event.key)) { event.preventDefault(); press(event.key); }
      else if (event.key === 'Backspace') { event.preventDefault(); press('del'); }
    });
    // Esc must not dismiss a locked pad.
    pinDialog.addEventListener('cancel', (event) => { event.preventDefault(); if (!locked) finish(false); });
    draw();
    pinDialog.showModal();
    pinDialog.querySelector('[data-pin-key="1"]').focus({ preventScroll: true });
  });
}
async function unlock() {
  const ok = await askPin();
  if (!ok) return false;
  setKiosk(false);
  return true;
}
fsButton.addEventListener('click', async () => {
  if (!document.fullscreenElement && !kiosk) return enterFullscreen();
  if (await unlock()) {
    try { if (document.fullscreenElement) await document.exitFullscreen(); } catch { /* already out */ }
    updateFsLabel();
  }
});
document.querySelector('.screen-language')?.addEventListener('click', async (event) => {
  if (!kiosk) return;
  event.preventDefault();
  const href = event.currentTarget.href;
  if (await unlock()) location.href = href;
});
function updateFsLabel() { fsButton.textContent = document.fullscreenElement || kiosk ? T.exit : T.enter; }
async function guard() {
  updateFsLabel();
  if (!kiosk || document.fullscreenElement || pinDialog?.open) return;
  // Fullscreen was left without the PIN: keep the menu covered until staff unlock.
  const ok = await askPin({ locked: true });
  if (ok) setKiosk(false);
  updateFsLabel();
}
document.addEventListener('fullscreenchange', guard);
document.addEventListener('visibilitychange', () => {
  lastFrame = 0;
  if (!document.hidden && document.fullscreenElement) keepAwake();
});
function animate(time) {
  const delta = lastFrame ? Math.min(time - lastFrame, 100) : 0;
  lastFrame = time;
  if (!paused && !document.hidden && time > holdUntil && panel.scrollHeight > panel.clientHeight) {
    if (panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 2) {
      panel.scrollTop = 0;
      holdUntil = time + 8000;
    } else {
      remainder += delta * .024;
      const pixels = Math.floor(remainder);
      panel.scrollTop += pixels;
      remainder -= pixels;
    }
  }
  requestAnimationFrame(animate);
}
setPaused(paused);
holdUntil = performance.now() + 8000;
watchGroups();
requestAnimationFrame(animate);
guard();
start((data) => {
  const oldTop = panel.scrollTop;
  categories = data.cats;
  const enabled = data.site.screen?.auto_scroll === true;
  if (enabled !== autoEnabled) {
    autoEnabled = enabled;
    setPaused(!enabled || motion.matches);
  }
  boot.site = data.site;
  screenSettings = data.site.screen || {};
  panel.innerHTML = displayGallery(categories, lang, screenSettings);
  const sign = document.querySelector('.screen-sign');
  const nextSign = signMarkup(screenSettings, lang);
  if (sign && sign.dataset.markup !== nextSign) { sign.innerHTML = nextSign; sign.dataset.markup = nextSign; }
  nav.innerHTML = displayNav(categories, Number(active), lang);
  panel.scrollTop = oldTop;
  watchGroups();
  if (detailDialog?.open) {
    const product = categories.flatMap((category) => category.products || []).find((item) => item.id === Number(detailDialog.dataset.product));
    if (!product) detailDialog.close();
    else {
      detailDialog.innerHTML = counterDetailMarkup(product, lang);
      detailDialog.querySelector('[data-detail-back]').focus({ preventScroll: true });
    }
  }
});
