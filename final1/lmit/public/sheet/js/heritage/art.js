/* Original line illustrations for the Heritage Studio. They take the visual
   language of the previous LMIT menu (sepia ink, single line coffee tools,
   an old town on the hills, a figure in a wide hat) and add Asir heritage:
   stone and slate towers, mountain terraces, juniper, the dallah and finjan,
   and Al Qatt Al Asiri geometry. Nothing here is traced from another work.

   Classes used by every drawing:
   ln stroke in ink, th thin stroke, ac accent stroke, sk light second pass,
   pp paper fill with ink stroke (hides what is behind), fl tone fill,
   q1 to q4 Al Qatt colour fills. */

import { Pen } from "./pen.js";

const PI = Math.PI;

/* ---------------- building blocks ---------------- */

function tower(p, x, w, h, base, opt = {}) {
  const top = base - h, inset = w * 0.06;
  const L = x, R = x + w;
  p.shape([[L, base], [L + inset, top], [R - inset, top], [R, base]], "pp");
  p.line([[L, base], [L + inset, top], [R - inset, top], [R, base]], "ln");
  // Slate ledges (rqaf): rows of short slanted strokes that throw off the rain.
  const step = opt.step || 13;
  for (let y = base - step; y > top + 10; y -= step) {
    const k = (base - y) / h;
    const l = L + inset * k, r = R - inset * k;
    for (let xx = l + 3; xx < r - 2; xx += 5) p.seg([xx, y], [xx + 3, y + 3.2], "th");
  }
  // Painted crenellations along the roof line.
  const n = Math.max(3, Math.round((w - inset * 2) / 9));
  const tw = (w - inset * 2) / n;
  for (let i = 0; i < n; i++) {
    const a = L + inset + i * tw;
    p.line([[a + 1, top], [a + tw / 2, top - tw * 0.8], [a + tw - 1, top]], "ln");
  }
  // Small windows with a whitewashed frame.
  const rows = opt.windows || Math.max(1, Math.floor(h / 34));
  for (let i = 0; i < rows; i++) {
    const wy = top + 14 + i * ((h - 34) / Math.max(1, rows));
    const cols = w > 46 ? 2 : 1;
    for (let c = 0; c < cols; c++) {
      const wx = L + w * (cols === 1 ? 0.5 : c === 0 ? 0.32 : 0.68) - 3.5;
      p.line([[wx, wy + 10], [wx, wy], [wx + 7, wy], [wx + 7, wy + 10]], "ln", true);
      p.line([[wx - 2, wy - 2.5], [wx + 9, wy - 2.5]], "th");
    }
  }
  if (opt.door) {
    const dx = x + w / 2 - 6;
    p.line([[dx, base], [dx, base - 16], [dx + 6, base - 21], [dx + 12, base - 16], [dx + 12, base]], "ln");
  }
}

function juniper(p, x, y, s = 1) {
  p.seg([x, y], [x, y - 16 * s], "ln");
  const layers = 4;
  for (let i = 0; i < layers; i++) {
    const yy = y - 12 * s - i * 9 * s, ww = (16 - i * 3.2) * s;
    p.line([[x - ww, yy], [x - ww * 0.4, yy - 6 * s], [x, yy - 2 * s], [x + ww * 0.45, yy - 7 * s], [x + ww, yy]], "ln");
  }
  p.seg([x, y - 12 * s - layers * 9 * s], [x, y - 18 * s - layers * 9 * s], "ln");
}

function terraces(p, W, y0, y1, rows = 5) {
  for (let i = 0; i < rows; i++) {
    const y = y0 + ((y1 - y0) * i) / (rows - 1);
    const pts = [];
    for (let x = -10; x <= W + 10; x += 30) pts.push([x, y + Math.sin(x / 70 + i * 1.7) * 6]);
    p.line(pts, i % 2 ? "th" : "ln");
    for (let x = 18 + i * 11; x < W; x += 46 + (i % 3) * 9) {
      const yy = y + Math.sin(x / 70 + i * 1.7) * 6;
      p.seg([x, yy + 2], [x - 2, yy + 9], "th");
    }
  }
}

function ridge(p, W, y, amp = 30, cls = "ln") {
  const pts = [];
  for (let x = -10; x <= W + 10; x += 25) pts.push([x, y - Math.abs(Math.sin(x / 90)) * amp - Math.sin(x / 37) * amp * 0.2]);
  p.line(pts, cls);
  return pts;
}

function steam(p, x, y, h = 34, n = 3, gap = 10) {
  for (let i = 0; i < n; i++) {
    const xx = x + (i - (n - 1) / 2) * gap;
    p.line([[xx, y], [xx - 4, y - h * 0.3], [xx + 3, y - h * 0.6], [xx - 2, y - h]], "th");
  }
}

