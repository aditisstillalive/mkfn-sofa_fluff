// room.ts — the living room set: striped wall, wood floor, navy rug, the
// "GOOD BOY" portrait, and the coral polka-dot sofa with its empty cushion slot.
import { Canvas, type Poly, type RGB, hex, mix, rect, ellipse, blob, linear, radial, path, rng, circles, hole } from './raster.ts';
import { INK, inked, outline, line, softShadow, softPaint, clipped } from './toon.ts';
import { drawText } from './lettering.ts';

export const SOFA = {
  coral: hex('#d9545f'),
  shade: hex('#a93a4a'),
  deep: hex('#7c2638'),
  light: hex('#ef7f7f'),
  dot: hex('#fbe7cf'),
};

/** Cream polka dots inside whatever shapes are clipped, in a slightly tilted grid. */
export function polkaDots(cv: Canvas, x0: number, y0: number, x1: number, y1: number, gap: number, r: number, color: RGB, tilt = 0.12): void {
  const dots: number[] = [];
  for (let gy = y0 - gap; gy < y1 + gap; gy += gap) {
    const row = Math.round((gy - y0) / gap);
    for (let gx = x0 - gap; gx < x1 + gap; gx += gap) {
      const x = gx + (row & 1 ? gap / 2 : 0);
      dots.push(x + (gy - y0) * tilt, gy, r);
    }
  }
  cv.fill(circles(dots), color);
}

export function drawWall(cv: Canvas): void {
  const W = cv.W;
  // powder-blue wall with a warm light pool from the upper left
  cv.fill([rect(0, 0, W, 712)], linear(0, 0, 0, 712, [[0, hex('#9fc7da')], [1, hex('#86b2c9')]]));
  const stripes: Poly[] = [];
  for (let x = 18; x < W; x += 72) stripes.push(rect(x, 0, 26, 712));
  cv.fill(stripes, hex('#b2d5e5'), 0.55);
  // tiny wallpaper diamonds between stripes
  const R = rng(11);
  const dia: Poly[] = [];
  for (let x = 18 + 26 + 23; x < W; x += 72) for (let y = 30; y < 700; y += 58) {
    const yy = y + (Math.floor(x / 72) & 1 ? 29 : 0);
    dia.push([x, yy - 6, x + 4, yy, x, yy + 6, x - 4, yy]);
  }
  void R;
  cv.fill(dia, hex('#c9e2ee'), 0.8);
  softPaint(cv, [ellipse(250, 120, 330, 250)], 90, hex('#fff2d8'), 0.32);
  // baseboard
  cv.fill([rect(0, 690, W, 26)], linear(0, 690, 0, 716, [[0, hex('#f4efe4')], [1, hex('#d6cdbd')]]));
  cv.fill([rect(0, 688, W, 4)], hex('#c8bea9'));
}

export function drawFloor(cv: Canvas): void {
  const W = cv.W, H = cv.H;
  cv.fill([rect(0, 716, W, H - 716)], linear(0, 716, 0, H, [[0, hex('#a8754c')], [1, hex('#8a5937')]]));
  // planks: horizontal seams spaced wider as they come forward, staggered butt joints
  const seams: Poly[] = [];
  let y = 716, h = 22;
  const R = rng(5);
  let row = 0;
  while (y < H) {
    seams.push(rect(0, y, W, 2));
    const off = R() * 260;
    for (let x = off; x < W; x += 300 + R() * 120) seams.push(rect(x, y, 2, h));
    y += h; h *= 1.16; row++;
  }
  void row;
  cv.fill(seams, hex('#6d4127'), 0.55);
  // grain streaks
  const grain: Poly[] = [];
  for (let i = 0; i < 90; i++) {
    const gy = 724 + R() * (H - 724), gx = R() * W, gl = 40 + R() * 120;
    grain.push(rect(gx, gy, gl, 1.4));
  }
  cv.fill(grain, hex('#c08a5e'), 0.35);
}

/** Big oval navy rug: a dark stage so the golden dog and white fluff pop. */
export function drawRug(cv: Canvas): Poly {
  const rug = ellipse(540, 902, 545, 132);
  softShadow(cv, [ellipse(540, 908, 545, 132)], 10, 0.45);
  cv.fill([rug], radial(560, 880, 560, [[0, hex('#355681')], [0.8, hex('#273f63')], [1, hex('#1f3352')]], 0.25));
  return rug;
}

