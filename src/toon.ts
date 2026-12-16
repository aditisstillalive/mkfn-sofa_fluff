// toon.ts — cartoon finishing helpers: ink outlines, furry silhouettes, soft shadows.
import { Canvas, type Paint, type Poly, type RGB, blur, hex, rng, stroke, curve, blob } from './raster.ts';

export const INK = hex('#3a2217');

/** Ink a closed outline with a gently swelling pen (looks brushed, not mechanical). */
export function outline(cv: Canvas, poly: Poly, w: number, ink: RGB = INK, seed = 1): void {
  const closed = poly.concat([poly[0], poly[1], poly[2] ?? poly[0], poly[3] ?? poly[1]]);
  const ph = seed * 1.7;
  cv.fill(stroke(closed, (t) => w * (0.75 + 0.35 * Math.sin(t * 17 + ph) * Math.sin(t * 5 + ph))), ink);
}

/** Ink an open line, tapered at both ends like a brush stroke. */
export function line(cv: Canvas, pts: number[], w: number, ink: RGB = INK, smooth = true): void {
  const p = smooth ? curve(pts) : pts;
  cv.fill(stroke(p, (t) => w * Math.max(0.18, Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.6)), ink);
}

/** Fill a shape and ink its outline. */
export function inked(cv: Canvas, poly: Poly, paint: Paint, w = 5, ink: RGB = INK, seed = 1): void {
  cv.fill([poly], paint);
  if (w > 0) outline(cv, poly, w, ink, seed);
}

/**
 * Roughen a smooth closed outline into fur: between t0..t1 (fractions of the
 * perimeter) it pushes out pointed tufts along the outward normal.
 */
export function furry(poly: Poly, tuft: number, seed: number, ranges: [number, number][] = [[0, 1]], spacing = 0): Poly {
  const n = poly.length >> 1;
  const L: number[] = [0];
  for (let i = 1; i <= n; i++) {
    const j = i % n;
    L.push(L[i - 1] + Math.hypot(poly[2 * j] - poly[2 * i - 2], poly[2 * j + 1] - poly[2 * i - 1]));
  }
  const total = L[n];
  const step = Math.max(spacing, tuft * 2.3);
  const R = rng(seed);
  // signed area tells which side is outward
  let area = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += poly[2 * i] * poly[2 * j + 1] - poly[2 * j] * poly[2 * i + 1]; }
  const sgn = area > 0 ? -1 : 1;
  const at = (d: number): [number, number, number, number] => {
    d = ((d % total) + total) % total;
    let i = 0;
    while (i < n - 1 && L[i + 1] < d) i++;
    const j = (i + 1) % n;
    const seg = L[i + 1] - L[i] || 1, u = (d - L[i]) / seg;
    const ax = poly[2 * i], ay = poly[2 * i + 1], bx = poly[2 * j], by = poly[2 * j + 1];
    const dx = (bx - ax) / seg, dy = (by - ay) / seg;
    return [ax + (bx - ax) * u, ay + (by - ay) * u, dy * sgn, -dx * sgn];
  };
  const inRange = (t: number) => ranges.some(([a, b]) => t >= a && t <= b);
  const out: Poly = [];
  let st = step;
  for (let d = 0; d < total; d += st) {
    const t = d / total;
    const [x, y] = at(d);
    out.push(x, y);
    // irregular locks: varied width and height, with the odd smooth gap
    st = step * (0.65 + R() * 0.8);
    if (inRange(t) && R() > 0.18) {
      // one lock of fur: rises along the edge, tip combed back
      const h = tuft * (0.55 + R() * 0.95);
      const lean = 0.45 + R() * 0.6;
      const [mx, my, mnx, mny] = at(d + st * 0.78);
      const tx = -mny, ty = mnx;
      out.push(mx + mnx * h + tx * h * lean, my + mny * h + ty * h * lean);
    } else {
      const [mx, my] = at(d + st * 0.5);
      out.push(mx, my);
    }
  }
  // soften the joins but keep the lock tips pointed: brushed fur, not a saw blade
  return blob(out, 0.8);
}

/** Soft blurred shadow of shapes, multiplied into the canvas. */
export function softShadow(cv: Canvas, polys: Poly[], radius: number, strength: number, tint: RGB = hex('#1c1a33')): void {
  const m = blur(cv.mask(polys), cv.W, cv.H, radius);
  cv.shadeMask(m, tint, strength);
}

/** Soft blurred paint of shapes (glows, rim light, shading inside a clip). */
export function softPaint(cv: Canvas, polys: Poly[], radius: number, color: Paint, opacity: number): void {
  const m = blur(cv.mask(polys), cv.W, cv.H, radius);
  cv.paintMask(m, color, opacity);
}

/** Run fn with every fill clipped to the given shapes. */
export function clipped(cv: Canvas, polys: Poly[], fn: () => void): void {
  const prev = cv.clip;
  const m = cv.mask(polys);
  if (prev) for (let i = 0; i < m.length; i++) m[i] *= prev[i];
  cv.clip = m;
  fn();
  cv.clip = prev;
}