/* ---------------- scenes (wide 600 x 200) ---------------- */

const scenes = {
  towers: (p) => {
    ridge(p, 600, 96, 34, "th");
    ridge(p, 600, 122, 22, "th");
    // Back row of towers, then the front row overlaps them.
    [[40, 34, 74], [150, 30, 62], [318, 36, 86], [470, 32, 70], [548, 30, 56]].forEach(([x, w, h]) => tower(p, x, w, h, 150, { windows: 1 }));
    [[70, 52, 112, true], [126, 40, 84], [226, 58, 128, true], [290, 38, 92], [380, 54, 116, true], [436, 36, 78], [506, 46, 98, true]].forEach(([x, w, h, door]) => tower(p, x, w, h, 172, { door }));
    terraces(p, 600, 176, 196, 3);
    juniper(p, 26, 178, 1);
    juniper(p, 200, 180, 0.8);
    juniper(p, 576, 178, 1.1);
  },
  terraces: (p) => {
    p.arc(470, 58, 22, 22, 0, PI * 2, "ac");
    ridge(p, 600, 80, 40, "ln");
    ridge(p, 600, 108, 26, "th");
    terraces(p, 600, 118, 190, 7);
    [[90, 112], [160, 124], [520, 116], [560, 128]].forEach(([x, y]) => juniper(p, x, y, 0.7));
    for (let i = 0; i < 3; i++) {
      const bx = 220 + i * 22, by = 44 + (i % 2) * 8;
      p.line([[bx - 7, by], [bx - 2, by - 4], [bx, by]], "th");
      p.line([[bx, by], [bx + 2, by - 4], [bx + 7, by]], "th");
    }
  },
  wanderer: (p) => {
    ridge(p, 600, 120, 26, "th");
    [[30, 30, 70], [70, 40, 92, true], [116, 30, 64], [160, 46, 104, true], [214, 32, 74]].forEach(([x, w, h, d]) => tower(p, x, w, h, 182, { door: d, windows: 2 }));
    terraces(p, 600, 184, 198, 2);
    // A figure in a wide hat looking over the town, seen from behind.
    const cx = 430, top = 34;
    p.shape([[cx - 34, 196], [cx - 15, 92], [cx + 15, 92], [cx + 36, 196]], "pp");
    p.arc(cx, top + 34, 48, 9, 0, PI * 2, "ln");
    p.line([[cx - 20, top + 33], [cx - 18, top + 14], [cx, top + 8], [cx + 18, top + 14], [cx + 20, top + 33]], "ln");
    p.arc(cx, top + 28, 19, 4, 0.1, PI - 0.1, "th");
    p.line([[cx - 9, top + 43], [cx - 10, top + 54], [cx - 6, top + 60]], "ln");
    p.line([[cx + 9, top + 43], [cx + 10, top + 54], [cx + 6, top + 60]], "ln");
    p.line([[cx - 6, top + 60], [cx - 24, top + 66], [cx - 30, top + 80], [cx - 28, top + 110]], "ln");
    p.line([[cx + 6, top + 60], [cx + 24, top + 66], [cx + 30, top + 80], [cx + 28, top + 110]], "ln");
    p.line([[cx - 26, top + 72], [cx - 18, top + 104], [cx - 30, top + 162], [cx - 34, top + 162]], "ln");
    p.line([[cx + 26, top + 72], [cx + 18, top + 104], [cx + 32, top + 162], [cx + 36, top + 162]], "ln");
    p.line([[cx - 18, top + 104], [cx + 18, top + 104]], "th");
    [-10, 2, 13].forEach((dx) => p.line([[cx + dx * 0.6, top + 108], [cx + dx, top + 160]], "th"));
    // Sprigs of the hills on the right, like the plant beside the figure.
    p.bez([548, 196], [544, 150], [556, 110], [570, 70], "ln");
    for (let i = 0; i < 6; i++) {
      const t = 0.15 + i * 0.13;
      const y = 196 - t * 126, x = 548 + t * 22;
      p.leaf(x, y, -PI / 2 - 0.9, 24 - i * 2, 6, "ln", false);
      p.leaf(x, y, -PI / 2 + 0.9, 22 - i * 2, 6, "ln", false);
    }
  },
  dallah: (p) => {
    p.line([[60, 182], [540, 182]], "th");
    p.line([[90, 188], [510, 188]], "th");
    drawDallah(p, 270, 182, 1.05);
    finjan(p, 360, 182, 1);
    finjan(p, 400, 182, 0.9);
    // A bowl of dates.
    p.arc(170, 168, 40, 9, 0, PI * 2, "ln");
    p.line([[130, 168], [140, 182], [200, 182], [210, 168]], "ln");
    [[150, 162], [166, 158], [182, 161], [196, 164], [158, 166], [176, 166]].forEach(([x, y]) => p.arc(x, y, 8, 4.5, 0, PI * 2, "ln", -0.3));
    // Incense burner with a curl of smoke.
    mabkhara(p, 470, 182, 0.8);
  },
  branch: (p) => {
    const B = [[20, 150], [180, 60], [380, 180], [580, 70]];
    const at = (t) => {
      const u = 1 - t;
      return [0, 1].map((k) => u * u * u * B[0][k] + 3 * u * u * t * B[1][k] + 3 * u * t * t * B[2][k] + t * t * t * B[3][k]);
    };
    p.bez(...B, "ln", 24);
    for (let i = 0; i < 11; i++) {
      const t = 0.06 + i * 0.086;
      const [x, y] = at(t), [x2, y2] = at(t + 0.01);
      const ang = Math.atan2(y2 - y, x2 - x);
      const side = i % 2 ? 1 : -1;
      p.leaf(x, y, ang + side * 0.75, 50 - (i % 3) * 7, 12, "ln");
      if (i % 3 === 1) {
        [[0, 9], [9, 4], [8, 15], [-6, 14]].forEach(([dx, dy]) => {
          p.arc(x + dx, y + dy * -side, 5.5, 5.5, 0, PI * 2, "ln");
          p.dot(x + dx - 1.4, y + dy * -side - 1.4, 1.3, "fl");
        });
      }
    }
  },
  arcade: (p) => {
    p.line([[20, 186], [580, 186]], "ln");
    p.line([[20, 40], [580, 40]], "ln");
    p.line([[20, 32], [580, 32]], "th");
    for (let i = 0; i < 7; i++) {
      const x = 30 + i * 80, w = 64;
      p.line([[x, 186], [x, 100], [x + 8, 72], [x + w / 2, 56], [x + w - 8, 72], [x + w, 100], [x + w, 186]], "ln");
      p.line([[x + 6, 186], [x + 6, 102], [x + 13, 78], [x + w / 2, 64], [x + w - 13, 78], [x + w - 6, 102], [x + w - 6, 186]], "th");
      // Lantern on a chain.
      const lx = x + w / 2;
      p.seg([lx, 64], [lx, 82], "th");
      p.line([[lx - 6, 86], [lx, 82], [lx + 6, 86], [lx + 5, 100], [lx, 104], [lx - 5, 100]], "ln", true);
      p.seg([lx, 104], [lx, 110], "th");
    }
    for (let x = 34; x < 580; x += 20) p.line([[x, 40], [x + 10, 48], [x + 20, 40]], "th");
  }
};

