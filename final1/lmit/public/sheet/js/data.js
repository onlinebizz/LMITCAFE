/* Content is fixed: the live LMIT catalog plus the two Italiano items the owner specified.
   Prices are in SAR. No product descriptions exist in the catalog, so none are shown. */

const BRAND = {
  name: "LMIT",
  nameAr: "لميت",
  place: "Al Sad, Al Namas",
  placeAr: "السد، النماص",
  menuEn: "Menu",
  menuAr: "القائمة",
  phone: "0590206880"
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

const PRESETS = [
  {
    id: "classic",
    name: "House",
    note: "Three columns, hairline rules"
  },
  {
    id: "price",
    name: "Price Led",
    note: "Price first, name beneath"
  },
  {
    id: "night",
    name: "Night",
    note: "Forest ground, brass rules"
  }
];
