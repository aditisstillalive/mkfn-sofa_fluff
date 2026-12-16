// stuffing.ts — exploded cushion fluff (cloud clumps, wisps, drifting tufts)
// and the gutted polka-dot seat cushion lying on the rug.
import { Canvas, type Poly, type RGB, hex, rng, circles, stroke, curve, blob, linear, ellipse } from './raster.ts';
import { INK, inked, line, softShadow, clipped, outline } from './toon.ts';
import { SOFA, polkaDots } from './room.ts';

export const FLUFF = {
  edge: hex('#8f88ad'),
  shade: hex('#d5d0e6'),
  mid: hex('#ece9f3'),
  lit: hex('#fffefa'),
};

export type Clump = { x: number; y: number; r: number; seed: number; flat?: number; shadow?: boolean };

/** Circles for one clump of stuffing: a lumpy cloud wider than tall. */
function clumpCircles(c: Clump): number[] {
  const R = rng(c.seed);
  const flat = c.flat ?? 0.72;
  const out: number[] = [c.x, c.y, c.r * 0.62];
  const n = 6 + Math.floor(c.r / 9);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + R() * 0.6;
    const d = c.r * (0.42 + R() * 0.3);
    out.push(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d * flat, c.r * (0.28 + R() * 0.22));
  }
  return out;
}

/** Draw a batch of clumps so their outlines merge into one continuous mass. */
export function drawFluff(cv: Canvas, clumps: Clump[], opts: { shadow?: number; edgeW?: number } = {}): void {
  if (!clumps.length) return;
  const all: number[][] = clumps.map(clumpCircles);
  const ew = opts.edgeW ?? 2.6;
  if (opts.shadow) {
    const sh: Poly[] = [];
    clumps.forEach((c) => sh.push(ellipse(c.x + c.r * 0.1, c.y + c.r * 0.55, c.r * 1.05, c.r * 0.32)));
    softShadow(cv, sh, 8, opts.shadow);
  }
  // ink edge = circles a touch larger, then the body over it
  const edge: number[] = [], body: number[] = [], mid: number[] = [], lit: number[] = [];
  for (const cs of all) for (let i = 0; i < cs.length; i += 3) {
    const [x, y, r] = [cs[i], cs[i + 1], cs[i + 2]];
    edge.push(x, y, r + ew);
    body.push(x, y, r);
    mid.push(x - r * 0.1, y - r * 0.14, r * 0.84);
    lit.push(x - r * 0.24, y - r * 0.3, r * 0.56);
  }
  cv.fill(circles(edge), FLUFF.edge);
  cv.fill(circles(body), FLUFF.shade);
  cv.fill(circles(mid), FLUFF.mid);
  cv.fill(circles(lit), FLUFF.lit);
  // fibrous wisps poking out of each clump
  clumps.forEach((c, k) => {
    const R = rng(c.seed * 31 + k);
    const n = 3 + Math.floor(c.r / 12);
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2;
      const x0 = c.x + Math.cos(a) * c.r * 0.7, y0 = c.y + Math.sin(a) * c.r * 0.55;
      const len = c.r * (0.35 + R() * 0.35);
      const bend = (R() - 0.5) * 1.2;
      const pts = curve([x0, y0, x0 + Math.cos(a + bend * 0.5) * len * 0.6, y0 + Math.sin(a + bend * 0.5) * len * 0.6, x0 + Math.cos(a + bend) * len, y0 + Math.sin(a + bend) * len]);
      cv.fill(stroke(pts, (t) => Math.max(0.5, (1 - t) * Math.min(4, c.r * 0.09))), i & 1 ? FLUFF.lit : FLUFF.shade);
    }
  });
}

/** A loose single tuft drifting in the air, with a little motion swoosh. */
export function drawTuft(cv: Canvas, x: number, y: number, r: number, seed: number, swoosh = true): void {
  drawFluff(cv, [{ x, y, r, seed, flat: 0.8 }], { edgeW: 2 });
  if (swoosh) {
    const R = rng(seed + 99);
    const side = R() < 0.5 ? -1 : 1;
    line(cv, [x + side * r * 1.3, y + r * 0.9, x + side * r * 1.9, y + r * 1.6, x + side * r * 2.1, y + r * 2.6], 2.2, hex('#ffffff'));
  }
}

/**
 * The victim: a flattened seat cushion lying on the rug, ripped open along the
 * top with stuffing erupting out of the gash.
 */