/* Al Qatt Al Asiri: painted bands of triangles, steps and diamonds in flat
   colour, separated by thin ink lines. Drawn flat on purpose. */
function qattBand(p, W, H, y = 0) {
  p.shape([[0, y], [W, y], [W, y + H], [0, y + H]], "q0");
  const t = H * 0.28, m = y + t, n = Math.ceil(W / (t * 1.2));
  for (let i = 0; i < n; i++) {
    const x = i * t * 1.2;
    p.shape([[x, y], [x + t * 1.2, y], [x + t * 0.6, y + t]], i % 2 ? "q1" : "q2");
    p.shape([[x, y + H], [x + t * 1.2, y + H], [x + t * 0.6, y + H - t]], i % 2 ? "q2" : "q1");
  }
  const dh = H - t * 2, dn = Math.ceil(W / dh);
  for (let i = 0; i < dn; i++) {
    const cx = i * dh + dh / 2;
    p.shape([[cx, m + 1], [cx + dh / 2 - 1, m + dh / 2], [cx, m + dh - 1], [cx - dh / 2 + 1, m + dh / 2]], i % 2 ? "q3" : "q4");
    p.shape([[cx, m + dh * 0.32], [cx + dh * 0.18, m + dh / 2], [cx, m + dh * 0.68], [cx - dh * 0.18, m + dh / 2]], "q0");
  }
  p.seg([0, m], [W, m], "th");
  p.seg([0, m + dh], [W, m + dh], "th");
}

scenes.qatt = (p) => {
  qattBand(p, 600, 60, 4);
  qattBand(p, 600, 40, 156);
  p.line([[0, 74], [600, 74]], "ln");
  p.line([[0, 146], [600, 146]], "ln");
  for (let i = 0; i < 12; i++) {
    const x = 25 + i * 50;
    p.line([[x - 18, 110], [x, 86], [x + 18, 110], [x, 134]], "ln", true);
    p.dot(x, 110, 3.5, "fl");
  }
};

