// retriever.ts — the suspect: a golden retriever sitting tall, chest puffed,
// facing us in a 3/4 view with wide innocent eyes glancing up and away, while
// the evidence (fluff on the nose, head and tail, a polka-dot scrap hanging
// from the lip) gives it away.
import { Canvas, type Poly, type RGB, hex, blob, ellipse, linear, radial, stroke, curve, rng } from './raster.ts';
import { INK, inked, line, furry, softShadow, softPaint, clipped } from './toon.ts';
import { SOFA, polkaDots } from './room.ts';
import { drawFluff } from './stuffing.ts';

export const GOLD = {
  base: hex('#e2a04b'),
  light: hex('#f3c57a'),
  pale: hex('#f9dfa6'),
  cream: hex('#fbe9c3'),
  shade: hex('#bb7431'),
  deep: hex('#8e5021'),
  ear: hex('#c97d33'),
};

/** Where the dog sits: every coordinate below is relative to this x offset. */
const OX = 40;
const X = (a: number[]): number[] => a.map((v, i) => (i & 1 ? v : v + OX));

/** Short tapered fur strokes clipped inside a part, combed along dir. */
function furTexture(cv: Canvas, box: number[], n: number, dir: [number, number], colors: RGB[], seed: number, len = 22): void {
  const [x0, y0, x1, y1] = X(box);
  const R = rng(seed);
  const polys: Poly[][] = colors.map(() => []);
  for (let i = 0; i < n; i++) {
    const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0);
    const l = len * (0.6 + R() * 0.7);
    const a = Math.atan2(dir[1], dir[0]) + (R() - 0.5) * 0.5;
    const bend = (R() - 0.5) * 0.6;
    const pts = curve([x, y, x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5, x + Math.cos(a + bend) * l, y + Math.sin(a + bend) * l]);
    polys[i % colors.length].push(...stroke(pts, (t) => 3 * (1 - t) + 0.4));
  }
  polys.forEach((p, k) => cv.fill(p, colors[k], 0.5));
}

const ink = (cv: Canvas, pts: number[], w: number, c: RGB = INK, smooth = true) => line(cv, X(pts), w, c, smooth);

