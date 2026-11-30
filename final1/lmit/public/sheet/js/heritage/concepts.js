/* Design concepts, colour directions and the element choices the owner can
   mix. A concept is only a starting set of choices. Every choice can be
   changed on its own, and any element from one concept can be used in
   another. Nothing here is selected or approved on the owner's behalf. */

export const FONTS_LATIN = [
  { id: "playfair", name: "Playfair Display", family: "\"Playfair Display\", Georgia, serif" },
  { id: "bodoni", name: "Bodoni Moda", family: "\"Bodoni Moda\", Georgia, serif" },
  { id: "cormorant", name: "Cormorant Garamond", family: "\"Cormorant Garamond\", Georgia, serif" },
  { id: "marcellus", name: "Marcellus", family: "Marcellus, Georgia, serif" },
  { id: "fraunces", name: "Fraunces", family: "Fraunces, Georgia, serif" },
  { id: "baskerville", name: "Libre Baskerville", family: "\"Libre Baskerville\", Georgia, serif" },
  { id: "josefin", name: "Josefin Sans", family: "\"Josefin Sans\", system-ui, sans-serif" },
  { id: "jost", name: "Jost", family: "Jost, system-ui, sans-serif" }
];

export const FONTS_ARABIC = [
  { id: "amiri", name: "Amiri", family: "Amiri, \"Noto Naskh Arabic\", serif" },
  { id: "naskh", name: "Noto Naskh", family: "Naskh, Amiri, serif" },
  { id: "markazi", name: "Markazi Text", family: "\"Markazi Text\", Amiri, serif" },
  { id: "messiri", name: "El Messiri", family: "\"El Messiri\", Amiri, serif" },
  { id: "kufi", name: "Reem Kufi", family: "\"Reem Kufi\", \"Noto Kufi Arabic\", sans-serif" },
  { id: "notokufi", name: "Noto Kufi", family: "\"Noto Kufi Arabic\", sans-serif" },
  { id: "cairo", name: "Cairo", family: "Cairo, sans-serif" },
  { id: "tajawal", name: "Tajawal", family: "Tajawal, sans-serif" }
];

/* paper: page ground, panel: card ground, ink: lines and text, accent: rules
   and prices, band: lower page ground (the olive wash of the old menu),
   q1 to q4: Al Qatt paint colours. */
