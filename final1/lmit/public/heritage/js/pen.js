/* A small hand drawing engine. Every illustration in the Heritage Studio is
   drawn from points with a seeded wobble, so the same drawing can be crisp,
   hand drawn or sketchy, and a new seed redraws it with a fresh hand. */

export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return (s % 1000003) / 1000003;
  };
}

const f = (n) => Math.round(n * 10) / 10;

export class Pen {
  /* rough: 0 crisp, 1 hand drawn, 2 sketchy (a second, lighter pass) */
  constructor(seed = 1, rough = 1) {
    this.r = rng(seed);
    this.rough = rough;
    this.out = [];
  }
  j(a = 1) { return (this.r() - 0.5) * 2 * a * (this.rough ? 0.55 * this.rough : 0); }

  /* Catmull-Rom through the points, converted to cubic Bezier segments. */
  path(pts, close = false) {
    if (pts.length < 2) return "";
    const p = pts.map(([x, y]) => [x + this.j(), y + this.j()]);
    if (close) p.push(p[0], p[1]);
    let d = `M${f(p[0][0])} ${f(p[0][1])}`;
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
    }
    return d;
  }

  add(cls, d) { if (d) this.out.push(`<path class="${cls}" d="${d}"/>`); }

  /* A stroke. Long straight runs are split so they bow a little by hand. */
  line(pts, cls = "ln", close = false) {
    const dense = [];
    pts.forEach((pt, i) => {
      dense.push(pt);
      const nx = pts[i + 1] || (close ? pts[0] : null);
      if (!nx) return;
      const len = Math.hypot(nx[0] - pt[0], nx[1] - pt[1]);
      const steps = Math.min(4, Math.floor(len / 40));
      for (let s = 1; s <= steps; s++) {
        const t = s / (steps + 1);
        dense.push([pt[0] + (nx[0] - pt[0]) * t, pt[1] + (nx[1] - pt[1]) * t]);
      }
    });
    this.add(cls, this.path(dense, close));
    if (this.rough >= 2 && cls !== "fl") this.add("sk", this.path(dense, close));
    return this;
  }

  /* Straight segment with corners kept sharp. */
  seg(a, b, cls = "ln") { return this.line([a, b], cls); }

  /* Filled shape with no wobble on the fill, so tones sit flat like ink washes. */
  shape(pts, cls = "fl") {
    const d = "M" + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join("L") + "Z";
    this.out.push(`<path class="${cls}" d="${d}"/>`);
    return this;
  }

  arc(cx, cy, rx, ry, a0 = 0, a1 = Math.PI * 2, cls = "ln", rot = 0) {
    const n = Math.max(8, Math.ceil(Math.abs(a1 - a0) / (Math.PI / 10)));
    const pts = [];
    const cr = Math.cos(rot), sr = Math.sin(rot);
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * (i / n);
      const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
      pts.push([cx + x * cr - y * sr, cy + x * sr + y * cr]);
    }
    const full = Math.abs(a1 - a0) >= Math.PI * 2 - 0.01;
    if (full) pts.pop();
    this.add(cls, this.path(pts, full));
    if (this.rough >= 2 && cls !== "fl") this.add("sk", this.path(pts, full));
    return this;
  }

  /* Filled ellipse, for dots, cherries and tone. */
  dot(cx, cy, r, cls = "fl") {
    this.out.push(`<ellipse class="${cls}" cx="${f(cx + this.j(0.4))}" cy="${f(cy + this.j(0.4))}" rx="${f(r)}" ry="${f(r)}"/>`);
    return this;
  }

  bez(p0, p1, p2, p3, cls = "ln", n = 14) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      pts.push([
        u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
        u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
      ]);
    }
    return this.line(pts, cls);
  }

  /* A leaf from base along an angle, with a centre vein. */
  leaf(x, y, ang, len, wid, cls = "ln", vein = true) {
    const c = Math.cos(ang), s = Math.sin(ang);
    const P = (u, v) => [x + u * c - v * s, y + u * s + v * c];
    this.line([P(0, 0), P(len * 0.3, -wid * 0.9), P(len * 0.7, -wid * 0.7), P(len, 0)], cls);
    this.line([P(0, 0), P(len * 0.3, wid * 0.9), P(len * 0.7, wid * 0.7), P(len, 0)], cls);
    if (vein) this.line([P(len * 0.08, 0), P(len * 0.85, 0)], "th");
    return this;
  }

  svg(viewBox, extra = "") {
    return `<svg viewBox="${viewBox}" aria-hidden="true" focusable="false" ${extra}>${this.out.join("")}</svg>`;
  }
}
