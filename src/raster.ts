// raster.ts — a small anti-aliased vector rasterizer for code-drawn cartoons.
// Shapes are lists of flat polygons [x0,y0,x1,y1,...]; fills use the non-zero
// winding rule with 5 sub-scanlines per pixel and exact horizontal span coverage.

export type RGB = [number, number, number];
export type PaintFn = (x: number, y: number, out: RGB) => void;
export type Paint = RGB | PaintFn;
export type Poly = number[];

export function hex(h: string): RGB {
  const n = parseInt(h.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function mix(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** Deterministic PRNG (mulberry32) so two runs write byte-identical PNGs. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SUB = 5;

/** Scan-convert polygons; calls sink(x, y, coverage) for every touched pixel. */
export function rasterize(polys: Poly[], W: number, H: number, sink: (x: number, y: number, c: number) => void): void {
  type Edge = { y0: number; y1: number; x0: number; dxdy: number; dir: number };
  const edges: Edge[] = [];
  let minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity;
  for (const p of polys) {
    const n = p.length >> 1;
    if (n < 3) continue;
    for (let i = 0; i < n; i++) {
      const ax = p[2 * i], ay = p[2 * i + 1];
      const j = (i + 1) % n;
      const bx = p[2 * j], by = p[2 * j + 1];
      if (ax < minX) minX = ax; if (ax > maxX) maxX = ax;
      if (ay < minY) minY = ay; if (ay > maxY) maxY = ay;
      if (ay === by) continue;
      if (ay < by) edges.push({ y0: ay, y1: by, x0: ax, dxdy: (bx - ax) / (by - ay), dir: 1 });
      else edges.push({ y0: by, y1: ay, x0: bx, dxdy: (ax - bx) / (ay - by), dir: -1 });
    }
  }
  if (!edges.length) return;
  const x0 = Math.max(0, Math.floor(minX)), x1 = Math.min(W - 1, Math.ceil(maxX));
  const yStart = Math.max(0, Math.floor(minY)), yEnd = Math.min(H - 1, Math.ceil(maxY));
  if (x0 > x1 || yStart > yEnd) return;
  edges.sort((a, b) => a.y0 - b.y0);
  const span = x1 - x0 + 2;
  const cov = new Float32Array(span);
  let active: Edge[] = [];
  let next = 0;
  const xs: number[] = [];
  const ds: number[] = [];
  const order: number[] = [];
  const w = 1 / SUB;
  for (let y = yStart; y <= yEnd; y++) {
    cov.fill(0);
    let touched = false;
    let lo = span, hi = -1;
    for (let s = 0; s < SUB; s++) {
      const sy = y + (s + 0.5) / SUB;
      while (next < edges.length && edges[next].y0 <= sy) active.push(edges[next++]);
      active = active.filter((e) => e.y1 > sy);
      xs.length = 0; ds.length = 0; order.length = 0;
      for (const e of active) {
        if (e.y0 > sy) continue;
        xs.push(e.x0 + (sy - e.y0) * e.dxdy);
        ds.push(e.dir);
        order.push(order.length);
      }
      if (xs.length < 2) continue;
      order.sort((a, b) => xs[a] - xs[b]);
      let wind = 0;
      for (let k = 0; k < order.length; k++) {
        const prev = wind;
        wind += ds[order[k]];
        if (prev === 0 && wind !== 0) {
          // span starts here; find where it ends
          let a = xs[order[k]];
          let m = k + 1;
          let wv = wind;
          while (m < order.length) {
            wv += ds[order[m]];
            if (wv === 0) break;
            m++;
          }
          let b = m < order.length ? xs[order[m]] : x1 + 1;
          wind = 0;
          k = m;
          a = Math.max(a, x0) - x0;
          b = Math.min(b, x1 + 1) - x0;
          if (b <= a) continue;
          const ia = Math.floor(a), ib = Math.floor(b);
          if (ia === ib) cov[ia] += (b - a) * w;
          else {
            cov[ia] += (ia + 1 - a) * w;
            for (let i = ia + 1; i < ib; i++) cov[i] += w;
            if (ib < span) cov[ib] += (b - ib) * w;
          }
          if (ia < lo) lo = ia;
          if (ib > hi) hi = ib;
          touched = true;
        }
      }
    }
    if (!touched) continue;
    for (let i = lo; i <= Math.min(hi, span - 1); i++) {
      const c = cov[i];
      if (c > 0.0005) {
        const px = x0 + i;
        if (px <= x1) sink(px, y, c > 1 ? 1 : c);
      }
    }
  }
}

export class Canvas {
  readonly W: number;
  readonly H: number;
  readonly px: Float32Array;
  /** Optional clip mask (0..1 per pixel) applied to every fill while set. */
  clip: Float32Array | null = null;
  private tmp: RGB = [0, 0, 0];

  constructor(W: number, H: number, bg: RGB) {
    this.W = W;
    this.H = H;
    this.px = new Float32Array(W * H * 3);
    for (let i = 0; i < W * H; i++) {
      this.px[3 * i] = bg[0]; this.px[3 * i + 1] = bg[1]; this.px[3 * i + 2] = bg[2];
    }
  }

  fill(polys: Poly[], paint: Paint, opacity = 1): void {
    const P = this.px, W = this.W, clip = this.clip, out = this.tmp;
    const solid = typeof paint !== 'function';
    const sc = paint as RGB;
    const fn = paint as PaintFn;
    rasterize(polys, this.W, this.H, (x, y, c) => {
      const idx = y * W + x;
      let a = c * opacity;
      if (clip) a *= clip[idx];
      if (a <= 0) return;
      let r: number, g: number, b: number;
      if (solid) { r = sc[0]; g = sc[1]; b = sc[2]; }
      else { fn(x + 0.5, y + 0.5, out); r = out[0]; g = out[1]; b = out[2]; }
      const o = idx * 3;
      P[o] += (r - P[o]) * a;
      P[o + 1] += (g - P[o + 1]) * a;
      P[o + 2] += (b - P[o + 2]) * a;
    });
  }

  /** Coverage mask of the given shapes (for clipping or soft shadows). */
  mask(polys: Poly[]): Float32Array {
    const m = new Float32Array(this.W * this.H);
    const W = this.W;
    rasterize(polys, this.W, this.H, (x, y, c) => {
      const i = y * W + x;
      m[i] = Math.min(1, m[i] + c);
    });
    return m;
  }

  /** Composite a colour through a 0..1 mask (e.g. a blurred shadow). */
  paintMask(m: Float32Array, color: Paint, opacity = 1): void {
    const P = this.px, out = this.tmp, clip = this.clip;
    const solid = typeof color !== 'function';
    for (let i = 0; i < m.length; i++) {
      let a = m[i] * opacity;
      if (clip) a *= clip[i];
      if (a <= 0.001) continue;
      let r: number, g: number, b: number;
      if (solid) { const c = color as RGB; r = c[0]; g = c[1]; b = c[2]; }
      else { (color as PaintFn)((i % this.W) + 0.5, Math.floor(i / this.W) + 0.5, out); r = out[0]; g = out[1]; b = out[2]; }
      const o = i * 3;
      P[o] += (r - P[o]) * a;
      P[o + 1] += (g - P[o + 1]) * a;
      P[o + 2] += (b - P[o + 2]) * a;
    }
  }

  /** Multiply-darken through a mask: used for ambient occlusion and shadows. */
  shadeMask(m: Float32Array, tint: RGB, strength: number): void {
    const P = this.px;
    for (let i = 0; i < m.length; i++) {
      const a = m[i] * strength;
      if (a <= 0.001) continue;
      const o = i * 3;
      P[o] *= 1 - a * (1 - tint[0]);
      P[o + 1] *= 1 - a * (1 - tint[1]);
      P[o + 2] *= 1 - a * (1 - tint[2]);
    }
  }
}

/** Three-pass separable box blur: a cheap gaussian for soft shadows and glows. */
export function blur(m: Float32Array, W: number, H: number, r: number): Float32Array {
  const a = new Float32Array(m), b = new Float32Array(m.length);
  const R = Math.max(1, Math.round(r / 1.7));
  for (let pass = 0; pass < 3; pass++) {
    // horizontal
    for (let y = 0; y < H; y++) {
      let acc = 0;
      const row = y * W;
      for (let x = -R; x <= R; x++) acc += a[row + Math.min(W - 1, Math.max(0, x))];
      for (let x = 0; x < W; x++) {
        b[row + x] = acc / (2 * R + 1);
        acc += a[row + Math.min(W - 1, x + R + 1)] - a[row + Math.max(0, x - R)];
      }
    }
    // vertical
    for (let x = 0; x < W; x++) {
      let acc = 0;
      for (let y = -R; y <= R; y++) acc += b[Math.min(H - 1, Math.max(0, y)) * W + x];
      for (let y = 0; y < H; y++) {
        a[y * W + x] = acc / (2 * R + 1);
        acc += b[Math.min(H - 1, y + R + 1) * W + x] - b[Math.max(0, y - R) * W + x];
      }
    }
  }
  return a;
}

/* ---------------- paints ---------------- */

type Stop = [number, RGB];
function sample(stops: Stop[], t: number, out: RGB): void {
  if (t <= stops[0][0]) { const c = stops[0][1]; out[0] = c[0]; out[1] = c[1]; out[2] = c[2]; return; }
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [t0, c0] = stops[i - 1], [t1, c1] = stops[i];
      const u = (t - t0) / (t1 - t0 || 1);
      out[0] = c0[0] + (c1[0] - c0[0]) * u;
      out[1] = c0[1] + (c1[1] - c0[1]) * u;
      out[2] = c0[2] + (c1[2] - c0[2]) * u;
      return;
    }
  }
  const c = stops[stops.length - 1][1]; out[0] = c[0]; out[1] = c[1]; out[2] = c[2];
}

export function linear(x0: number, y0: number, x1: number, y1: number, stops: Stop[]): PaintFn {
  const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1;
  return (x, y, out) => sample(stops, ((x - x0) * dx + (y - y0) * dy) / L, out);
}

export function radial(cx: number, cy: number, r: number, stops: Stop[], sy = 1): PaintFn {
  return (x, y, out) => {
    const dx = x - cx, dy = (y - cy) / sy;
    sample(stops, Math.sqrt(dx * dx + dy * dy) / r, out);
  };
}

/* ---------------- geometry ---------------- */

function cubicPts(out: Poly, x0: number, y0: number, c1x: number, c1y: number, c2x: number, c2y: number, x: number, y: number): void {
  const len = Math.hypot(c1x - x0, c1y - y0) + Math.hypot(c2x - c1x, c2y - c1y) + Math.hypot(x - c2x, y - c2y);
  const n = Math.max(4, Math.min(80, Math.ceil(len / 3)));
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push(
      u * u * u * x0 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x,
      u * u * u * y0 + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y,
    );
  }
}