export const PALETTES = [
  { id: "olive", name: "Olive and cream", paper: "#e9e1cf", panel: "#f6f0e2", ink: "#3d3b2b", accent: "#8a7448", band: "#6f6a52", bandInk: "#f3ecdc", q: ["#8a7448", "#5b6b45", "#b9865a", "#3d3b2b"] },
  { id: "sepia", name: "Sepia parchment", paper: "#efe2c8", panel: "#f7eedb", ink: "#4a3523", accent: "#9a6a3a", band: "#c9b48e", bandInk: "#3b2a1a", q: ["#9a6a3a", "#6d4b2f", "#c4955a", "#4a3523"] },
  { id: "juniper", name: "Juniper night", paper: "#1f3328", panel: "#26402f", ink: "#efe6cf", accent: "#c9a86a", band: "#16261d", bandInk: "#efe6cf", q: ["#c9a86a", "#8fae86", "#d98f5c", "#efe6cf"] },
  { id: "qatt", name: "Al Qatt bright", paper: "#f6f1e4", panel: "#fffaf0", ink: "#2b2b2b", accent: "#c4572b", band: "#2f4d7a", bandInk: "#fffaf0", q: ["#c4572b", "#2e6b4f", "#d9a23a", "#2f4d7a"] },
  { id: "earth", name: "Earth paint", paper: "#efe4d2", panel: "#f8f0e2", ink: "#3a2a20", accent: "#a4472a", band: "#7d5a3c", bandInk: "#f8f0e2", q: ["#a4472a", "#6e7a3a", "#d2a04a", "#5a3a2a"] },
  { id: "forestbrass", name: "Forest and brass", paper: "#123426", panel: "#17402f", ink: "#f1e8d2", accent: "#c8a25c", band: "#0c241a", bandInk: "#f1e8d2", q: ["#c8a25c", "#7fa37a", "#e0c48a", "#f1e8d2"] },
  { id: "coffee", name: "Coffee and copper", paper: "#2c1f18", panel: "#382820", ink: "#f0e4d0", accent: "#c98a54", band: "#1f1510", bandInk: "#f0e4d0", q: ["#c98a54", "#8e9a6a", "#e2b07a", "#f0e4d0"] },
  { id: "indigo", name: "Indigo and silver", paper: "#1d2840", panel: "#25324f", ink: "#e8e6df", accent: "#b9b4a4", band: "#141c2f", bandInk: "#e8e6df", q: ["#b9b4a4", "#7d93b8", "#d6c08a", "#e8e6df"] },
  { id: "kraft", name: "Kraft and brick", paper: "#d9c3a0", panel: "#e8d7b9", ink: "#3a2618", accent: "#a33f2a", band: "#a33f2a", bandInk: "#f4e9d6", q: ["#a33f2a", "#3e5a44", "#e0b45a", "#3a2618"] },
  { id: "sky", name: "Sky and sand", paper: "#eae2d0", panel: "#f5efe2", ink: "#2a3a4a", accent: "#3f6f8f", band: "#9db4c0", bandInk: "#1f2c38", q: ["#3f6f8f", "#c4572b", "#d9b36a", "#2a3a4a"] },
  { id: "rose", name: "Rose and clay", paper: "#f1e1d8", panel: "#f9eee7", ink: "#4a2a2a", accent: "#b25b5b", band: "#b98a7a", bandInk: "#2e1a1a", q: ["#b25b5b", "#6f7f5a", "#d8a46a", "#4a2a2a"] },
  { id: "ink", name: "Black ink on cream", paper: "#f3eddf", panel: "#fbf7ee", ink: "#1e1e1e", accent: "#1e1e1e", band: "#1e1e1e", bandInk: "#f3eddf", q: ["#1e1e1e", "#6b6b6b", "#a8a8a8", "#1e1e1e"] },
  { id: "terracotta", name: "Terracotta line", paper: "#f2e6d6", panel: "#faf2e6", ink: "#7a3b22", accent: "#b8643a", band: "#e3c9a8", bandInk: "#5a2a16", q: ["#b8643a", "#7a3b22", "#d9a06a", "#5a6a3a"] },
  { id: "blueink", name: "Blue ink sketch", paper: "#f2efe6", panel: "#faf8f1", ink: "#24406b", accent: "#24406b", band: "#dfe5ee", bandInk: "#24406b", q: ["#24406b", "#5a7bab", "#c9a86a", "#24406b"] }
];

export const FRAMES = [
  { id: "arch", name: "Arched window" },
  { id: "tile", name: "Rounded card" },
  { id: "ink", name: "Hand drawn double line" },
  { id: "stamp", name: "Perforated stamp" },
  { id: "qatt", name: "Painted band edges" },
  { id: "brass", name: "Double fine rule" },
  { id: "none", name: "Open, no frame" }
];

export const TITLES = [
  { id: "laurel", name: "Laurel sprigs" },
  { id: "oval", name: "Oval badge" },
  { id: "ribbon", name: "Ribbon banner" },
  { id: "archtab", name: "Arch tab" },
  { id: "numeral", name: "Large numeral" },
  { id: "stamp", name: "Round stamp" },
  { id: "qattchip", name: "Painted chip" }
];

export const PHOTO_FRAMES = [
  { id: "tile", name: "Numbered card" },
  { id: "arch", name: "Arched window" },
  { id: "circle", name: "Round plate" },
  { id: "stamp", name: "Postage stamp" },
  { id: "polaroid", name: "Taped print" },
  { id: "frieze", name: "Painted frame" }
];

export const CORNERS = [
  { id: "none", name: "None" },
  { id: "sprig", name: "Leaf sprigs" },
  { id: "stepped", name: "Stepped Asiri corners" },
  { id: "bracket", name: "Ink brackets" }
];