/* ---------------- spot drawings (200 x 200) ---------------- */

function drawDallah(p, cx, base, s = 1) {
  const P = (x, y) => [cx + x * s, base + y * s];
  p.arc(cx, base - 4 * s, 30 * s, 5 * s, 0, PI * 2, "ln");
  const left = [P(-28, -4), P(-38, -24), P(-36, -46), P(-20, -62), P(-11, -70), P(-14, -88), P(-18, -104), P(-9, -116), P(-6, -122)];
  const right = left.map(([x, y]) => [2 * cx - x, y]).reverse();
  p.shape([...left, ...right], "pp");
  p.line(left, "ln");
  p.line(right, "ln");
  p.arc(cx, base - 62 * s, 21 * s, 4 * s, 0, PI, "th");
  p.arc(cx, base - 34 * s, 37 * s, 6 * s, 0, PI, "th");
  p.arc(cx, base - 104 * s, 18 * s, 3 * s, 0, PI, "th");
  // Lid, finial and the bird beak top.
  p.line([P(-6, -122), P(-5, -132), P(0, -138), P(5, -132), P(6, -122)], "ln");
  p.seg(P(0, -138), P(0, -150), "ln");
  p.arc(cx, base - 153 * s, 3.5 * s, 3.5 * s, 0, PI * 2, "ln");
  // Spout from the belly up to the beak.
  p.bez(P(30, -44), P(50, -54), P(54, -100), P(72, -122), "ln");
  p.bez(P(26, -58), P(44, -66), P(46, -100), P(64, -124), "ln");
  p.line([P(64, -124), P(78, -130), P(72, -122)], "ln");
  // Handle behind.
  p.bez(P(-16, -100), P(-60, -104), P(-64, -36), P(-34, -30), "ln");
  p.bez(P(-16, -92), P(-50, -94), P(-54, -42), P(-34, -38), "th");
}

function finjan(p, cx, base, s = 1) {
  const P = (x, y) => [cx + x * s, base + y * s];
  p.arc(cx, base - 26 * s, 15 * s, 3.5 * s, 0, PI * 2, "ln");
  p.line([P(-15, -26), P(-12, -10), P(-7, -2), P(7, -2), P(12, -10), P(15, -26)], "ln");
  p.arc(cx, base - 1 * s, 9 * s, 2 * s, 0, PI, "th");
  p.line([P(-12, -16), P(12, -16)], "th");
}

function mabkhara(p, cx, base, s = 1) {
  const P = (x, y) => [cx + x * s, base + y * s];
  p.line([P(-22, 0), P(-22, -10), P(22, -10), P(22, 0)], "ln", true);
  p.line([P(-16, -10), P(-12, -36), P(12, -36), P(16, -10)], "ln");
  p.line([P(-20, -36), P(-22, -46), P(22, -46), P(20, -36)], "ln", true);
  p.line([P(-18, -46), P(-12, -60), P(12, -60), P(18, -46)], "ln");
  [-6, 0, 6].forEach((dx) => p.line([P(dx - 2, -18), P(dx, -26), P(dx + 2, -18)], "th"));
  p.line([P(0, -62), P(-8, -78), P(4, -92), P(-6, -110), P(2, -124)], "th");
  p.line([P(6, -66), P(12, -82), P(4, -96)], "th");
}