export function drawRetriever(cv: Canvas): void {
  /* ---------- floor shadow ---------- */
  softShadow(cv, [ellipse(650 + OX, 906, 240, 34)], 14, 0.6);

  /* ---------- tail: a feathered plume raised high, wagging (guilty dogs wag) ---------- */
  const tailCore = blob(X([520, 870, 462, 846, 420, 800, 396, 742, 392, 690, 404, 664, 420, 690, 434, 744, 468, 790, 530, 820]), 0.9);
  const tail = furry(tailCore, 15, 77, [[0.08, 0.52]], 14);
  inked(cv, tail, linear(400 + OX, 680, 520 + OX, 860, [[0, GOLD.pale], [0.5, GOLD.light], [1, GOLD.base]]), 4.2, INK, 2);
  clipped(cv, [tail], () => furTexture(cv, [380, 660, 530, 880], 50, [-0.5, -1], [GOLD.light, GOLD.shade], 78, 24));
  // wag marks
  ink(cv, [376, 676, 364, 700, 366, 726], 3.4);
  ink(cv, [352, 664, 338, 694, 342, 728], 3);

  /* ---------- torso: pear-shaped, wide at the haunches, chest pushed forward ---------- */
  const torsoCore = blob(X([
    598, 330, 552, 384, 512, 470, 484, 580, 468, 700, 470, 800, 494, 874, 560, 906,
    730, 906, 800, 890, 826, 820, 814, 720, 796, 640, 790, 560, 802, 470, 786, 396, 730, 350,
  ]), 0.9);
  const torso = furry(torsoCore, 6, 5, [[0.1, 0.34]], 11);
  inked(cv, torso, radial(560 + OX, 450, 520, [[0, GOLD.light], [0.55, GOLD.base], [1, GOLD.shade]]), 5, INK, 4);
  clipped(cv, [torso], () => {
    softPaint(cv, [blob(X([760, 560, 840, 640, 850, 910, 720, 920, 700, 700]))], 30, GOLD.shade, 0.55);
    softPaint(cv, [ellipse(530 + OX, 520, 50, 150, -0.25)], 30, GOLD.pale, 0.5);
    furTexture(cv, [460, 360, 830, 900], 200, [-0.2, 1], [GOLD.light, GOLD.shade, GOLD.pale], 6);
  });

  /* ---------- haunch (rear thigh, toward the back of the dog) and back paw ---------- */
  const thigh = furry(blob(X([480, 720, 548, 680, 624, 720, 640, 812, 610, 884, 520, 900, 476, 846])), 8, 8, [[0.75, 1]], 12);
  inked(cv, thigh, radial(540 + OX, 740, 190, [[0, GOLD.light], [0.6, GOLD.base], [1, GOLD.shade]]), 4.5, INK, 5);
  clipped(cv, [thigh], () => furTexture(cv, [470, 680, 640, 900], 50, [0.4, 1], [GOLD.light, GOLD.shade], 9));
  inked(cv, blob(X([520, 900, 560, 884, 604, 886, 616, 906, 566, 916, 524, 912]), 0.8), linear(0, 884, 0, 916, [[0, GOLD.light], [1, GOLD.base]]), 4, INK, 6);
  for (const tx of [574, 596]) ink(cv, [tx, 912, tx + 2, 899], 2.4);

  /* ---------- far front leg (mostly hidden behind the near one) ---------- */
  const farLeg = blob(X([640, 640, 690, 640, 692, 770, 690, 888, 640, 892, 636, 770]), 0.8);
  inked(cv, farLeg, linear(636 + OX, 0, 692 + OX, 0, [[0, GOLD.base], [1, GOLD.shade]]), 4.2, INK, 3);

  /* ---------- near front leg: rises out of the shoulder, its top hidden under the bib ---------- */
  const nearLeg = furry(blob(X([704, 600, 760, 588, 784, 680, 778, 888, 712, 894, 702, 720]), 0.8), 4.5, 14, [[0.66, 0.9]], 12);
  inked(cv, nearLeg, linear(700 + OX, 0, 782 + OX, 0, [[0, GOLD.light], [0.6, GOLD.base], [1, GOLD.shade]]), 4.5, INK, 8);
  clipped(cv, [nearLeg], () => furTexture(cv, [700, 600, 785, 890], 40, [0, 1], [GOLD.light, GOLD.shade], 15, 20));

  /* ---------- cream chest bib, centred under the chin and puffed out proudly ---------- */
  const bibCore = blob([740, 356, 814, 390, 850, 470, 848, 572, 812, 668, 740, 716, 668, 672, 632, 572, 636, 470, 670, 392], 0.9);
  const bib = furry(bibCore, 17, 12, [[0.06, 0.97]], 15);
  inked(cv, bib, radial(726, 480, 250, [[0, GOLD.cream], [0.6, GOLD.pale], [1, GOLD.light]]), 4, INK, 7);
  clipped(cv, [bib], () => {
    softPaint(cv, [ellipse(836, 560, 40, 150)], 24, GOLD.light, 0.55);
    softPaint(cv, [ellipse(700, 470, 60, 70)], 30, hex('#fff7e4'), 0.6);
    furTexture(cv, [590, 360, 810, 720], 110, [0, 1], [hex('#ffffff'), GOLD.light], 13, 24);
  });
  for (const [x, y] of [[700, 480], [770, 500], [740, 560], [690, 600], [796, 600], [744, 640]]) line(cv, [x - 13, y - 8, x, y + 6, x + 12, y - 8], 2.2, GOLD.shade);

  /* ---------- front paws ---------- */
  for (const [px, py, rx] of [[664, 896, 38], [748, 900, 46]] as const) {
    const paw = blob(X([px - rx, py + 6, px - rx * 0.7, py - 14, px, py - 18, px + rx * 0.75, py - 12, px + rx, py + 6, px, py + 16]));
    inked(cv, paw, linear(0, py - 18, 0, py + 16, [[0, GOLD.light], [1, GOLD.base]]), 4.2, INK, px);
    for (const k of [-0.35, 0.05, 0.42]) ink(cv, [px + rx * k, py + 13, px + rx * k + 1, py - 1], 2.4);
  }

  /* ---------- teal collar with a gold tag, tucked under the raised chin ---------- */
  const band = curve(X([566, 404, 640, 430, 720, 432, 790, 410]));
  cv.fill(stroke(band, 30), INK);
  cv.fill(stroke(band, 22), linear(0, 400, 0, 440, [[0, hex('#3fb7a8')], [1, hex('#1f7f78')]]));
  line(cv, X([600, 414, 660, 430, 730, 428]), 2.2, hex('#8fe0d4'));
  // gold tag hanging at the front of the collar
  line(cv, [682, 430, 682, 440], 2.6);
  inked(cv, ellipse(682, 454, 15, 15), radial(676, 448, 20, [[0, hex('#ffe9a0')], [1, hex('#d79b2a')]]), 3);
  cv.fill([ellipse(678, 449, 4, 3)], hex('#fffbe8'), 0.9);

  /* ---------- head: 3/4 front view, facing us with wide innocent eyes ---------- */
  // Drawn in plain canvas coordinates. The skull sits over the centre of the chest; the
  // rounded snout points a little to our right, toward the rising whistle notes.
  const a = (pts: number[], w: number, c: RGB = INK, smooth = true) => line(cv, pts, w, c, smooth);
  // far ear: a small flap peeking out behind the skull
  const farEar = furry(blob([806, 176, 846, 190, 870, 236, 866, 290, 842, 300, 826, 252], 0.9), 7, 35, [[0.3, 0.7]], 11);
  inked(cv, farEar, linear(820, 180, 860, 300, [[0, GOLD.base], [1, GOLD.ear]]), 4.2, INK, 35);
  // skull
  const skullCore = blob([
    640, 168, 700, 146, 768, 152, 820, 184, 846, 236, 844, 288, 818, 334,
    762, 374, 690, 386, 628, 362, 598, 304, 602, 232,
  ], 0.9);
  const skull = furry(skullCore, 8, 21, [[0.62, 0.8]], 11);
  inked(cv, skull, radial(690, 210, 230, [[0, GOLD.pale], [0.45, GOLD.light], [0.82, GOLD.base], [1, GOLD.shade]]), 5, INK, 11);
  clipped(cv, [skull], () => {
    softPaint(cv, [ellipse(720, 350, 110, 34)], 18, GOLD.shade, 0.5);
    furTexture(cv, [560, 150, 790, 360], 60, [0.2, 1], [GOLD.light, GOLD.shade], 22, 18);
  });
  // rounded retriever snout, cream, pushed a little toward our right
  const muzzle = blob([712, 292, 752, 270, 808, 268, 850, 288, 862, 322, 842, 356, 796, 370, 742, 364, 712, 338], 0.9);
  inked(cv, muzzle, radial(790, 300, 90, [[0, GOLD.cream], [0.7, GOLD.pale], [1, GOLD.light]]), 4.4, INK, 12);
  clipped(cv, [muzzle], () => softPaint(cv, [ellipse(790, 372, 80, 22)], 12, GOLD.light, 0.7));
  // whisker dots
  for (const [x, y] of [[748, 318], [762, 330], [744, 336], [842, 316], [848, 330]]) cv.fill([ellipse(x, y, 2.4, 2.4)], GOLD.shade);
  // nose: a big shiny gumdrop at the front of the snout
  const nose = blob([794, 280, 822, 270, 850, 276, 856, 294, 836, 312, 814, 312, 796, 298], 0.9);
  inked(cv, nose, radial(818, 282, 44, [[0, hex('#5a4036')], [1, hex('#1e1411')]]), 3, INK, 13);
  cv.fill([ellipse(816, 282, 9, 4.5, -0.2)], hex('#d8c8c0'), 0.85);
  // smug mouth: a line from the nose down to a tucked-up corner on our left
  a([826, 312, 826, 330], 3);
  a([826, 330, 808, 344, 786, 348, 764, 340], 3.6);
  a([764, 340, 756, 332, 757, 322], 3.2);
  a([826, 330, 840, 338, 852, 332], 3);
  // the evidence: a ragged polka-dot scrap hanging from the lip corner, stuffing clinging to it
  const scrap = [756, 338, 774, 344, 784, 356, 778, 368, 788, 380, 780, 396, 768, 392, 764, 404, 752, 396, 746, 382, 740, 372, 748, 356];
  inked(cv, scrap, linear(740, 338, 788, 404, [[0, SOFA.light], [1, SOFA.shade]]), 2.8, INK, 17);
  clipped(cv, [scrap], () => polkaDots(cv, 734, 330, 795, 410, 15, 3.6, SOFA.dot));
  drawFluff(cv, [{ x: 748, y: 346, r: 10, seed: 58, flat: 0.8 }], { edgeW: 1.8 });
  // frayed threads trailing from the torn edge
  for (const [tx, ty, dx, dy] of [[766, 402, 4, 16], [752, 396, -6, 14], [782, 394, 8, 12]]) a([tx, ty, tx + dx * 0.4, ty + dy * 0.6, tx + dx, ty + dy], 1.6, hex('#f7e3d0'));
  // blush
  softPaint(cv, [ellipse(670, 316, 24, 12, -0.1)], 8, hex('#f08a7a'), 0.5);
  softPaint(cv, [ellipse(848, 262, 12, 8)], 6, hex('#f08a7a'), 0.4);
  // wide innocent eyes glancing up and away from the cushion (pupils up-right)
  for (const [ex, ey, rx, ry] of [[686, 240, 25, 28], [778, 234, 20, 26]] as const) {
    inked(cv, ellipse(ex, ey, rx, ry), radial(ex - 4, ey + 6, ry * 1.3, [[0, hex('#ffffff')], [1, hex('#f1e6d6')]]), 3.6);
    clipped(cv, [ellipse(ex, ey, rx, ry)], () => {
      cv.fill([ellipse(ex + rx * 0.32, ey - ry * 0.34, rx * 0.62, rx * 0.66)], hex('#5b3218'));
      cv.fill([ellipse(ex + rx * 0.34, ey - ry * 0.36, rx * 0.36, rx * 0.38)], hex('#1c120d'));
      cv.fill([ellipse(ex + rx * 0.16, ey - ry * 0.56, rx * 0.17, rx * 0.17)], hex('#ffffff'));
      cv.fill([ellipse(ex + rx * 0.5, ey - ry * 0.12, rx * 0.08, rx * 0.08)], hex('#ffffff'), 0.9);
    });
    a([ex - rx * 1.02, ey - ry * 0.2, ex - rx * 0.5, ey - ry * 0.95, ex + rx * 0.4, ey - ry * 1.0, ex + rx * 1.0, ey - ry * 0.3], 4.6);
  }
  // brows hiked up high, inner ends raised: the picture of innocence
  a([650, 210, 666, 194, 690, 186, 714, 192], 6.5);
  a([756, 190, 774, 182, 794, 186, 806, 200], 5.6);
  // near ear: a floppy feathered flap that ends at the collar
  const earCore = blob([640, 180, 612, 190, 586, 236, 574, 306, 580, 370, 602, 410, 634, 414, 652, 380, 654, 300, 656, 226], 0.9);
  const ear = furry(earCore, 10, 31, [[0.12, 0.6]], 12);
  inked(cv, ear, linear(590, 190, 640, 414, [[0, GOLD.base], [1, GOLD.ear]]), 4.5, INK, 19);
  clipped(cv, [ear], () => {
    softPaint(cv, [ellipse(600, 300, 16, 80)], 14, GOLD.light, 0.6);
    furTexture(cv, [530, 190, 620, 414], 40, [0, 1], [GOLD.shade, GOLD.light], 33, 24);
  });

  /* ---------- incriminating fluff stuck on the dog ---------- */
  drawFluff(cv, [{ x: 836, y: 268, r: 14, seed: 51, flat: 0.8 }], { edgeW: 2 });
  drawFluff(cv, [{ x: 712, y: 150, r: 24, seed: 52, flat: 0.7 }], { edgeW: 2 });
  drawFluff(cv, [
    { x: 404 + OX, y: 676, r: 19, seed: 57 },
    { x: 770 + OX, y: 494, r: 13, seed: 53 },
    { x: 750 + OX, y: 600, r: 14, seed: 54 },
    { x: 748 + OX, y: 884, r: 15, seed: 55 },
    { x: 660 + OX, y: 880, r: 12, seed: 56 },
  ], { edgeW: 2 });
}