export const TEXTURES = [
  { id: "none", name: "Plain" },
  { id: "grain", name: "Paper grain" },
  { id: "grid", name: "Sketchbook grid" },
  { id: "linen", name: "Linen" },
  { id: "wash", name: "Lower colour wash" }
];

export const DRINK_LAYOUTS = [
  { id: "panels", name: "Two side panels" },
  { id: "stacked", name: "Stacked full width" },
  { id: "scroll", name: "Lists around a drawn column" },
  { id: "journal", name: "Offset journal" }
];

export const LINES = [
  { id: "leader", name: "Dot leaders" },
  { id: "plain", name: "Plain" },
  { id: "diamond", name: "Diamond bullets" },
  { id: "ruled", name: "Ruled rows" }
];

export const LANG = [
  { id: "split", name: "Arabic and English on one line" },
  { id: "stacked", name: "English over Arabic" },
  { id: "arstack", name: "Arabic over English" }
];

export const PRICE = [
  { id: "sr", name: "18 SR" },
  { id: "symbol", name: "Riyal symbol" },
  { id: "ar", name: "18 ر.س" },
  { id: "bare", name: "Number only" }
];

export const ROUGH = [
  { id: 0, name: "Crisp" },
  { id: 1, name: "Hand drawn" },
  { id: 2, name: "Sketchy" }
];

/* Spot drawing slots, one per printed section. */
export const SLOTS = [
  { id: "hot", name: "Hot drinks" },
  { id: "cold", name: "Cold drinks" },
  { id: "v60", name: "V60" },
  { id: "espresso", name: "Espresso" },
  { id: "desserts", name: "Desserts" }
];

const D = (o) => ({
  rough: 1,
  texture: "grain",
  corners: "none",
  divider: "laurel",
  header: { drinks: "towers", desserts: "wanderer", size: "tall" },
  spots: { hot: "pour", cold: "iced", v60: "v60", espresso: "espresso", desserts: "cake" },
  layout: { drinks: "panels", first: "cold", lines: "leader", lang: "split", dessertCols: 3, numbers: true, brew: true, footer: true, price: "sr", spotsOn: true },
  ...o
});