const spots = {
  dallah: (p) => { drawDallah(p, 92, 186, 1.05); finjan(p, 168, 186, 0.9); },
  finjan: (p) => {
    p.arc(100, 168, 70, 12, 0, PI * 2, "ln");
    p.arc(100, 168, 52, 8, 0, PI * 2, "th");
    finjan(p, 74, 164, 1.6);
    finjan(p, 128, 164, 1.6);
    steam(p, 74, 112, 40, 2, 9);
    steam(p, 128, 112, 36, 2, 9);
  },
  cup: (p) => {
    p.arc(100, 164, 72, 13, 0, PI * 2, "ln");
    p.arc(100, 164, 44, 7, 0, PI * 2, "th");
    p.shape([[54, 96], [146, 96], [132, 150], [68, 150]], "pp");
    p.arc(100, 96, 46, 9, 0, PI * 2, "ln");
    p.line([[54, 96], [58, 124], [70, 150], [100, 156], [130, 150], [142, 124], [146, 96]], "ln");
    p.arc(150, 116, 15, 14, -PI / 2, PI / 2, "ln");
    p.arc(150, 116, 8, 7, -PI / 2, PI / 2, "th");
    p.line([[86, 96], [96, 90], [104, 94], [114, 90]], "th");
    steam(p, 100, 78, 44, 3, 13);
  },
  stack: (p) => {
    // Takeaway cups, the stack from the old menu redrawn.
    p.line([[34, 186], [34, 120], [86, 120], [86, 186]], "ln");
    p.line([[30, 120], [90, 120], [88, 110], [32, 110]], "ln", true);
    p.line([[38, 110], [40, 100], [80, 100], [82, 110]], "ln");
    p.line([[34, 146], [86, 146]], "th");
    p.line([[34, 166], [86, 166]], "th");
    p.shape([[106, 186], [170, 186], [174, 140], [102, 140]], "pp");
    p.line([[102, 140], [106, 186], [170, 186], [174, 140]], "ln");
    p.arc(138, 140, 36, 6, 0, PI * 2, "ln");
    p.arc(176, 158, 12, 11, -PI / 2, PI / 2, "ln");
    steam(p, 138, 126, 40, 3, 12);
    p.line([[20, 192], [186, 192]], "th");
  },
  iced: (p) => {
    p.shape([[62, 70], [138, 70], [128, 186], [72, 186]], "pp");
    p.line([[62, 70], [72, 186], [128, 186], [138, 70]], "ln");
    p.arc(100, 70, 38, 7, 0, PI * 2, "ln");
    p.line([[64, 70], [68, 52], [100, 44], [132, 52], [136, 70]], "ln");
    p.line([[104, 44], [116, 12], [124, 14], [112, 46]], "ln");
    [[84, 104, 0.3], [112, 100, -0.4], [94, 132, 0.6], [118, 140, 0.1], [86, 160, -0.2]].forEach(([x, y, r]) => {
      const c = Math.cos(r), s = Math.sin(r), h = 10;
      p.line([[x - h * c + h * s, y - h * s - h * c], [x + h * c + h * s, y + h * s - h * c], [x + h * c - h * s, y + h * s + h * c], [x - h * c - h * s, y - h * s + h * c]], "ln", true);
    });
    p.line([[66, 92], [134, 92]], "th");
    [[70, 150], [130, 118], [128, 168]].forEach(([x, y]) => p.dot(x, y, 1.8, "fl"));
  },
  v60: (p) => {
    // Gooseneck kettle pouring over a V60 dripper and server.
    p.line([[118, 50], [182, 50], [186, 92], [114, 92]], "ln", true);
    p.line([[126, 50], [134, 38], [166, 38], [174, 50]], "ln");
    p.seg([150, 38], [150, 30], "ln");
    p.bez([184, 60], [202, 62], [202, 84], [186, 86], "ln");
    p.bez([118, 82], [92, 84], [84, 66], [70, 54], "ln");
    p.bez([118, 72], [98, 74], [90, 60], [76, 48], "ln");
    p.line([[70, 54], [62, 52], [76, 48]], "ln");
    p.line([[64, 54], [64, 98]], "th");
    p.shape([[38, 96], [90, 96], [70, 128], [58, 128]], "pp");
    p.line([[38, 96], [58, 128], [70, 128], [90, 96]], "ln", true);
    [46, 56, 66, 76].forEach((x) => p.seg([x, 99], [x + (64 - x) * 0.5, 124], "th"));
    p.arc(64, 132, 26, 4, 0, PI * 2, "ln");
    p.line([[42, 134], [36, 160], [42, 186], [86, 186], [92, 160], [86, 134]], "ln");
    p.bez([90, 144], [110, 146], [110, 176], [90, 178], "ln");
    p.line([[38, 166], [90, 166]], "th");
    p.line([[16, 192], [190, 192]], "th");
  },
  espresso: (p) => {
    // Group head and portafilter with two streams into two cups.
    p.line([[44, 20], [124, 20], [120, 48], [48, 48]], "ln", true);
    p.line([[54, 48], [56, 62], [112, 62], [114, 48]], "ln");
    p.line([[50, 62], [118, 62], [112, 78], [56, 78]], "ln", true);
    p.line([[118, 66], [190, 58], [194, 70], [118, 76]], "ln", true);
    p.arc(190, 64, 5, 6, 0, PI * 2, "th");
    p.line([[72, 78], [74, 86], [94, 86], [96, 78]], "ln");
    p.line([[78, 86], [76, 140]], "th");
    p.line([[90, 86], [96, 140]], "th");
    [[64, 1], [114, 1]].forEach(([cx]) => {
      p.shape([[cx - 24, 140], [cx + 24, 140], [cx + 18, 178], [cx - 18, 178]], "pp");
      p.arc(cx, 140, 24, 5, 0, PI * 2, "ln");
      p.line([[cx - 24, 140], [cx - 20, 168], [cx - 12, 180], [cx + 12, 180], [cx + 20, 168], [cx + 24, 140]], "ln");
      p.arc(cx + 27, 154, 9, 9, -PI / 2, PI / 2, "ln");
      p.arc(cx, 184, 32, 5, 0, PI * 2, "th");
    });
  },
  pour: (p) => {
    // Milk jug pouring a rosetta into a wide cup.
    p.line([[118, 28], [170, 20], [180, 74], [134, 90], [116, 70]], "ln", true);
    p.line([[118, 28], [100, 24], [116, 44]], "ln");
    p.bez([172, 34], [196, 30], [200, 62], [178, 66], "ln");
    p.line([[104, 34], [98, 60], [100, 108]], "th");
    p.shape([[40, 108], [160, 108], [146, 168], [54, 168]], "pp");
    p.arc(100, 108, 60, 11, 0, PI * 2, "ln");
    p.line([[40, 108], [46, 140], [60, 168], [100, 176], [140, 168], [154, 140], [160, 108]], "ln");
    p.arc(164, 132, 14, 13, -PI / 2, PI / 2, "ln");
    p.arc(100, 186, 76, 9, 0, PI * 2, "ln");
    p.line([[100, 104], [100, 114]], "th");
    for (let i = 0; i < 4; i++) p.arc(100, 110 - i * 1.5, 30 - i * 6, 4.5 - i * 0.8, 0.2, PI - 0.2, "th");
  },
  mint: (p) => {
    p.bez([100, 190], [96, 140], [104, 80], [98, 22], "ln");
    [[160, 0.6], [128, 0.5], [96, 0.45], [64, 0.4], [38, 0.35]].forEach(([y, sz], i) => {
      p.leaf(100, y, -PI / 2 - 0.95, 60 * sz * 1.6, 16 * sz * 1.6, "ln");
      p.leaf(100, y - 6, -PI / 2 + 0.95, 56 * sz * 1.6, 15 * sz * 1.6, "ln");
      if (i < 3) for (let k = 0; k < 3; k++) p.seg([100 - 18 - k * 8 * sz, y - 14 - k * 6], [100 - 22 - k * 8 * sz, y - 22 - k * 6], "th");
    });
  },
  hibiscus: (p) => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI * 2 - PI / 2;
      const x = 100 + Math.cos(a) * 14, y = 100 + Math.sin(a) * 14;
      const L = 66;
      const c = Math.cos(a), s = Math.sin(a);
      const P = (u, v) => [x + u * c - v * s, y + u * s + v * c];
      p.line([P(0, -10), P(L * 0.45, -34), P(L * 0.9, -26), P(L, -4), P(L * 0.95, 14), P(L * 0.55, 30), P(0, 10)], "ln");
      p.line([P(4, 0), P(L * 0.55, 2)], "th");
      p.line([P(6, -3), P(L * 0.45, -16)], "th");
    }
    p.bez([100, 100], [114, 80], [126, 60], [134, 40], "ln");
    [[134, 40], [128, 36], [138, 34], [132, 46]].forEach(([x, y]) => p.dot(x, y, 3, "fl"));
  },
  peach: (p) => {
    p.arc(100, 118, 56, 54, 0, PI * 2, "ln");
    p.bez([100, 64], [84, 96], [86, 150], [100, 172], "th");
    p.bez([100, 66], [104, 50], [108, 42], [112, 36], "ln");
    p.leaf(108, 44, -0.4, 60, 16, "ln");
    p.leaf(106, 46, -2.4, 44, 12, "ln");
  },
  cake: (p) => {
    // A layered slice on a plate.
    p.arc(100, 168, 82, 16, 0, PI * 2, "ln");
    p.arc(100, 168, 58, 10, 0, PI * 2, "th");
    p.shape([[40, 150], [150, 150], [168, 128], [168, 82], [58, 82], [40, 104]], "pp");
    p.line([[40, 104], [150, 104], [168, 82], [58, 82]], "ln", true);
    p.line([[40, 104], [40, 150], [150, 150], [150, 104]], "ln");
    p.line([[150, 150], [168, 128], [168, 82]], "ln");
    p.line([[40, 120], [150, 120], [168, 100]], "th");
    p.line([[40, 136], [150, 136], [168, 116]], "th");
    for (let x = 46; x < 150; x += 14) p.line([[x, 104], [x + 4, 112], [x + 8, 104]], "th");
    p.arc(100, 78, 10, 9, 0, PI * 2, "ln");
    p.seg([100, 69], [104, 60], "ln");
    p.leaf(104, 62, -0.6, 14, 4, "th", false);
  },
  cookies: (p) => {
    [[76, 120, 44], [130, 140, 38]].forEach(([x, y, r], i) => {
      p.shape([[x - r, y], [x, y - r], [x + r, y], [x, y + r]], "pp");
      p.arc(x, y, r, r * 0.96, 0, PI * 2, "ln");
      [[-0.4, -0.3], [0.3, -0.5], [0.1, 0.2], [-0.5, 0.35], [0.5, 0.3], [-0.1, -0.1]].forEach(([u, v]) => p.arc(x + u * r, y + v * r, 4.5, 3.5, 0, PI * 2, "ln", i));
    });
    p.line([[30, 182], [176, 182]], "th");
  },
  tiramisu: (p) => {
    p.line([[30, 176], [176, 176], [190, 150], [44, 150]], "ln", true);
    p.shape([[54, 150], [138, 150], [158, 126], [158, 66], [74, 66], [54, 90]], "pp");
    p.line([[54, 90], [138, 90], [158, 66], [74, 66]], "ln", true);
    p.line([[54, 90], [54, 150], [138, 150], [138, 90]], "ln");
    p.line([[138, 150], [158, 126], [158, 66]], "ln");
    [104, 118, 132].forEach((y, i) => p.line([[54, y], [80, y + (i % 2 ? 2 : -2)], [110, y], [138, y + 1]], "th"));
    for (let i = 0; i < 26; i++) p.dot(60 + ((i * 37) % 92), 70 + ((i * 13) % 18), 1.1, "fl");
  },
  juniper: (p) => {
    juniper(p, 100, 190, 2.6);
    juniper(p, 44, 190, 1.2);
    juniper(p, 160, 190, 1.4);
    p.line([[10, 192], [190, 192]], "th");
  },
  rose: (p) => {
    p.bez([100, 192], [94, 160], [104, 128], [100, 96], "ln");
    p.leaf(98, 150, -2.6, 42, 12, "ln");
    p.leaf(101, 130, -0.5, 38, 11, "ln");
    p.arc(100, 70, 34, 28, 0, PI * 2, "ln");
    p.line([[100, 70], [110, 62], [104, 52], [88, 58], [86, 76], [104, 86], [122, 72], [120, 50], [98, 42]], "ln");
    p.line([[70, 78], [80, 96], [100, 100], [122, 94], [132, 76]], "th");
  },
  tower: (p) => {
    tower(p, 70, 64, 160, 186, { door: true, windows: 4, step: 12 });
    tower(p, 28, 36, 96, 186, { windows: 2 });
    tower(p, 140, 34, 110, 186, { windows: 2 });
    p.line([[10, 188], [190, 188]], "ln");
  },
  basil: (p) => {
    // A crown of herbs, worn in the south of the Kingdom.
    p.arc(100, 110, 72, 46, PI * 0.95, PI * 2.05, "ln");
    for (let i = 0; i <= 10; i++) {
      const a = PI * 0.98 + (i / 10) * PI * 1.04;
      const x = 100 + Math.cos(a) * 72, y = 110 + Math.sin(a) * 46;
      p.leaf(x, y, a - 0.5, 22, 7, "ln", false);
      p.leaf(x, y, a + 0.5, 20, 6, "ln", false);
      if (i % 2) p.dot(x + Math.cos(a) * 18, y + Math.sin(a) * 18, 3, "fl");
    }
  },
  mabkhara: (p) => mabkhara(p, 100, 190, 1.35)
};

