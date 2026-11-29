/* Content is fixed: the live LMIT catalog plus the two Italiano items the owner specified.
   Prices are in SAR. No product descriptions exist in the catalog, so none are shown. */

const BRAND = {
  name: "LMIT",
  nameAr: "لميت",
  place: "Al Sad, Al Namas",
  placeAr: "السد، النماص",
  menuEn: "Menu",
  menuAr: "القائمة",
  phone: "0590206880",
  qrUrl: "https://maps.app.goo.gl/Wo3iYXSmp9XaVnyAA",
  qrCapEn: "Find us on Google Maps",
  qrCapAr: "موقعنا على خرائط Google",
  hoursEn: "",
  hoursAr: "",
  featEn: "",
  featAr: "",
  brewTitleEn: "Brew bar",
  brewTitleAr: "ركن القهوة",
  v60TitleEn: "V60 Pour Over",
  v60TitleAr: "ترشيح يدوي V60",
  v60NoteEn: "5 coffee selections. Price varies by coffee.",
  v60NoteAr: "٥ محاصيل متوفرة. السعر حسب المحصول.",
  espressoTitleEn: "Espresso",
  espressoTitleAr: "إسبريسو",
  espressoNoteEn: "7 coffee selections. Price varies by coffee.",
  espressoNoteAr: "٧ محاصيل متوفرة. السعر حسب المحصول."
};


/* Contact block used at the foot of every sheet. Handles are editable in the
   studio and stored in this browser only. */
const SOCIAL = {
  instagram: "lmit_cafe",
  tiktok: "lmit_cafe"
};

const TAGLINE = "Light Moments · Inspiration · Taste";

const CATEGORIES = [
  {
    id: "hot",
    en: "Hot Drinks",
    ar: "المشروبات الساخنة",
    items: [
      { en: "Italiano", ar: "إيتاليانو", price: 15 },
      { en: "Italiano with Espresso", ar: "إيتاليانو مع إسبريسو", price: 17, variant: true },
      { en: "Coffee of the Day", ar: "قهوة اليوم", price: 10 },
      { en: "Americano", ar: "أمريكانو", price: 11 },
      { en: "Macchiato", ar: "ميكاتو", price: 12 },
      { en: "Cortado", ar: "كورتادو", price: 13 },
      { en: "Cappuccino", ar: "كابتشينو", price: 14 },
      { en: "Latte", ar: "لاتيه", price: 14 },
      { en: "Flat White", ar: "فلات وايت", price: 15 },
      { en: "Spanish Latte", ar: "سبانش لاتيه", price: 16 },
      { en: "Mocha", ar: "موكا", price: 16 },
      { en: "Pistachio Latte", ar: "بيستاشيو لاتيه", price: 16 },
      { en: "Hot Chocolate", ar: "هوت شوكليت", price: 14 }
    ]
  },
  {
    id: "cold",
    en: "Cold Drinks",
    ar: "المشروبات الباردة",
    items: [
      { en: "Fadha", ar: "فذه", price: 18 },
      { en: "Iced Coffee of the Day", ar: "قهوة اليوم", price: 11 },
      { en: "Iced Americano", ar: "آيس أمريكانو", price: 14 },
      { en: "Iced Latte", ar: "آيس لاتيه", price: 15 },
      { en: "Iced Spanish Latte", ar: "آيس سبانش لاتيه", price: 18 },
      { en: "Iced Pistachio Latte", ar: "آيس بيستاشيو لاتيه", price: 18 },
      { en: "Hibiscus", ar: "كركديه", price: 17 },
      { en: "Matcha", ar: "ماتشا", price: 18 },
      { en: "Matcha Foam", ar: "ماتشا فوم", price: 20 },
      { en: "Affogato Espresso", ar: "أفوقاتو اسبريسو", price: 14 },
      { en: "Affogato Matcha", ar: "أفوقاتو ماتشا", price: 16 },
      { en: "Mojito", ar: "موهيتو", price: 11 },
      { en: "LMIT Mojito", ar: "موهيتو لميت", price: 15 },
      { en: "Alfredo", ar: "الفريدو", price: 14 },
      { en: "Moment Blanc", ar: "مومنت بلانك", price: 21 },
      { en: "Iced Mocha", ar: "آيس موكا", price: 18 },
      { en: "Iced Peach Tea", ar: "آيس تي خوخ", price: 18 }
    ]
  },
  {
    id: "desserts",
    en: "Desserts",
    ar: "الحلويات",
    items: [
      { en: "Fondue Cake", ar: "كيكة الفونديو", price: 19, img: "fondue-cake.webp" },
      { en: "London Cake", ar: "كيكة اللندن", price: 29, img: "london-cake.webp" },
      { en: "Lmit Cake", ar: "كيكة Lmit", price: 32, img: "lmit-cake.webp" },
      { en: "Classic Cookies", ar: "كوكيز كلاسيك", price: 10, img: "cookies.webp" },
      { en: "Double Chocolate Cookies", ar: "كوكيز دبل شوكليت", price: 12, img: "cookies.webp" },
      { en: "Classic Chocolate", ar: "كلاسيك شوكوليت", price: 22, img: "classic-chocolate.webp" },
      { en: "Cheese Madrid", ar: "تشيز مدريد", price: 21, img: "cheese-madrid.webp" },
      { en: "Lemon Tiramisu", ar: "تيراميسو ليمون", price: 21, img: "lemon-tiramisu.webp" },
      { en: "Tiramisu", ar: "تيراميسو", price: 20, img: "tiramisu.webp" },
      { en: "Mango Tiramisu", ar: "تيراميسو مانجو", price: 23, img: "mango-tiramisu.webp" },
      { en: "4 Mini Pecan Bites", ar: "4 ميني بايتس بيكان", price: 15, img: "pecan-bites.webp" },
      { en: "4 Mini Berry Bites", ar: "4 ميني بايتس توت", price: 14, img: "berry-bites.webp" },
      { en: "4 Mini Bites Pomegranate", ar: "4 ميني بايتس رمان", price: 14, img: "pomegranate-bites.webp" }
    ]
  }
];

