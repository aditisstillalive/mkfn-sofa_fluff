// staging.ts — editorial-cartoon cues laid over the scene: innocence twinkles,
// the whistled notes of denial, and yellow evidence tents marking the crime scene.
import { Canvas, hex, linear, path, ellipse, stroke, curve } from './raster.ts';
import { INK, inked, softShadow } from './toon.ts';
import { drawText } from './lettering.ts';

/** A four-point "innocence" twinkle, the cartoon shorthand for butter-wouldn't-melt. */
export function sparkle(cv: Canvas, x: number, y: number, r: number): void {
  const k = r * 0.22;
  const star = [x, y - r, x + k, y - k, x + r, y, x + k, y + k, x, y + r, x - k, y + k, x - r, y, x - k, y - k];
  inked(cv, star, hex('#fff6c4'), Math.max(1.6, r * 0.09));
}

/**
 * A whistled music note (single eighth, or a beamed pair) with a pale halo so it
 * reads against the wall: the innocent-whistle cartoon shorthand.
 */
export function whistleNote(cv: Canvas, x: number, y: number, s: number, pair = false, tilt = 0): void {
  const heads: [number, number][] = pair ? [[x, y], [x + 30 * s, y - 8 * s]] : [[x, y]];
  const shapes = (grow: number) => {
    const p = heads.map(([hx, hy]) => ellipse(hx, hy, 11 * s + grow, 8 * s + grow, -0.4 + tilt));
    for (const [hx, hy] of heads) p.push(...stroke([hx + 9.5 * s, hy - 3 * s, hx + 9.5 * s, hy - 46 * s], 4.2 * s + grow * 2));
    if (pair) {
      const [[ax, ay], [bx, by]] = heads;
      p.push(...stroke([ax + 9.5 * s, ay - 46 * s, bx + 9.5 * s, by - 46 * s], 9 * s + grow * 2));
    } else {
      p.push(...stroke(curve([x + 9.5 * s, y - 46 * s, x + 22 * s, y - 36 * s, x + 25 * s, y - 20 * s]), (t) => (6 * (1 - t) + 2) * s + grow * 2));
    }
    return p;
  };
  cv.fill(shapes(5 * s), hex('#fffdf2'), 0.85);
  cv.fill(shapes(0), INK);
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
