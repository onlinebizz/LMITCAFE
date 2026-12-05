// Shared server/browser markup for the customer-facing counter display.
import { esc, names, imgHtml, priceHtml } from './view.js';
import { RATE_QR_SVG, MENU_AR_QR_SVG, MENU_EN_QR_SVG } from './screen-qr.js';

// Desserts stay photo-led. Every other category is treated as a drink menu.
const PHOTO_LED = /dessert|sweet|cake|bakery|pastr|حلو|كيك/i;
export const isPhotoCategory = (category) =>
  PHOTO_LED.test(`${category.slug || ''} ${category.name_en || ''} ${category.name_ar || ''}`);

const soldOut = (lang) => `<span class="screen-sold-out">${lang === 'ar' ? 'غير متوفر' : 'Sold out'}</span>`;
const secondary = (n, cls) => (n.s ? `<span class="${cls}" lang="${n.sl}" dir="${n.sl === 'ar' ? 'rtl' : 'ltr'}">${esc(n.s)}</span>` : '');
const label = (pn, lang) => esc(lang === 'ar' ? `عرض تفاصيل ${pn.p}` : `View details for ${pn.p}`);

export function displayNav(categories, active, lang) {
  return categories.filter((category) => category.products?.length).map((category) =>
    `<button type="button" class="screen-category" data-screen-category="${category.id}"${category.id === active ? ' aria-current="true"' : ''}>${esc(names(category, lang).p)}</button>`).join('');
}

// Photo card. Only rendered for products that really have a photo, inside a
// fixed frame so a tall or wide image can never push its neighbours around.
function card(product, lang) {
  const pn = names(product, lang);
  return `<article class="screen-card${product.available ? '' : ' is-sold-out'}">
    <button type="button" class="screen-product" data-screen-product="${product.id}" aria-haspopup="dialog" aria-label="${label(pn, lang)}">
      <span class="screen-photo">${imgHtml(product.image, { lang, sizes: '(min-width:1600px) 450px, (min-width:760px) 350px, 48vw' })}</span>
      <span class="screen-card-body"><span class="screen-card-names"><span class="screen-product-name" role="heading" aria-level="2">${esc(pn.p)}</span>${secondary(pn, 'screen-product-secondary')}</span>${priceHtml(product.price, lang)}${product.available ? '' : soldOut(lang)}</span>
    </button>
  </article>`;
}

// Name-only menu row: name, translation underneath, dotted leader, price.
function row(product, lang) {
  const pn = names(product, lang);
  return `<li class="screen-row${product.available ? '' : ' is-sold-out'}">
    <button type="button" class="screen-row-button" data-screen-product="${product.id}" aria-haspopup="dialog" aria-label="${label(pn, lang)}">
      <span class="screen-row-names"><span class="screen-row-name" role="heading" aria-level="2">${esc(pn.p)}</span>${secondary(pn, 'screen-row-secondary')}</span>
      <span class="screen-row-leader" aria-hidden="true"></span>
      <span class="screen-row-end">${priceHtml(product.price, lang)}${product.available ? '' : soldOut(lang)}</span>
    </button>
  </li>`;
}

export const SCREEN_DESIGNS = ['menu', 'classic'];

// Previous photo-grid design, kept as a backup the owner can switch back to.
function classicGallery(categories, lang) {
  const groups = categories.filter((category) => category.products?.length);
  if (!groups.length) return `<div class="screen-empty">${lang === 'ar' ? 'القائمة تحت التحديث. أهلاً بكم في لميت.' : 'Our menu is being updated. Welcome to LMIT.'}</div>`;
  return groups.map((category) => {
    const n = names(category, lang);
    return `<section class="screen-group" id="screen-cat-${category.id}" data-category="${category.id}" aria-labelledby="screen-heading-${category.id}">
      <header class="screen-title"><h1 id="screen-heading-${category.id}">${esc(n.p)}</h1>${n.s ? `<p lang="${n.sl}" dir="${n.sl === 'ar' ? 'rtl' : 'ltr'}">${esc(n.s)}</p>` : ''}</header>
      <div class="screen-grid">${category.products.map((product) => {
        const pn = names(product, lang);
        return `<article class="screen-card${product.available ? '' : ' is-sold-out'}">
          <button type="button" class="screen-product" data-screen-product="${product.id}" aria-haspopup="dialog" aria-label="${esc(lang === 'ar' ? `عرض صورة وتفاصيل ${pn.p}` : `View photo and details for ${pn.p}`)}">
            <span class="screen-photo${product.image ? '' : ' has-no-photo'}">${product.image ? imgHtml(product.image, { lang, sizes: '(min-width:1600px) 450px, (min-width:760px) 350px, 48vw' }) : '<img class="screen-photo-mark" src="/brand/logo-mark-cream.png" alt="" width="80" height="80">'}</span>
            <span class="screen-card-body"><span class="screen-card-names"><span class="screen-product-name" role="heading" aria-level="2">${esc(pn.p)}</span>${pn.s ? `<span class="screen-product-secondary" lang="${pn.sl}" dir="${pn.sl === 'ar' ? 'rtl' : 'ltr'}">${esc(pn.s)}</span>` : ''}</span>${priceHtml(product.price, lang)}${!product.available ? `<span class="screen-sold-out">${lang === 'ar' ? 'غير متوفر' : 'Sold out'}</span>` : ''}</span>
          </button>
        </article>`;
      }).join('')}</div>
    </section>`;
  }).join('');
}