export const CONCEPTS = [
  {
    id: "terraces",
    name: "Al Namas Terraces",
    note: "Stone towers and terraced hills in sepia ink, arched window panels, laurel titles.",
    palettes: ["olive", "sepia", "juniper"],
    look: D({ palette: "olive", latin: "playfair", arabic: "amiri", frame: "arch", title: "laurel", photo: "arch", texture: "wash" })
  },
  {
    id: "qatt",
    name: "Al Qatt Mural",
    note: "Painted Asiri geometry in flat colour, bold bands, kufi lettering, framed photo tiles.",
    palettes: ["qatt", "earth", "forestbrass"],
    look: D({
      palette: "qatt", latin: "josefin", arabic: "kufi", frame: "qatt", title: "qattchip", photo: "frieze", rough: 0, texture: "none", divider: "qatt", corners: "stepped",
      header: { drinks: "qatt", desserts: "qatt", size: "compact" },
      spots: { hot: "dallah", cold: "hibiscus", v60: "v60", espresso: "espresso", desserts: "tiramisu" },
      layout: { drinks: "stacked", first: "hot", lines: "diamond", lang: "split", dessertCols: 3, numbers: true, brew: true, footer: true, price: "sr", spotsOn: true }
    })
  },
  {
    id: "sketchbook",
    name: "Coffee Sketchbook",
    note: "Field notes on gridded paper, botanical drawings beside each list, taped photo prints.",
    palettes: ["sepia", "blueink", "terracotta"],
    look: D({
      palette: "sepia", latin: "cormorant", arabic: "markazi", frame: "ink", title: "numeral", photo: "polaroid", rough: 2, texture: "grid", divider: "sprig", corners: "bracket",
      header: { drinks: "branch", desserts: "branch", size: "compact" },
      spots: { hot: "cup", cold: "mint", v60: "v60", espresso: "espresso", desserts: "cookies" },
      layout: { drinks: "journal", first: "hot", lines: "plain", lang: "stacked", dessertCols: 3, numbers: true, brew: true, footer: true, price: "bare", spotsOn: true }
    })
  },
  {
    id: "dallah",
    name: "Dallah Night",
    note: "Dark board with brass line drawings of the dallah and finjan, double rules, round plates.",
    palettes: ["forestbrass", "coffee", "indigo"],
    look: D({
      palette: "forestbrass", latin: "marcellus", arabic: "messiri", frame: "brass", title: "oval", photo: "circle", rough: 1, texture: "linen", divider: "star", corners: "sprig",
      header: { drinks: "dallah", desserts: "arcade", size: "tall" },
      spots: { hot: "finjan", cold: "iced", v60: "v60", espresso: "espresso", desserts: "mabkhara" },
      layout: { drinks: "scroll", first: "hot", lines: "leader", lang: "split", dessertCols: 3, numbers: false, brew: true, footer: true, price: "symbol", spotsOn: true }
    })
  },
  {
    id: "postcard",
    name: "Souq Postcard",
    note: "Kraft paper, perforated stamp frames, ribbon banners and a poster of the hills.",
    palettes: ["kraft", "sky", "rose"],
    look: D({
      palette: "kraft", latin: "fraunces", arabic: "cairo", frame: "stamp", title: "ribbon", photo: "stamp", rough: 1, texture: "grain", divider: "diamond", corners: "none",
      header: { drinks: "terraces", desserts: "towers", size: "tall" },
      spots: { hot: "stack", cold: "peach", v60: "v60", espresso: "espresso", desserts: "rose" },
      layout: { drinks: "panels", first: "hot", lines: "ruled", lang: "split", dessertCols: 3, numbers: true, brew: true, footer: true, price: "sr", spotsOn: true }
    })
  },
  {
    id: "journey",
    name: "Line Journey",
    note: "Single line drawings in the spirit of the old menu, set large and asymmetric with arch tabs.",
    palettes: ["terracotta", "olive", "ink"],
    look: D({
      palette: "terracotta", latin: "bodoni", arabic: "naskh", frame: "none", title: "archtab", photo: "tile", rough: 0, texture: "none", divider: "bean", corners: "none",
      header: { drinks: "wanderer", desserts: "terraces", size: "compact" },
      spots: { hot: "pour", cold: "iced", v60: "v60", espresso: "espresso", desserts: "cake" },
      layout: { drinks: "journal", first: "cold", lines: "leader", lang: "arstack", dessertCols: 3, numbers: true, brew: true, footer: true, price: "sr", spotsOn: true }
    })
  },
  {
    id: "crown",
    name: "Herb Crown",
    note: "Garlands of mountain herbs and roses, round stamps for titles, painted photo frames.",
    palettes: ["rose", "earth", "juniper"],
    look: D({
      palette: "earth", latin: "baskerville", arabic: "amiri", frame: "tile", title: "stamp", photo: "arch", rough: 1, texture: "linen", divider: "sprig", corners: "sprig",
      header: { drinks: "terraces", desserts: "branch", size: "compact" },
      spots: { hot: "basil", cold: "hibiscus", v60: "v60", espresso: "espresso", desserts: "rose" },
      layout: { drinks: "panels", first: "hot", lines: "leader", lang: "stacked", dessertCols: 3, numbers: false, brew: true, footer: true, price: "sr", spotsOn: true }
    })
  }
];

/* Element groups that Generate may vary. A locked group keeps its value. */
export const GROUPS = [
  { id: "palette", name: "Colour direction" },
  { id: "type", name: "Lettering" },
  { id: "header", name: "Header drawings" },
  { id: "spots", name: "Section drawings" },
  { id: "frame", name: "Frames and titles" },
  { id: "ornament", name: "Rules and corners" },
  { id: "photo", name: "Dessert photo frame" },
  { id: "layout", name: "Layout and arrangement" },
  { id: "hand", name: "Line character" }
];