/* ---------------- ornaments ---------------- */

const ornaments = {
  laurel: (p) => {
    // Left sprig in a 60 x 30 box, mirrored by CSS on the other side.
    p.bez([56, 24], [40, 22], [22, 16], [6, 6], "ln");
    for (let i = 0; i < 5; i++) {
      const t = i / 5, x = 52 - t * 44, y = 22 - t * 15;
      p.leaf(x, y, -2.5, 11, 3.4, "ln", false);
      p.leaf(x, y, 2.6, 10, 3.2, "ln", false);
    }
  },
  diamond: (p) => {
    p.line([[2, 15], [22, 15]], "ln"); p.line([[38, 15], [58, 15]], "ln");
    p.line([[30, 7], [38, 15], [30, 23], [22, 15]], "ln", true);
    p.dot(30, 15, 2.4, "fl");
  },
  sprig: (p) => {
    p.line([[2, 16], [58, 16]], "th");
    p.leaf(30, 16, -2.3, 14, 4, "ln", false);
    p.leaf(30, 16, -0.84, 14, 4, "ln", false);
    p.dot(30, 18, 2, "fl");
  },
  qatt: (p) => {
    for (let i = 0; i < 6; i++) p.shape([[i * 10, 8], [i * 10 + 10, 8], [i * 10 + 5, 22]], i % 2 ? "q1" : "q3");
  },
  star: (p) => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2;
      p.seg([30 + Math.cos(a) * 4, 15 + Math.sin(a) * 4], [30 + Math.cos(a) * 12, 15 + Math.sin(a) * 12], i % 2 ? "th" : "ln");
    }
    p.line([[2, 15], [14, 15]], "th"); p.line([[46, 15], [58, 15]], "th");
  },
  bean: (p) => {
    p.arc(30, 15, 10, 7, 0, PI * 2, "ln", 0.3);
    p.bez([22, 11], [28, 14], [32, 16], [38, 19], "th");
    p.line([[2, 15], [16, 15]], "th"); p.line([[44, 15], [58, 15]], "th");
  }
};

