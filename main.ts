// main.ts — "Sofa Fluff Denial": paints one 1024x1024 editorial cartoon of a
// golden retriever sitting proudly amid exploded sofa-cushion fluff, insisting
// it never touched the cushion, and writes it to /output/entry.png.
// Everything is drawn with the vector rasterizer in src/ — no assets, no network.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Canvas, hex } from './src/raster.ts';
import { encodePNG } from './src/png.ts';
import { drawWall, drawFloor, drawRug, drawRugBorder, drawPortrait, drawSofa } from './src/room.ts';
import { drawGuttedCushion, drawFluff, drawTuft, ERUPTION, FLOOR_PILES, SOFA_FLUFF, AIRBORNE } from './src/stuffing.ts';
import { drawRetriever } from './src/retriever.ts';
import { speechBalloon, evidenceTent } from './src/staging.ts';

const SIZE = 1024;
const OUT = process.env.ENTRY_PNG ?? '/output/entry.png';

function paint(): Canvas {
  const cv = new Canvas(SIZE, SIZE, hex('#9fc7da'));
  // set
  drawWall(cv);
  drawPortrait(cv);
  drawFloor(cv);
  drawRug(cv);
  drawRugBorder(cv);
  drawSofa(cv);
  drawFluff(cv, SOFA_FLUFF, { shadow: 0.3 });
  // the crime
  drawGuttedCushion(cv);
  drawFluff(cv, ERUPTION, { shadow: 0.2 });
  // the suspect
  drawRetriever(cv);
  drawFluff(cv, FLOOR_PILES, { shadow: 0.45 });
  for (const [i, [x, y, r]] of AIRBORNE.entries()) drawTuft(cv, x, y, r, 300 + i);
  // the case file
  evidenceTent(cv, 232, 978, 'A');
  evidenceTent(cv, 620, 986, 'B', 0.9);
  speechBalloon(cv, 812, 78, ['CUSHION?', 'WHAT CUSHION?'], 30, [872, 178], 3);
  return cv;
}

function toBytes(cv: Canvas): Uint8Array {
  const out = new Uint8Array(cv.W * cv.H * 3);
  for (let i = 0; i < out.length; i++) {
    const v = cv.px[i];
    out[i] = v <= 0 ? 0 : v >= 1 ? 255 : Math.round(v * 255);
  }
  return out;
}

const png = encodePNG(toBytes(paint()), SIZE, SIZE);
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, png);
console.log(`wrote ${OUT} (${png.length} bytes)`);