export function drawRugBorder(cv: Canvas): void {
  const ring = (rx: number, ry: number, w: number, c: RGB, o = 1) => {
    const outer = ellipse(540, 902, rx, ry);
    const inner = ellipse(540, 902, rx - w, ry - w * 0.24);
    const innerRev: Poly = [];
    for (let i = inner.length - 2; i >= 0; i -= 2) innerRev.push(inner[i], inner[i + 1]);
    cv.fill([outer, innerRev], c, o);
  };
  ring(545, 132, 22, hex('#e2ae4c'));
  ring(536, 130, 6, hex('#b4832f'), 0.8);
  ring(500, 122, 8, hex('#d9e3ef'), 0.55);
}

/** Framed portrait of the dog with a halo, captioned GOOD BOY: the dog's own PR. */
export function drawPortrait(cv: Canvas): void {
  const x = 92, y = 58, w = 200, h = 214;
  softShadow(cv, [rect(x + 8, y + 12, w, h)], 12, 0.35);
  inked(cv, rect(x, y, w, h), linear(x, y, x + w, y + h, [[0, hex('#e9b65a')], [1, hex('#b07a2c')]]), 4);
  inked(cv, rect(x + 16, y + 16, w - 32, h - 58), radial(x + w / 2, y + 80, 140, [[0, hex('#fff6dc')], [1, hex('#f0d9a8')]]), 3);
  // halo
  const hx = x + w / 2, hy = y + 44;
  softPaint(cv, [ellipse(hx, hy, 46, 12)], 8, hex('#fff1a0'), 0.9);
  cv.fill([ellipse(hx, hy, 40, 10), hole(ellipse(hx, hy, 32, 6))], hex('#f2c230'));
  outline(cv, ellipse(hx, hy, 40, 10), 2.2);
  // little front-facing golden head, eyes up to heaven
  const fx = hx, fy = y + 104;
  const earL = blob([fx - 40, fy - 26, fx - 58, fy + 6, fx - 50, fy + 40, fx - 32, fy + 20]);
  const earR = blob([fx + 40, fy - 26, fx + 58, fy + 6, fx + 50, fy + 40, fx + 32, fy + 20]);
  inked(cv, earL, hex('#c47f2e'), 2.6);
  inked(cv, earR, hex('#c47f2e'), 2.6);
  inked(cv, blob([fx, fy - 46, fx + 38, fy - 26, fx + 36, fy + 16, fx + 20, fy + 40, fx, fy + 46, fx - 20, fy + 40, fx - 36, fy + 16, fx - 38, fy - 26]), radial(fx - 10, fy - 20, 70, [[0, hex('#f6c878')], [1, hex('#de9b45')]]), 3);
  inked(cv, ellipse(fx, fy + 24, 20, 15), hex('#f7dfae'), 2.2);
  cv.fill([ellipse(fx, fy + 14, 8, 6)], INK);
  // eyes rolled upward, pious
  for (const s of [-1, 1]) {
    inked(cv, ellipse(fx + s * 15, fy - 6, 7.5, 8), hex('#ffffff'), 1.8);
    cv.fill([ellipse(fx + s * 15, fy - 10.5, 3.6, 3.6)], INK);
  }
  line(cv, [fx - 6, fy + 30, fx, fy + 34, fx + 6, fy + 30], 2.4);
  // brass plaque
  inked(cv, rect(x + 34, y + h - 36, w - 68, 24), linear(0, y + h - 36, 0, y + h - 12, [[0, hex('#f6dc8a')], [1, hex('#c99b3c')]]), 2.4);
  drawText(cv, 'GOOD BOY', x + w / 2, y + h - 17, { size: 13, color: INK, align: 'center', weight: 2.3, seed: 3 });
}

export type SofaGeom = { seatTop: number; slotX0: number; slotX1: number };