export function displayGallery(categories, lang, screen = {}) {
  if (screen?.design === 'classic') return classicGallery(categories, lang);
  const drinkPhotos = screen?.drink_photos === true;
  const groups = categories.filter((category) => category.products?.length);
  if (!groups.length) return `<div class="screen-empty">${lang === 'ar' ? 'القائمة تحت التحديث. أهلاً بكم في لميت.' : 'Our menu is being updated. Welcome to LMIT.'}</div>`;
  return groups.map((category) => {
    const n = names(category, lang);
    const photos = isPhotoCategory(category) || drinkPhotos;
    const withPhoto = photos ? category.products.filter((product) => product.image) : [];
    const listed = category.products.filter((product) => !withPhoto.includes(product));
    const kind = isPhotoCategory(category) ? 'is-photo-led' : 'is-drinks';
    return `<section class="screen-group ${kind}" id="screen-cat-${category.id}" data-category="${category.id}" aria-labelledby="screen-heading-${category.id}">
      <header class="screen-title"><h1 id="screen-heading-${category.id}">${esc(n.p)}</h1>${n.s ? `<p lang="${n.sl}" dir="${n.sl === 'ar' ? 'rtl' : 'ltr'}">${esc(n.s)}</p>` : ''}</header>
      ${withPhoto.length ? `<div class="screen-grid">${withPhoto.map((product) => card(product, lang)).join('')}</div>` : ''}
      ${listed.length ? `<ul class="screen-list" role="list">${listed.map((product) => row(product, lang)).join('')}</ul>` : ''}
    </section>`;
  }).join('');
}

const QR_TEXT = {
  menu: { ar: 'امسح الرمز لفتح القائمة على جهازك', en: 'Scan to open the menu on your device' },
  rate: { ar: 'امسح الرمز لتقييمنا', en: 'Scan the QR to rate us' },
};
// Sidebar foot: optional QR codes (owner toggles) and the brand line.
export function signMarkup(screen = {}, lang = 'ar') {
  const other = lang === 'ar' ? 'en' : 'ar';
  const codes = [];
  if (screen?.qr_menu !== false) codes.push(['menu', lang === 'ar' ? MENU_AR_QR_SVG : MENU_EN_QR_SVG]);
  if (screen?.qr_rate !== false) codes.push(['rate', RATE_QR_SVG]);
  const qr = codes.map(([key, svg]) => `<figure class="screen-qr" data-qr="${key}">${svg}<figcaption><span class="screen-qr-title">${QR_TEXT[key][lang]}</span><span class="screen-qr-sub" lang="${other}" dir="${other === 'ar' ? 'rtl' : 'ltr'}">${QR_TEXT[key][other]}</span></figcaption></figure>`).join('');
  return `${qr ? `<div class="screen-qrs" data-count="${codes.length}">${qr}</div>` : ''}
        <p class="screen-brand-line" lang="en" dir="ltr"><span>Good coffee,</span><span>better days.</span></p>`;
}

export function renderScreen(site, categories, lang) {
  const otherLang = lang === 'ar' ? 'en' : 'ar';
  const first = categories.find((category) => category.products?.length);
  return `<div class="counter-screen">
    <header class="screen-header"><img src="/brand/logo-lockup-cream.png" width="240" height="97" alt="LMIT"><a class="screen-language" href="${otherLang === 'ar' ? '/screen' : '/en/screen'}" lang="${otherLang}" dir="${otherLang === 'ar' ? 'rtl' : 'ltr'}">${otherLang === 'en' ? 'English' : 'العربية'}</a></header>
    <div class="screen-layout"><div class="screen-main" id="screen-panel" tabindex="0" role="region" aria-label="${lang === 'ar' ? 'قائمة لميت، مرّر لعرض المنتجات' : 'LMIT menu, scroll to browse products'}">${displayGallery(categories, lang, site?.screen)}</div>
      <aside class="screen-sidebar"><p class="screen-kicker">${lang === 'ar' ? 'قائمتنا' : 'OUR MENU'}</p><nav id="screen-categories" aria-label="${lang === 'ar' ? 'الأقسام' : 'Categories'}">${displayNav(categories, first?.id, lang)}</nav><div class="screen-sign">${signMarkup(site?.screen, lang)}</div></aside></div>
    <footer class="screen-footer"><button type="button" id="screen-fullscreen">${lang === 'ar' ? 'ملء الشاشة' : 'Fullscreen'}</button></footer>
  </div>`;
}