export function drawGuttedCushion(cv: Canvas): void {
  const sh = [ellipse(255, 872, 205, 34)];
  softShadow(cv, sh, 12, 0.55);
  // deflated, slumped cushion body (tilted, saggy corners)
  const body = blob([70, 790, 160, 760, 300, 742, 430, 752, 448, 800, 440, 862, 330, 884, 170, 888, 82, 872, 62, 832], 0.8);
  inked(cv, body, linear(60, 740, 120, 900, [[0, SOFA.light], [0.5, SOFA.coral], [1, SOFA.shade]]), 5.5, INK, 9);
  clipped(cv, [body], () => {
    polkaDots(cv, 40, 720, 470, 900, 34, 5.5, SOFA.dot, 0.25);
    // front face darker band = cushion thickness
    cv.fill([blob([60, 845, 250, 858, 450, 836, 450, 900, 60, 900], 0.6)], SOFA.deep, 0.45);
  });
  // welt piping along the top edge
  line(cv, [86, 806, 170, 780, 300, 764, 420, 772], 2.6, SOFA.deep);
  // the gash: a dark jagged mouth with torn fabric flaps
  const gash = [130, 800, 160, 786, 190, 798, 222, 778, 258, 794, 292, 772, 330, 790, 366, 774, 392, 796, 360, 828, 320, 818, 280, 836, 238, 822, 196, 836, 160, 822];
  cv.fill([gash], hex('#4a1a26'));
  outline(cv, gash, 3.2, INK, 2);
  // flaps of torn fabric curling outward
  for (const [x, y, dx, dy] of [[160, 786, -22, -34], [292, 772, 8, -40], [366, 774, 34, -26], [238, 822, -10, 34]]) {
    const flap = [x - 14, y, x + 14, y, x + dx + 6, y + dy, x + dx - 8, y + dy * 0.8];
    inked(cv, flap, SOFA.light, 2.6);
    clipped(cv, [flap], () => polkaDots(cv, x - 40, y - 60, x + 50, y + 50, 26, 4, SOFA.dot));
  }
  // stringy threads
  for (const [x, y, ex, ey] of [[196, 836, 188, 866], [330, 790, 352, 752], [130, 800, 104, 786]]) {
    line(cv, [x, y, (x + ex) / 2 + 6, (y + ey) / 2, ex, ey], 1.6, hex('#f5d9c4'));
  }
}

/** Every clump of stuffing in the scene, layered back to front. */
export const ERUPTION: Clump[] = [
  // the plume bursting from the gash
  { x: 200, y: 790, r: 40, seed: 1 },
  { x: 262, y: 772, r: 52, seed: 2 },
  { x: 330, y: 786, r: 42, seed: 3 },
  { x: 236, y: 728, r: 44, seed: 4 },
  { x: 296, y: 716, r: 38, seed: 5 },
  { x: 262, y: 676, r: 32, seed: 6 },
];

export const FLOOR_PILES: Clump[] = [
  { x: 96, y: 900, r: 34, seed: 21 },
  { x: 140, y: 930, r: 40, seed: 22 },
  { x: 420, y: 896, r: 36, seed: 23 },
  { x: 470, y: 930, r: 32, seed: 24 },
  { x: 530, y: 960, r: 38, seed: 25 },
  { x: 860, y: 946, r: 36, seed: 26 },
  { x: 940, y: 900, r: 30, seed: 27 },
  { x: 300, y: 950, r: 30, seed: 28 },
  { x: 700, y: 968, r: 40, seed: 29 },
  { x: 990, y: 960, r: 34, seed: 30 },
  { x: 40, y: 980, r: 38, seed: 31 },
];

export const SOFA_FLUFF: Clump[] = [
  { x: 210, y: 588, r: 34, seed: 41 },
  { x: 290, y: 580, r: 40, seed: 42 },
  { x: 380, y: 590, r: 30, seed: 43 },
  { x: 452, y: 586, r: 26, seed: 44 },
];

export const AIRBORNE: [number, number, number][] = [
  [120, 380, 18], [330, 330, 22], [420, 240, 14], [460, 120, 18], [360, 470, 13],
  [70, 560, 16], [930, 330, 15], [960, 650, 18], [520, 520, 12], [384, 182, 12],
  [600, 80, 12], [770, 600, 14], [40, 290, 10], [340, 112, 10], [880, 760, 12],
];

export function fluffPalette(): RGB[] { return [FLUFF.edge, FLUFF.shade, FLUFF.mid, FLUFF.lit]; }
void INK;