/** Minimal SVG-like path: M L Q C Z, absolute coordinates, returns flat polylines. */
export function path(d: string): Poly[] {
  const tok = d.match(/[MLQCZ]|-?\d*\.?\d+(?:e-?\d+)?/gi) ?? [];
  const out: Poly[] = [];
  let cur: Poly = [];
  let i = 0, cx = 0, cy = 0, sx = 0, sy = 0;
  const num = () => parseFloat(tok[i++]);
  let cmd = 'M';
  while (i < tok.length) {
    if (/[MLQCZ]/i.test(tok[i])) cmd = tok[i++].toUpperCase();
    if (cmd === 'M') {
      if (cur.length) out.push(cur);
      cx = num(); cy = num(); sx = cx; sy = cy; cur = [cx, cy]; cmd = 'L';
    } else if (cmd === 'L') {
      cx = num(); cy = num(); cur.push(cx, cy);
    } else if (cmd === 'Q') {
      const qx = num(), qy = num(), x = num(), y = num();
      cubicPts(cur, cx, cy, cx + (2 / 3) * (qx - cx), cy + (2 / 3) * (qy - cy), x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y), x, y);
      cx = x; cy = y;
    } else if (cmd === 'C') {
      const a = num(), b = num(), c = num(), e = num(), x = num(), y = num();
      cubicPts(cur, cx, cy, a, b, c, e, x, y);
      cx = x; cy = y;
    } else if (cmd === 'Z') {
      cur.push(sx, sy); cx = sx; cy = sy;
    }
  }
  if (cur.length) out.push(cur);
  return out;
}