/* ---------------- catalogue for the studio ---------------- */

export const SCENES = [
  { id: "towers", name: "Stone towers of Al Namas", ratio: "600 200" },
  { id: "wanderer", name: "Figure over the old town", ratio: "600 200" },
  { id: "terraces", name: "Mountain terraces", ratio: "600 200" },
  { id: "dallah", name: "Dallah, finjan and dates", ratio: "600 200" },
  { id: "branch", name: "Coffee branch", ratio: "600 200" },
  { id: "arcade", name: "Arcade with lanterns", ratio: "600 200" },
  { id: "qatt", name: "Al Qatt painted band", ratio: "600 200" }
];

export const SPOTS = [
  { id: "cup", name: "Cup and saucer" },
  { id: "stack", name: "Takeaway cups" },
  { id: "pour", name: "Milk pour" },
  { id: "dallah", name: "Dallah" },
  { id: "finjan", name: "Finjan pair" },
  { id: "iced", name: "Iced cup" },
  { id: "mint", name: "Mint sprig" },
  { id: "hibiscus", name: "Hibiscus" },
  { id: "peach", name: "Peach" },
  { id: "v60", name: "V60 pour over" },
  { id: "espresso", name: "Espresso pour" },
  { id: "cake", name: "Cake slice" },
  { id: "cookies", name: "Cookies" },
  { id: "tiramisu", name: "Tiramisu" },
  { id: "juniper", name: "Juniper trees" },
  { id: "rose", name: "Mountain rose" },
  { id: "tower", name: "Stone tower" },
  { id: "basil", name: "Herb crown" },
  { id: "mabkhara", name: "Incense burner" }
];

