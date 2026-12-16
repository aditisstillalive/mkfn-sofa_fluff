// retriever.ts — the suspect: a golden retriever sitting tall, chest puffed,
// snout in the air and eyes shut in serene innocence, while the evidence
// (fluff on the nose and tail, a scrap of polka-dot fabric on the lip) gives it away.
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

  /* ---------- cream chest bib, puffed out proudly ---------- */
  const bibCore = blob(X([716, 352, 782, 398, 816, 480, 808, 580, 772, 680, 704, 730, 640, 692, 620, 590, 628, 490, 660, 410]), 0.9);
  const bib = furry(bibCore, 17, 12, [[0.1, 0.95]], 15);
  inked(cv, bib, radial(700 + OX, 480, 260, [[0, GOLD.cream], [0.6, GOLD.pale], [1, GOLD.light]]), 4, INK, 7);
  clipped(cv, [bib], () => {
    softPaint(cv, [ellipse(790 + OX, 560, 46, 160)], 24, GOLD.light, 0.55);
    furTexture(cv, [620, 360, 800, 730], 110, [0, 1], [hex('#ffffff'), GOLD.light], 13, 24);
  });
  for (const [x, y] of [[700, 470], [736, 540], [690, 610], [748, 620], [712, 410]]) ink(cv, [x - 13, y - 8, x, y + 6, x + 12, y - 8], 2.2, GOLD.shade);

  /* ---------- near front leg + front paws ---------- */
  const nearLeg = furry(blob(X([700, 660, 770, 650, 782, 770, 778, 888, 712, 894, 704, 770]), 0.8), 7, 14, [[0.6, 0.95]], 11);
  inked(cv, nearLeg, linear(700 + OX, 0, 782 + OX, 0, [[0, GOLD.light], [0.6, GOLD.base], [1, GOLD.shade]]), 4.5, INK, 8);
  clipped(cv, [nearLeg], () => furTexture(cv, [700, 650, 785, 890], 34, [0, 1], [GOLD.light, GOLD.shade], 15, 20));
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
  ink(cv, [716, 438, 718, 452], 2.6);
  inked(cv, ellipse(718 + OX, 466, 15, 15), radial(712 + OX, 460, 20, [[0, hex('#ffe9a0')], [1, hex('#d79b2a')]]), 3);
  cv.fill([ellipse(714 + OX, 461, 4, 3)], hex('#fffbe8'), 0.9);

  /* ---------- head: broad skull, blocky retriever muzzle, snout in the air ---------- */
  // The head group is drawn in its own frame, scaled up about the jaw so the
  // cartoon head is big and charming without crowding the speech balloon.
  const HS = 1.18, PX = 800, PY = 340;
  const Hb = (a: number[]): number[] => a.map((v, i) => (i & 1 ? PY + (v - PY) * HS : PX + (v - PX) * HS));
  const Hm = (a: number[]): number[] => X(Hb(a));
  const hx = (x: number) => PX + (x - PX) * HS + OX, hy = (y: number) => PY + (y - PY) * HS;
  const hink = (pts: number[], w: number, c: RGB = INK, smooth = true) => line(cv, Hm(pts), w * HS, c, smooth);
  const headCore = blob(Hm([
    548, 330, 550, 262, 582, 216, 636, 194, 692, 204, 728, 236, 772, 220, 818, 204, 848, 202,
    868, 222, 868, 262, 842, 292, 802, 318, 768, 346, 724, 372, 662, 388, 600, 382, 562, 362,
  ]), 0.9);
  const head = furry(headCore, 8, 21, [[0.84, 0.98]], 11);
  inked(cv, head, radial(hx(630), hy(260), 260, [[0, GOLD.pale], [0.45, GOLD.light], [0.8, GOLD.base], [1, GOLD.shade]]), 5, INK, 11);
  clipped(cv, [head], () => {
    softPaint(cv, [blob(Hm([736, 252, 820, 214, 868, 224, 852, 284, 790, 328, 750, 310]))], 14, GOLD.cream, 0.85);
    softPaint(cv, [blob(Hm([650, 376, 724, 364, 780, 340, 790, 400, 650, 420]))], 18, GOLD.shade, 0.6);
    furTexture(cv, Hb([548, 200, 720, 380]), 70, [-1, 0.5], [GOLD.light, GOLD.shade], 22, 20);
  });
  // the stop: where the forehead breaks into the muzzle
  hink([714, 226, 730, 238, 750, 236], 2.6, GOLD.deep);
  // nose: a big shiny gumdrop at the tip of the upturned snout
  const nose = blob(Hm([828, 202, 858, 192, 884, 208, 884, 238, 860, 252, 832, 238]), 0.9);
  inked(cv, nose, radial(hx(852), hy(210), 46, [[0, hex('#5a4036')], [1, hex('#1e1411')]]), 3, INK, 13);
  cv.fill([ellipse(hx(850), hy(206), 9, 5, -0.35)], hex('#d8c8c0'), 0.85);
  // smug closed-mouth smile, corner tucked up
  hink([868, 258, 842, 284, 810, 304, 784, 316], 3.4);
  hink([784, 316, 772, 310, 770, 298], 3.2);
  // the evidence: a scrap of polka-dot fabric caught at the lip
  // (a ragged torn rag dangling from the mouth corner, stuffing still clinging)
  const scrap = Hm([776, 306, 794, 310, 800, 326, 808, 334, 800, 344, 806, 360, 794, 366, 790, 352, 780, 362, 776, 346, 768, 340, 772, 324]);
  inked(cv, scrap, linear(hx(770), hy(306), hx(806), hy(366), [[0, SOFA.light], [1, SOFA.shade]]), 2.6, INK, 17);
  clipped(cv, [scrap], () => polkaDots(cv, hx(760), hy(296), hx(815), hy(370), 15, 3.4, SOFA.dot));
  drawFluff(cv, [{ x: hx(770), y: hy(318), r: 11, seed: 58, flat: 0.8 }], { edgeW: 1.8 });
  hink([800, 364, 802, 378, 797, 390], 1.4, hex('#f5d9c4'));
  // blush on the cheek
  softPaint(cv, [ellipse(hx(752), hy(292), 24, 13, -0.3)], 8, hex('#f08a7a'), 0.45);
  // closed eye: a contented arc with lashes, under a high innocent brow
  hink([680, 272, 698, 258, 718, 256, 732, 266], 4.4);
  for (const [x, y, dx, dy] of [[684, 268, -9, 6], [692, 262, -7, 9], [702, 258, -3, 10]]) hink([x, y, x + dx, y + dy], 2.2, INK, false);
  hink([670, 230, 688, 214, 712, 210, 734, 220], 4, INK);
  // floppy ear with a wavy feathered edge
  const earCore = blob(Hm([590, 232, 646, 236, 678, 296, 684, 376, 664, 440, 622, 458, 586, 424, 574, 346, 576, 278]), 0.9);
  const ear = furry(earCore, 10, 31, [[0.3, 0.85]], 12);
  inked(cv, ear, linear(hx(576), hy(236), hx(670), hy(450), [[0, GOLD.base], [1, GOLD.ear]]), 4.5, INK, 19);
  clipped(cv, [ear], () => {
    softPaint(cv, [ellipse(hx(592), hy(320), 20, 92)], 14, GOLD.light, 0.6);
    furTexture(cv, Hb([570, 240, 690, 460]), 44, [0, 1], [GOLD.shade, GOLD.light], 33, 26);
  });

  /* ---------- incriminating fluff stuck on the dog ---------- */
  drawFluff(cv, [{ x: hx(872), y: hy(188), r: 20, seed: 51, flat: 0.8 }], { edgeW: 2 });
  drawFluff(cv, [{ x: hx(630), y: hy(196), r: 25, seed: 52, flat: 0.7 }], { edgeW: 2 });
  drawFluff(cv, [
    { x: 404 + OX, y: 676, r: 19, seed: 57 },
    { x: 630 + OX, y: 448, r: 13, seed: 53 },
    { x: 750 + OX, y: 600, r: 14, seed: 54 },
    { x: 748 + OX, y: 884, r: 15, seed: 55 },
    { x: 660 + OX, y: 880, r: 12, seed: 56 },
  ], { edgeW: 2 });
}