export function ellipse(cx: number, cy: number, rx: number, ry: number, rot = 0): Poly {
  const n = Math.max(12, Math.min(160, Math.ceil((rx + ry) * 0.9)));
  const p: Poly = [];
  const c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const x = Math.cos(t) * rx, y = Math.sin(t) * ry;
    p.push(cx + x * c - y * s, cy + x * s + y * c);
  }
  return p;
}

/** Reverse a polygon's winding so it cuts a hole when filled with its outer shape. */
export function hole(p: Poly): Poly {
  const r: Poly = [];
  for (let i = p.length - 2; i >= 0; i -= 2) r.push(p[i], p[i + 1]);
  return r;
}

export function rect(x: number, y: number, w: number, h: number): Poly {
  return [x, y, x + w, y, x + w, y + h, x, y + h];
}

/** Closed smooth curve through the points (Catmull-Rom → cubic Bézier). */
export function blob(pts: number[], tension = 1): Poly {
  const n = pts.length >> 1;
  const out: Poly = [pts[0], pts[1]];
  for (let i = 0; i < n; i++) {
    const p0 = (i - 1 + n) % n, p1 = i, p2 = (i + 1) % n, p3 = (i + 2) % n;
    const x0 = pts[2 * p0], y0 = pts[2 * p0 + 1], x1 = pts[2 * p1], y1 = pts[2 * p1 + 1];
    const x2 = pts[2 * p2], y2 = pts[2 * p2 + 1], x3 = pts[2 * p3], y3 = pts[2 * p3 + 1];
    const k = tension / 6;
    cubicPts(out, x1, y1, x1 + (x2 - x0) * k, y1 + (y2 - y0) * k, x2 - (x3 - x1) * k, y2 - (y3 - y1) * k, x2, y2);
  }
  return out;
}