export const ORNAMENTS = [
  { id: "laurel", name: "Laurel sprigs" },
  { id: "diamond", name: "Diamond rule" },
  { id: "sprig", name: "Leaf rule" },
  { id: "qatt", name: "Painted triangles" },
  { id: "star", name: "Star rule" },
  { id: "bean", name: "Coffee bean rule" }
];

const cache = new Map();

/* Returns SVG markup. seed and rough change the hand, not the subject. */
export function draw(kind, id, seed = 1, rough = 1) {
  const key = `${kind}:${id}:${seed}:${rough}`;
  if (cache.has(key)) return cache.get(key);
  const p = new Pen(seed * 7919 + id.length * 31, rough);
  let svg = "";
  if (kind === "scene" && scenes[id]) { scenes[id](p); svg = p.svg("0 0 600 200", 'class="art art--scene"'); }
  else if (kind === "spot" && spots[id]) { spots[id](p); svg = p.svg("0 0 200 200", 'class="art art--spot"'); }
  else if (kind === "orn" && ornaments[id]) { ornaments[id](p); svg = p.svg("0 0 60 30", 'class="art art--orn"'); }
  if (cache.size > 600) cache.clear();
  cache.set(key, svg);
  return svg;
}

/* A hand drawn rectangle for frames, stretched to its box. */
export function frameSvg(seed = 1, rough = 1, double = true) {
  const key = `frame:${seed}:${rough}:${double}`;
  if (cache.has(key)) return cache.get(key);
  const p = new Pen(seed * 104729, Math.max(rough, 0.6));
  const box = (i) => [[i, i], [100 - i, i], [100 - i, 100 - i], [i, 100 - i]];
  p.line(box(1.2), "ln", true);
  if (double) p.line(box(2.6), "th", true);
  const svg = p.svg("0 0 100 100", 'class="art art--frame" preserveAspectRatio="none"');
  cache.set(key, svg);
  return svg;
}

export function qattStrip(seed = 1, h = 40) {
  const p = new Pen(seed, 0);
  qattBand(p, 600, h, 0);
  return p.svg(`0 0 600 ${h}`, 'class="art art--qatt" preserveAspectRatio="xMidYMid slice"');
}