export function drawSofa(cv: Canvas): SofaGeom {
  const L = 36, Rr = 988, backTop = 300, seatTop = 548, baseTop = 622, baseBot = 772;
  // shadow on wall and floor
  softShadow(cv, [rect(L + 20, backTop + 24, Rr - L, 470)], 26, 0.32);
  softShadow(cv, [ellipse(512, 790, 500, 34)], 14, 0.45);
  // wooden legs
  for (const lx of [92, 236, 790, 934]) inked(cv, path(`M${lx - 9},${baseBot - 4} L${lx + 9},${baseBot - 4} L${lx + 6},${baseBot + 26} L${lx - 6},${baseBot + 26} Z`)[0], hex('#5b3520'), 2.5);
  // back panel
  const back = blob([L + 40, backTop + 6, 512, backTop - 14, Rr - 40, backTop + 6, Rr - 24, seatTop + 40, 512, seatTop + 50, L + 24, seatTop + 40]);
  inked(cv, back, linear(0, backTop, 0, seatTop + 40, [[0, SOFA.light], [0.35, SOFA.coral], [1, SOFA.shade]]), 5, INK, 3);
  // tufting buttons and creases
  for (let bx = 130; bx < 950; bx += 128) for (const by of [370, 452]) {
    const x = bx + (by === 452 ? 64 : 0);
    if (x > 940) continue;
    line(cv, [x - 18, by - 12, x, by, x + 18, by - 12], 2.2, SOFA.deep);
    line(cv, [x - 14, by + 14, x, by + 2, x + 14, by + 14], 2, SOFA.deep);
    inked(cv, ellipse(x, by, 6, 5), SOFA.shade, 1.6, SOFA.deep);
  }
  // base apron
  inked(cv, blob([L + 60, baseTop, 512, baseTop - 4, Rr - 60, baseTop, Rr - 54, baseBot - 2, 512, baseBot + 4, L + 54, baseBot - 2], 0.7), linear(0, baseTop, 0, baseBot, [[0, SOFA.coral], [1, SOFA.deep]]), 5, INK, 4);
  // piping line
  line(cv, [L + 70, baseTop + 18, 512, baseTop + 15, Rr - 70, baseTop + 18], 2.4, SOFA.deep);
  // EMPTY SLOT (left): the bare deck with webbing, where the cushion used to be
  const slotX0 = 150, slotX1 = 506;
  const deck = blob([slotX0, seatTop + 30, (slotX0 + slotX1) / 2, seatTop + 24, slotX1, seatTop + 30, slotX1 + 4, baseTop + 12, (slotX0 + slotX1) / 2, baseTop + 16, slotX0 - 4, baseTop + 12], 0.5);
  inked(cv, deck, linear(0, seatTop + 20, 0, baseTop + 16, [[0, hex('#7a5a4a')], [1, hex('#c9ab8c')]]), 4);
  clipped(cv, [deck], () => {
    for (let x = slotX0 + 20; x < slotX1; x += 44) cv.fill([rect(x, seatTop + 20, 18, 120)], hex('#e3cfb0'), 0.7);
    softShadow(cv, [rect(slotX0 - 30, seatTop - 40, slotX1 - slotX0 + 60, 70)], 16, 0.5);
  });
  // right seat cushion (intact) — the twin of the victim
  const cush = blob([slotX1 + 8, seatTop + 4, 700, seatTop - 8, 880, seatTop + 2, 884, baseTop + 10, 700, baseTop + 16, slotX1 + 6, baseTop + 10], 0.6);
  inked(cv, cush, linear(0, seatTop - 8, 0, baseTop + 16, [[0, SOFA.light], [1, SOFA.shade]]), 5, INK, 5);
  clipped(cv, [cush], () => polkaDots(cv, slotX1, seatTop - 20, 890, baseTop + 20, 34, 5.5, SOFA.dot));
  // rolled arms
  for (const side of [-1, 1]) {
    const cx = side < 0 ? L + 62 : Rr - 62;
    const arm = blob([cx - 64, 440, cx, 404, cx + 64, 440, cx + 58, baseBot - 6, cx, baseBot + 2, cx - 58, baseBot - 6], 0.7);
    inked(cv, arm, linear(cx - 64, 0, cx + 64, 0, side < 0 ? [[0, SOFA.light], [1, SOFA.shade]] : [[0, SOFA.coral], [1, SOFA.deep]]), 5, INK, 6 + side);
    inked(cv, ellipse(cx + side * 4, 452, 46, 34), linear(0, 420, 0, 490, [[0, SOFA.light], [1, SOFA.coral]]), 3.5);
    line(cv, [cx - 26 + side * 4, 452, cx - 8, 440, cx + 12, 446, cx + 16, 460], 2, SOFA.deep);
  }
  // intact throw pillow leaning on the right arm: same polka dots, unharmed
  const pil = blob([800, 452, 850, 438, 900, 456, 906, 520, 892, 566, 840, 572, 792, 560, 786, 506]);
  softShadow(cv, [pil], 8, 0.3);
  inked(cv, pil, linear(790, 440, 906, 572, [[0, SOFA.light], [1, SOFA.shade]]), 4.5);
  clipped(cv, [pil], () => polkaDots(cv, 780, 430, 910, 580, 30, 5, SOFA.dot, -0.2));
  line(cv, [812, 470, 846, 500, 880, 470], 2, SOFA.deep);
  return { seatTop, slotX0, slotX1 };
}

void mix;