/** Open smooth curve through the points (for strokes). */
export function curve(pts: number[], tension = 1): Poly {
  const n = pts.length >> 1;
  if (n < 3) return pts.slice();
  const out: Poly = [pts[0], pts[1]];
  const P = (i: number) => {
    const j = Math.max(0, Math.min(n - 1, i));
    return [pts[2 * j], pts[2 * j + 1]];
  };
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = P(i - 1), [x1, y1] = P(i), [x2, y2] = P(i + 1), [x3, y3] = P(i + 2);
    const k = tension / 6;
    cubicPts(out, x1, y1, x1 + (x2 - x0) * k, y1 + (y2 - y0) * k, x2 - (x3 - x1) * k, y2 - (y3 - y1) * k, x2, y2);
  }
  return out;
}

function ccw(p: Poly): Poly {
  let a = 0;
  const n = p.length >> 1;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    a += p[2 * i] * p[2 * j + 1] - p[2 * j] * p[2 * i + 1];
  }
  if (a >= 0) return p;
  const r: Poly = [];
  for (let i = n - 1; i >= 0; i--) r.push(p[2 * i], p[2 * i + 1]);
  return r;
}

/**
 * Stroke a polyline with round joins and caps. `w` is the width, or a function
 * of t∈[0,1] along the line for tapered ink strokes. Output polygons all wind
 * the same way so the non-zero fill unions them.
 */
export function stroke(line: Poly, w: number | ((t: number) => number)): Poly[] {
  const n = line.length >> 1;
  const out: Poly[] = [];
  const W = typeof w === 'number' ? () => w : w;
  if (n === 1) { out.push(ccw(ellipse(line[0], line[1], W(0) / 2, W(0) / 2))); return out; }
  // cumulative length for t
  const L: number[] = [0];
  for (let i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot(line[2 * i] - line[2 * i - 2], line[2 * i + 1] - line[2 * i - 1]));
  const total = L[n - 1] || 1;
  for (let i = 0; i < n; i++) {
    const r = W(L[i] / total) / 2;
    if (r > 0.15) out.push(ccw(ellipse(line[2 * i], line[2 * i + 1], r, r)));
  }
  for (let i = 0; i < n - 1; i++) {
    const ax = line[2 * i], ay = line[2 * i + 1], bx = line[2 * i + 2], by = line[2 * i + 3];
    const d = Math.hypot(bx - ax, by - ay);
    if (d < 1e-6) continue;
    const nx = -(by - ay) / d, ny = (bx - ax) / d;
    const ra = W(L[i] / total) / 2, rb = W(L[i + 1] / total) / 2;
    out.push(ccw([ax + nx * ra, ay + ny * ra, bx + nx * rb, by + ny * rb, bx - nx * rb, by - ny * rb, ax - nx * ra, ay - ny * ra]));
  }
  return out;
}

/** Union of circles: the building block of cushion stuffing clouds. */
export function circles(list: number[]): Poly[] {
  const out: Poly[] = [];
  for (let i = 0; i < list.length; i += 3) out.push(ccw(ellipse(list[i], list[i + 1], list[i + 2], list[i + 2])));
  return out;
}

export function translate(polys: Poly[], dx: number, dy: number): Poly[] {
  return polys.map((p) => p.map((v, i) => (i & 1 ? v + dy : v + dx)));
}

export function transform(polys: Poly[], cx: number, cy: number, s: number, rot: number, dx = 0, dy = 0): Poly[] {
  const c = Math.cos(rot) * s, si = Math.sin(rot) * s;
  return polys.map((p) => {
    const q: Poly = [];
    for (let i = 0; i < p.length; i += 2) {
      const x = p[i] - cx, y = p[i + 1] - cy;
      q.push(cx + dx + x * c - y * si, cy + dy + x * si + y * c);
    }
    return q;
  });
}