/* Ready made designs. Each one is a starting set of the same controls the
   Design tab exposes, so anything a template does can be tuned afterwards.
   Keys that a template leaves out fall back to BASE_LOOK. */
const BASE_LOOK = {
  ground: "cream",
  scale: "m",
  density: "std",
  ar: "m",
  latin: "bodoni",
  arfont: "plex",
  price: "symbol",
  rules: "hair",
  cols: "3",
  flow: "column",
  leaders: false,
  head: "split",
  logo: "m",
  frame: "none",
  catStyle: "caps",
  accent: "brass",
  tint: false,
  lead: "en",
  arpos: "below",
  hotMode: true,
  texture: "none",
  watermark: false,
  chip: "none",
  nameCase: "normal",
  colRule: false,
  catGap: "std",
  ruleTone: "soft",
  titleSize: "m",
  nameWeight: "regular",
  priceWeight: "regular",
  kicker: true
};

const PRESETS = [
  { id: "classic", name: "Classic", note: "Three columns, hairline rules", look: {} },
  { id: "price", name: "Price Led", note: "Large prices, ruled rows", look: {} },
  { id: "night", name: "Night", note: "Forest ground, brass rules", look: { ground: "dark", tint: true } },
  {
    id: "leader",
    name: "Dot Leader",
    note: "Dotted lines from name to price",
    look: { leaders: true, head: "center", latin: "marcellus", catStyle: "ornament", rules: "none" }
  },
  {
    id: "pane",
    name: "Window Pane",
    note: "Each category in its own frame",
    look: { catStyle: "box", accent: "forest", tint: true, hotMode: false }
  },
  {
    id: "band",
    name: "Forest Bands",
    note: "Solid green title bands",
    look: { catStyle: "band", latin: "jost", accent: "forest", hotMode: false }
  },
  {
    id: "frame",
    name: "Brass Frame",
    note: "Double border, centred, Amiri",
    look: { frame: "double", head: "center", latin: "marcellus", arfont: "amiri", catStyle: "ornament", tint: true, logo: "l" }
  },
  {
    id: "minimal",
    name: "Minimal White",
    note: "White paper, no rules, Jost",
    look: { ground: "white", latin: "jost", rules: "none", price: "bare", accent: "ink", density: "airy", hotMode: false }
  },
  {
    id: "large",
    name: "Easy Read",
    note: "Two wide columns, large type",
    look: { cols: "2", flow: "stack", scale: "l", ar: "l", leaders: true, rules: "none", catStyle: "band", hotMode: false }
  },
  {
    id: "arabic",
    name: "Arabic First",
    note: "Arabic leads, English beneath",
    look: { lead: "ar", arfont: "amiri", ar: "l", head: "center", catStyle: "ornament", tint: true }
  },
  {
    id: "kraft",
    name: "Kraft",
    note: "Sand paper, ink lines, leaders",
    look: { ground: "sand", accent: "clay", leaders: true, latin: "jost", catStyle: "box", tint: true, hotMode: false, rules: "none" }
  },
  {
    id: "board",
    name: "Counter Board",
    note: "Dark board, centred, two columns",
    look: { ground: "dark", cols: "2", flow: "stack", head: "center", logo: "s", catStyle: "ornament", leaders: true, tint: true, arpos: "beside", hotMode: false, rules: "none" }
  },
  {
    id: "brassnight",
    name: "Brass Night",
    note: "Forest ground, brass double frame",
    look: { ground: "dark", frame: "double", head: "center", latin: "marcellus", arfont: "amiri", catStyle: "ornament", leaders: true, tint: true, rules: "none", hotMode: false }
  },
  {
    id: "rosewater",
    name: "Rosewater",
    note: "Blush paper, rose titles, centred",
    look: { ground: "blush", accent: "rose", tint: true, head: "center", latin: "marcellus", catStyle: "ornament", hotMode: false }
  },
  {
    id: "garden",
    name: "Sage Garden",
    note: "Sage paper, olive bands, Jost",
    look: { ground: "sage", accent: "olive", catStyle: "band", latin: "jost", tint: true, hotMode: false }
  },
  {
    id: "harbour",
    name: "Harbour",
    note: "Navy board, brass line, leaders",
    look: { ground: "navy", frame: "line", head: "center", leaders: true, tint: true, rules: "none", catStyle: "ornament", hotMode: false }
  },
  {
    id: "espresso",
    name: "Espresso",
    note: "Charcoal board, clay frames",
    look: { ground: "coal", accent: "clay", catStyle: "box", tint: true, latin: "jost", hotMode: false }
  },
  {
    id: "velvet",
    name: "Plum Velvet",
    note: "Plum board, rose, double frame",
    look: { ground: "plum", accent: "rose", frame: "double", head: "center", latin: "marcellus", arfont: "amiri", catStyle: "ornament", tint: true, hotMode: false }
  },
  {
    id: "coast",
    name: "Teal Coast",
    note: "White paper, teal bands",
    look: { ground: "white", accent: "teal", catStyle: "band", latin: "jost", rules: "none", leaders: true, hotMode: false }
  },
  {
    id: "olivepress",
    name: "Olive Press",
    note: "Sand paper, olive, two columns",
    look: { ground: "sand", accent: "olive", cols: "2", flow: "stack", arpos: "beside", leaders: true, tint: true, catStyle: "caps" }
  },
  {
    id: "concrete",
    name: "Concrete",
    note: "Stone paper, ink frames, Jost",
    look: { ground: "stone", accent: "ink", catStyle: "box", latin: "jost", price: "bare", rules: "none", hotMode: false }
  },
  {
    id: "garamond",
    name: "Garamond",
    note: "Cormorant and Markazi, quiet and bookish",
    look: { latin: "cormorant", arfont: "markazi", head: "center", catStyle: "ornament", leaders: true, rules: "none", scale: "l" }
  },
  {
    id: "salon",
    name: "Salon",
    note: "Playfair and El Messiri on blush",
    look: { ground: "blush", accent: "plum", latin: "playfair", arfont: "messiri", tint: true, frame: "line", catStyle: "caps", hotMode: false }
  },
  {
    id: "kufi",
    name: "Modern Kufi",
    note: "Josefin and Reem Kufi, geometric",
    look: { ground: "white", accent: "teal", latin: "josefin", arfont: "kufi", catStyle: "box", price: "bare", tint: true, hotMode: false }
  },
  {
    id: "bistro",
    name: "Bistro",
    note: "Fraunces and Tajawal on charcoal",
    look: { ground: "coal", accent: "brass", latin: "fraunces", arfont: "tajawal", head: "center", leaders: true, rules: "none", catStyle: "ornament", tint: true, hotMode: false }
  },
  {
    id: "ledger",
    name: "Ledger",
    note: "Two columns, one line per item",
    look: { cols: "2", flow: "stack", arpos: "beside", leaders: true, latin: "jost", accent: "forest", tint: true, catStyle: "caps" }
  },
  {
    id: "poster",
    name: "Poster",
    note: "Forest banner, big numbered sections",
    look: { head: "banner", catStyle: "number", latin: "playfair", accent: "brass", colRule: true, rules: "none", tint: true }
  },
  {
    id: "gallery",
    name: "Gallery",
    note: "White panels, capital names, open spacing",
    look: { ground: "white", accent: "ink", catStyle: "panel", nameCase: "caps", latin: "josefin", arfont: "tajawal", rules: "none", price: "bare", hotMode: false }
  },
  {
    id: "bulletin",
    name: "Bulletin",
    note: "Banner, column lines, solid price pills",
    look: { ground: "stone", accent: "navy", head: "banner", chip: "solid", colRule: true, latin: "jost", arfont: "cairo", price: "bare", catStyle: "caps", hotMode: false }
  },
  {
    id: "atelier",
    name: "Atelier",
    note: "Blush panels, Cormorant, outline prices",
    look: { ground: "blush", accent: "rose", catStyle: "panel", chip: "pill", latin: "cormorant", arfont: "markazi", head: "center", rules: "none", tint: true, hotMode: false }
  },
  {
    id: "stamp",
    name: "Stamp",
    note: "Clay numerals, capitals, corner marks",
    look: { ground: "sand", accent: "clay", catStyle: "number", nameCase: "caps", frame: "corners", latin: "fraunces", arfont: "messiri", texture: "linen", tint: true, hotMode: false }
  },
  {
    id: "index",
    name: "Index",
    note: "Two columns, numbered, ruled between",
    look: { ground: "white", accent: "teal", cols: "2", flow: "stack", arpos: "beside", catStyle: "number", colRule: true, leaders: true, latin: "jost", arfont: "kufi", price: "bare", hotMode: false }
  },
  {
    id: "bannernight",
    name: "Banner Night",
    note: "Navy board, cream banner, brass pills",
    look: { ground: "navy", accent: "brass", head: "banner", chip: "pill", catStyle: "ornament", latin: "bodoni", arfont: "amiri", tint: true, rules: "none", hotMode: false }
  },
  {
    id: "chalk",
    name: "Café Board",
    note: "Charcoal panels, chalky capitals",
    look: { ground: "coal", accent: "olive", catStyle: "panel", nameCase: "caps", chip: "solid", latin: "josefin", arfont: "tajawal", texture: "dots", price: "bare", hotMode: false }
  },
  {
    id: "housepress",
    name: "House Press",
    note: "Warm stationery, centred mark and fine rules",
    look: { ground: "cream", accent: "forest", head: "center", latin: "cormorant", arfont: "markazi", frame: "line", colRule: true, tint: true, hotMode: false }
  },
  {
    id: "forestsignature",
    name: "Forest Signature",
    note: "Forest and brass, inset category panels",
    look: { ground: "dark", accent: "brass", frame: "corners", head: "center", catStyle: "panel", density: "tight", latin: "playfair", arfont: "plex", ruleTone: "accent", tint: true, hotMode: false }
  },
  {
    id: "linenservice",
    name: "Linen Service",
    note: "Sand linen, two-column café ledger",
    look: { ground: "sand", accent: "clay", texture: "linen", cols: "2", flow: "stack", arpos: "beside", leaders: true, latin: "fraunces", arfont: "tajawal", colRule: true, hotMode: false }
  },
  {
    id: "naskhstudio",
    name: "Naskh Studio",
    note: "Arabic first, white paper and forest bands",
    look: { ground: "white", accent: "forest", lead: "ar", arfont: "naskh", latin: "marcellus", catStyle: "band", tint: true, hotMode: false }
  },
  {
    id: "brassledger",
    name: "Brass Ledger",
    note: "Navy board, cream masthead and numbered lists",
    look: { ground: "navy", accent: "brass", head: "banner", catStyle: "number", arpos: "beside", leaders: true, colRule: true, latin: "jost", arfont: "cairo", tint: true, hotMode: false }
  },
  {
    id: "olivepaper",
    name: "Olive Paper",
    note: "Sage paper, corner frame and outline prices",
    look: { ground: "sage", accent: "olive", frame: "corners", catStyle: "ornament", chip: "pill", density: "tight", latin: "bodoni", arfont: "amiri", head: "center", hotMode: false }
  }
];
