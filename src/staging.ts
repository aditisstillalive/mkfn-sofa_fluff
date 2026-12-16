// staging.ts — editorial-cartoon cues laid over the scene: the speech balloon
// with the denial, and yellow evidence tents marking the crime scene.
import { Canvas, hex, blob, linear, path } from './raster.ts';
import { INK, inked, softShadow } from './toon.ts';
import { drawText, measure } from './lettering.ts';

/** Speech balloon: rounded cloud of text with a tail pointing at the speaker. */
export function speechBalloon(cv: Canvas, cx: number, cy: number, lines: string[], size: number, tail: [number, number], seed = 1): void {
  const lead = size * 1.5;
  const w = Math.max(...lines.map((l) => measure(l, size))) + size * 2.2;
  const h = lines.length * lead + size * 1.2;
  const x0 = cx - w / 2, y0 = cy - h / 2, x1 = cx + w / 2, y1 = cy + h / 2;
  const bal = blob([
    cx, y0 - 6, x1 - w * 0.12, y0 + 2, x1 + 8, cy - h * 0.1, x1 - 4, y1 - h * 0.12,
    cx + w * 0.18, y1 + 4, tail[0] + 20, y1 + 2, tail[0], tail[1], tail[0] - 4, y1 + 4,
    x0 + w * 0.12, y1 - 2, x0 - 8, cy + h * 0.06, x0 + w * 0.1, y0 + 4,
  ], 0.85);
  softShadow(cv, [bal.map((v, i) => v + (i & 1 ? 7 : 6))], 6, 0.3);
  inked(cv, bal, hex('#fffdf6'), 5, INK, seed);
  lines.forEach((l, i) => {
    const y = y0 + size * 0.6 + lead * i + size * 1.1;
    drawText(cv, l, cx, y, { size, color: INK, align: 'center', seed: seed * 7 + i });
  });
}

/** A four-point "innocence" twinkle, the cartoon shorthand for butter-wouldn't-melt. */
export function sparkle(cv: Canvas, x: number, y: number, r: number): void {
  const k = r * 0.22;
  const star = [x, y - r, x + k, y - k, x + r, y, x + k, y + k, x, y + r, x - k, y + k, x - r, y, x - k, y - k];
  inked(cv, star, hex('#fff6c4'), Math.max(1.6, r * 0.09));
}

/** A folded yellow crime-scene evidence marker with a letter on it. */
export function evidenceTent(cv: Canvas, x: number, y: number, letter: string, s = 1): void {
  const w = 44 * s, h = 46 * s;
  softShadow(cv, [[x - w / 2 + 6, y + 2, x + w / 2 + 10, y + 2, x + w / 2 + 4, y + 10, x - w / 2, y + 10]], 4, 0.45);
  // side face
  inked(cv, path(`M${x + w / 2},${y} L${x + w / 2 + 12 * s},${y - 4 * s} L${x + w / 2 - 2 * s},${y - h} Z`)[0], hex('#c99a12'), 2.6);
  // front face
  const front = path(`M${x - w / 2},${y} L${x + w / 2},${y} L${x + w / 2 - 6 * s},${y - h} L${x - w / 2 + 6 * s},${y - h} Z`)[0];
  inked(cv, front, linear(0, y - h, 0, y, [[0, hex('#ffd93a')], [1, hex('#f0b90b')]]), 3);
  drawText(cv, letter, x, y - 10 * s, { size: 24 * s, color: INK, align: 'center', weight: 4.2 * s, seed: 2 });
}
