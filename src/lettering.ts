// lettering.ts — a hand-drawn comic lettering stroke font (caps, digits, punctuation).
// Each glyph is drawn on a 4-wide, 6-tall grid (y down) as pen strokes, then
// stroked with a round pen and a slight seeded wobble so it reads as hand-inked.
import { Canvas, type RGB, path, stroke, rng, type Poly } from './raster.ts';

const O = 'M2,0 C-0.65,0 -0.65,6 2,6 C4.65,6 4.65,0 2,0';
const P = 'M0,6 L0,0 L2.3,0 C4.3,0 4.3,3.2 2.3,3.2 L0,3.2';

const GLYPHS: Record<string, [string, number]> = {
  A: ['M0,6 L2,0 L4,6 M0.75,3.9 L3.25,3.9', 4],
  B: ['M0,3 L0,0 L2.2,0 C3.9,0 3.9,3 2.2,3 L0,3 L0,6 L2.5,6 C4.3,6 4.3,3 2.3,3', 4],
  C: ['M3.8,1 C3,-0.4 0,-0.4 0,3 C0,6.4 3,6.4 3.8,5', 4],
  D: ['M0,0 L0,6 L1.5,6 C4.4,6 4.4,0 1.5,0 L0,0', 4],
  E: ['M3.6,0 L0,0 L0,6 L3.6,6 M0,3 L2.8,3', 3.6],
  F: ['M3.6,0 L0,0 L0,6 M0,3 L2.8,3', 3.6],
  G: ['M3.8,1 C3,-0.4 0,-0.4 0,3 C0,6.4 3.7,6.4 3.9,4.1 L3.9,3.4 L2.2,3.4', 4],
  H: ['M0,0 L0,6 M4,0 L4,6 M0,3 L4,3', 4],
  I: ['M1.2,0 L1.2,6 M0,0 L2.4,0 M0,6 L2.4,6', 2.4],
  J: ['M3.4,0 L3.4,4.2 C3.4,6.5 0.2,6.5 0.1,4.6', 3.6],
  K: ['M0,0 L0,6 M3.8,0 L0,3.9 M1.3,2.6 L4,6', 4],
  L: ['M0,0 L0,6 L3.5,6', 3.5],
  M: ['M0,6 L0.2,0 L2.4,4 L4.6,0 L4.8,6', 4.8],
  N: ['M0,6 L0,0 L4,6 L4,0', 4],
  O: [O, 4],
  P: [P, 4],
  Q: [O + ' M2.5,4.3 L4.3,6.5', 4.3],
  R: [P + ' M2,3.2 L4,6', 4],
  S: ['M3.6,0.9 C3,-0.25 0.3,-0.35 0.3,1.6 C0.3,3.3 3.8,2.6 3.8,4.4 C3.8,6.4 0.8,6.45 0.1,5', 3.9],
  T: ['M0,0 L4,0 M2,0 L2,6', 4],
  U: ['M0,0 L0,4 C0,6.6 4,6.6 4,4 L4,0', 4],
  V: ['M0,0 L2,6 L4,0', 4],
  W: ['M0,0 L1.2,6 L2.5,1.6 L3.8,6 L5,0', 5],
  X: ['M0,0 L4,6 M4,0 L0,6', 4],
  Y: ['M0,0 L2,3 L4,0 M2,3 L2,6', 4],
  Z: ['M0,0 L4,0 L0,6 L4,6', 4],
  '0': [O, 4],
  '1': ['M0.6,1.2 L1.8,0 L1.8,6 M0.5,6 L3.1,6', 3.1],
  '2': ['M0.3,1.2 C0.8,-0.5 3.8,-0.4 3.7,1.7 C3.6,3.3 0.4,4.4 0,6 L3.9,6', 3.9],
  '3': ['M0.3,0.9 C1,-0.4 3.7,-0.3 3.6,1.5 C3.5,2.8 2,3 1.4,3 C2.3,3 3.9,3.2 3.9,4.5 C3.9,6.5 0.8,6.4 0.1,5.1', 3.9],
  '?': ['M0.3,1.3 C0.5,-0.45 3.7,-0.45 3.7,1.5 C3.7,2.9 2,2.9 2,4.3 M2,5.75 L2,5.85', 3.8],
  '!': ['M1,0 L1,4.2 M1,5.75 L1,5.85', 2],
  '.': ['M0.6,5.75 L0.6,5.85', 1.2],
  ',': ['M0.9,5.4 L0.4,6.7', 1.2],
  "'": ['M0.8,0 L0.5,1.6', 1.2],
  '"': ['M0.5,0 L0.3,1.6 M1.6,0 L1.4,1.6', 1.9],
  '-': ['M0.4,3.2 L3,3.2', 3.4],
  ':': ['M0.6,2.2 L0.6,2.3 M0.6,5.75 L0.6,5.85', 1.2],
  '#': ['M1.3,0.5 L0.9,5.5 M3,0.5 L2.6,5.5 M0,2 L4,2 M-0.2,4 L3.8,4', 4],
};

export type TextOpts = { size: number; color: RGB; weight?: number; align?: 'left' | 'center' | 'right'; seed?: number; tracking?: number; slant?: number };

/** Width in px of a line of text at the given cap height. */
export function measure(text: string, size: number, tracking = 1.25): number {
  const s = size / 6;
  let w = 0;
  for (const ch of text) w += ch === ' ' ? 2.6 * s : ((GLYPHS[ch]?.[1] ?? 4) + tracking) * s;
  return w - tracking * s;
}

/** Strokes for a line of hand lettering whose baseline-left (or centre/right) is at (x, y). */
export function textPolys(text: string, x: number, y: number, o: TextOpts): Poly[] {
  const s = o.size / 6, tr = o.tracking ?? 1.25, slant = o.slant ?? 0.06;
  const R = rng(o.seed ?? 7);
  const w = measure(text, o.size, tr);
  let cx = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
  const top = y - o.size;
  const out: Poly[] = [];
  const pen = o.weight ?? o.size * 0.16;
  for (const ch of text) {
    if (ch === ' ') { cx += 2.6 * s; continue; }
    const g = GLYPHS[ch];
    if (!g) { cx += 4 * s; continue; }
    // per-glyph jitter: a little bounce and tilt, like real comic lettering
    const dy = (R() - 0.5) * 0.35 * s, rot = (R() - 0.5) * 0.07;
    const gx = cx, gw = g[1] * s;
    for (const line of path(g[0])) {
      const pts: number[] = [];
      for (let i = 0; i < line.length; i += 2) {
        let lx = line[i] * s, ly = line[i + 1] * s;
        const rx = lx - gw / 2, ry = ly - o.size / 2;
        lx = gw / 2 + rx * Math.cos(rot) - ry * Math.sin(rot);
        ly = o.size / 2 + rx * Math.sin(rot) + ry * Math.cos(rot);
        pts.push(gx + lx + (o.size - ly) * slant, top + ly + dy);
      }
      out.push(...stroke(pts, (t) => pen * (0.9 + 0.12 * Math.sin(t * 3.1))));
    }
    cx += (g[1] + tr) * s;
  }
  return out;
}

export function drawText(cv: Canvas, text: string, x: number, y: number, o: TextOpts): void {
  cv.fill(textPolys(text, x, y, o), o.color);
}
