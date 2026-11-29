/* A small QR code maker for the foot of the sheet. Byte mode, error correction
   level M or Q, versions 1 to 10 (up to 213 bytes at M, 151 at Q).
   It follows ISO/IEC 18004 and returns SVG markup with no style attributes, so
   it renders under the site CSP. No dependency and nothing fetched. */

const QR = (() => {
  // error correction per level, indexed by version; Q survives a logo in the middle
  const LEVELS = {
    M: { bits: 0, ecc: [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], blocks: [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5] },
    Q: { bits: 3, ecc: [0, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24], blocks: [0, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8] }
  };
  const MAX_VER = 10;
  let ECC_PER_BLOCK = LEVELS.M.ecc;
  let BLOCKS = LEVELS.M.blocks;
  let LEVEL_BITS = 0;

  const gfMul = (x, y) => {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z & 0xff;
  };

  function rsDivisor(degree) {
    const out = new Array(degree).fill(0);
    out[degree - 1] = 1;
    let root = 1;
    for (let i = 0; i < degree; i++) {
      for (let j = 0; j < out.length; j++) {
        out[j] = gfMul(out[j], root);
        if (j + 1 < out.length) out[j] ^= out[j + 1];
      }
      root = gfMul(root, 0x02);
    }
    return out;
  }

  function rsRemainder(data, divisor) {
    const out = divisor.map(() => 0);
    data.forEach((b) => {
      const factor = b ^ out.shift();
      out.push(0);
      divisor.forEach((d, i) => (out[i] ^= gfMul(d, factor)));
    });
    return out;
  }

  function rawModules(ver) {
    let n = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      const a = Math.floor(ver / 7) + 2;
      n -= (25 * a - 10) * a - 55;
      if (ver >= 7) n -= 36;
    }
    return n;
  }

  const dataCodewords = (ver) => Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[ver] * BLOCKS[ver];

  function alignPositions(ver) {
    if (ver === 1) return [];
    const count = Math.floor(ver / 7) + 2;
    const step = Math.ceil((ver * 4 + 4) / (count * 2 - 2)) * 2;
    const out = [6];
    for (let pos = ver * 4 + 10; out.length < count; pos -= step) out.splice(1, 0, pos);
    return out;
  }

  function encode(text, level = "M") {
    const L = LEVELS[level] || LEVELS.M;
    ECC_PER_BLOCK = L.ecc;
    BLOCKS = L.blocks;
    LEVEL_BITS = L.bits;
    const bytes = Array.from(new TextEncoder().encode(text));
    let ver = 1;
    for (; ver <= MAX_VER; ver++) {
      const ccBits = ver <= 9 ? 8 : 16;
      if (4 + ccBits + bytes.length * 8 <= dataCodewords(ver) * 8) break;
    }
    if (ver > MAX_VER) return null;

    // bit stream: mode, count, payload, terminator, padding
    const bits = [];
    const put = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };
    put(0b0100, 4);
    put(bytes.length, ver <= 9 ? 8 : 16);
    bytes.forEach((b) => put(b, 8));
    const cap = dataCodewords(ver) * 8;
    put(0, Math.min(4, cap - bits.length));
    put(0, (8 - (bits.length % 8)) % 8);
    for (let pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) put(pad, 8);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));

    // split into blocks, add error correction, interleave
    const nBlocks = BLOCKS[ver];
    const eccLen = ECC_PER_BLOCK[ver];
    const raw = Math.floor(rawModules(ver) / 8);
    const nShort = nBlocks - (raw % nBlocks);
    const shortLen = Math.floor(raw / nBlocks);
    const div = rsDivisor(eccLen);
    const blocks = [];
    for (let i = 0, k = 0; i < nBlocks; i++) {
      const dat = data.slice(k, k + shortLen - eccLen + (i < nShort ? 0 : 1));
      k += dat.length;
      const ecc = rsRemainder(dat, div);
      if (i < nShort) dat.push(0);
      blocks.push(dat.concat(ecc));
    }
    const words = [];
    for (let i = 0; i < blocks[0].length; i++)
      blocks.forEach((b, j) => {
        if (i !== shortLen - eccLen || j >= nShort) words.push(b[i]);
      });

    // the grid
    const size = ver * 4 + 17;
    const mod = Array.from({ length: size }, () => new Array(size).fill(false));
    const fn = Array.from({ length: size }, () => new Array(size).fill(false));
    const set = (x, y, dark) => {
      mod[y][x] = dark;
      fn[y][x] = true;
    };

    for (let i = 0; i < size; i++) {
      set(6, i, i % 2 === 0);
      set(i, 6, i % 2 === 0);
    }
    const finder = (cx, cy) => {
      for (let dy = -4; dy <= 4; dy++)
        for (let dx = -4; dx <= 4; dx++) {
          const x = cx + dx;
          const y = cy + dy;
          if (x < 0 || y < 0 || x >= size || y >= size) continue;
          const d = Math.max(Math.abs(dx), Math.abs(dy));
          set(x, y, d !== 2 && d !== 4);
        }
    };
    finder(3, 3);
    finder(size - 4, 3);
    finder(3, size - 4);
    const al = alignPositions(ver);
    al.forEach((ay, i) =>
      al.forEach((ax, j) => {
        const corner = (i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0);
        if (corner) return;
        for (let dy = -2; dy <= 2; dy++)
          for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      })
    );

    const drawFormat = (mask) => {
      const val = (LEVEL_BITS << 3) | mask;
      let rem = val;
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      const f = ((val << 10) | rem) ^ 0x5412;
      const b = (i) => ((f >>> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) set(8, i, b(i));
      set(8, 7, b(6));
      set(8, 8, b(7));
      set(7, 8, b(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, b(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, b(i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, b(i));
      set(8, size - 8, true);
    };
    drawFormat(0); // reserves the format areas before the data goes in

    if (ver >= 7) {
      let rem = ver;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      const v = (ver << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const dark = ((v >>> i) & 1) === 1;
        const a = size - 11 + (i % 3);
        const c = Math.floor(i / 3);
        set(a, c, dark);
        set(c, a, dark);
      }
    }

    let bit = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++)
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const up = ((right + 1) & 2) === 0;
          const y = up ? size - 1 - vert : vert;
          if (!fn[y][x] && bit < words.length * 8) {
            mod[y][x] = ((words[bit >>> 3] >>> (7 - (bit & 7))) & 1) === 1;
            bit++;
          }
        }
    }

    const MASKS = [
      (x, y) => (x + y) % 2 === 0,
      (x, y) => y % 2 === 0,
      (x) => x % 3 === 0,
      (x, y) => (x + y) % 3 === 0,
      (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
      (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
      (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
      (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0
    ];
    const applyMask = (m) => {
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) if (!fn[y][x] && MASKS[m](x, y)) mod[y][x] = !mod[y][x];
    };

    // penalty: long runs, 2x2 blocks, finder look alikes, dark balance
    const penalty = () => {
      let p = 0;
      const line = (get) => {
        for (let a = 0; a < size; a++) {
          let run = 1;
          for (let b = 1; b <= size; b++) {
            if (b < size && get(a, b) === get(a, b - 1)) run++;
            else {
              if (run >= 5) p += run - 2;
              run = 1;
            }
          }
          for (let b = 0; b + 6 < size; b++) {
            const s = [0, 1, 2, 3, 4, 5, 6].map((k) => get(a, b + k));
            if (s[0] && !s[1] && s[2] && s[3] && s[4] && !s[5] && s[6]) {
              const before = b >= 4 && [1, 2, 3, 4].every((k) => !get(a, b - k));
              const after = b + 10 < size && [7, 8, 9, 10].every((k) => !get(a, b + k));
              if (before || after) p += 40;
            }
          }
        }
      };
      line((a, b) => mod[a][b]);
      line((a, b) => mod[b][a]);
      let dark = 0;
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          if (mod[y][x]) dark++;
          if (x < size - 1 && y < size - 1) {
            const c = mod[y][x];
            if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) p += 3;
          }
        }
      const total = size * size;
      p += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
      return p;
    };

    let best = 0;
    let bestScore = Infinity;
    for (let m = 0; m < 8; m++) {
      applyMask(m);
      drawFormat(m);
      const s = penalty();
      if (s < bestScore) {
        bestScore = s;
        best = m;
      }
      applyMask(m);
    }
    applyMask(best);
    drawFormat(best);
    return { size, mod, fn };
  }

  /* SVG with a four module quiet zone. Colours come from the stylesheet
     through classes, so the code takes on the sheet's paper, ink and accent.
     look: "square", "dots" or "soft"; logo: a centre mark (uses level Q). */
  function svg(text, opts = {}) {
    const look = opts.look || "square";
    const logo = Boolean(opts.logo);
    const q = encode(text, logo || look !== "square" ? "Q" : "M");
    if (!q) return "";
    const N = q.size;
    const n = N + 8;
    const inEye = (x, y) => (x < 8 && y < 8) || (x >= N - 8 && y < 8) || (x < 8 && y >= N - 8);
    // the centre clearing for the logo, about a fifth of the width
    const hole = logo ? Math.max(5, Math.round(N * 0.22) | 1) : 0;
    const h0 = (N - hole) / 2;
    const inHole = (x, y) => logo && x >= h0 - 0.5 && x < h0 + hole + 0.5 && y >= h0 - 0.5 && y < h0 + hole + 0.5;

    let d = "";
    q.mod.forEach((row, y) =>
      row.forEach((on, x) => {
        if (!on || inEye(x, y) || inHole(x, y)) return;
        const X = x + 4;
        const Y = y + 4;
        // timing, alignment and format modules stay square in every look; scanners lock onto them
        if (q.fn[y][x]) d += `M${X} ${Y}h1v1h-1z`;
        else if (look === "dots") d += `M${X + 0.5} ${Y}a0.5 0.5 0 1 1 0 1a0.5 0.5 0 1 1 0-1z`;
        else if (look === "soft") d += `M${X + 0.2} ${Y}h0.6a0.2 0.2 0 0 1 0.2 0.2v0.6a0.2 0.2 0 0 1-0.2 0.2h-0.6a0.2 0.2 0 0 1-0.2-0.2v-0.6a0.2 0.2 0 0 1 0.2-0.2z`;
        else d += `M${X} ${Y}h1v1h-1z`;
      })
    );

    // finder eyes: a ring of 7 and a core of 3, rounded when the look is not square
    const r1 = look === "square" ? 0 : look === "dots" ? 1.2 : 0.8;
    const r2 = look === "square" ? 0 : look === "dots" ? 0.7 : 0.4;
    let eyes = "";
    [[0, 0], [N - 7, 0], [0, N - 7]].forEach(([ex, ey]) => {
      const X = ex + 4;
      const Y = ey + 4;
      eyes += `<path class="qr-eye" fill-rule="evenodd" d="${rrect(X, Y, 7, 7, r1)}${rrect(X + 1, Y + 1, 5, 5, Math.max(0, r1 - 1))}"/>`;
      eyes += `<path class="qr-eye-core" d="${rrect(X + 2, Y + 2, 3, 3, r2)}"/>`;
    });

    let mark = "";
    if (logo) {
      const w = hole - 1.2;
      const hgt = Math.min(hole - 0.6, w * (416 / 252));
      const iw = hgt * (252 / 416);
      mark = `<rect class="qr-hole" x="${h0 + 4}" y="${h0 + 4}" width="${hole}" height="${hole}" rx="${look === "square" ? 0 : 1}"/>` +
        `<image class="qr-logo" href="/sheet/assets/brand/mark-forest.png" x="${(n - iw) / 2}" y="${(n - hgt) / 2}" width="${iw}" height="${hgt}" preserveAspectRatio="xMidYMid meet"/>`;
    }

    return `<svg class="${opts.cls || "s-qr-code"}" data-look="${look}" viewBox="0 0 ${n} ${n}"${look === "square" ? ' shape-rendering="crispEdges"' : ""} aria-hidden="true">` +
      `<rect class="qr-tile" width="${n}" height="${n}" rx="${look === "square" ? 0 : 2}" fill="#ffffff"/>` +
      `<path class="qr-mod" d="${d}" fill="#111511"/>${eyes}${mark}</svg>`;
  }

  function rrect(x, y, w, h, r) {
    if (!r) return `M${x} ${y}h${w}v${h}h${-w}z`;
    return `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
  }

  return { encode, svg };
})();

