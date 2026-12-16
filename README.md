# mkfn-sofa_fluff

[![make.fun · u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1](https://make.fun/badge/u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1.svg)](https://make.fun/bounty/u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1)
[![rank](https://make.fun/badge/u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1/aditisstillalive/mkfn-sofa_fluff/rank.svg)](https://make.fun/bounty/u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1)
[![reward](https://make.fun/badge/u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1/aditisstillalive/mkfn-sofa_fluff/reward.svg)](https://make.fun/bounty/u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1)

**"Cushion? What cushion?"**: an editorial cartoon painted entirely in code. A golden
retriever sits tall on the rug, chest puffed, snout in the air and eyes shut in serene
innocence, while the polka-dot seat cushion lies gutted beside it and stuffing drifts
through the room. The evidence gives it away: fluff on its nose, a scrap of the cushion's
fabric on its lip, an empty slot on the sofa, the matching pillow still intact, yellow
evidence tents on the rug, and its own haloed "GOOD BOY" portrait on the wall.

## Run it

```sh
node main.ts                          # writes /output/entry.png (1024x1024 PNG)
ENTRY_PNG=out/entry.png node main.ts  # write somewhere else locally
```

Needs Node 22.18+ (runs the TypeScript directly). No dependencies, no assets, no network:
the program is deterministic and writes byte-identical output on every run.

## How it's drawn

| file | role |
| --- | --- |
| `main.ts` | composes the scene back-to-front and writes the PNG |
| `src/raster.ts` | anti-aliased scanline rasterizer: non-zero fills, Bézier paths, Catmull-Rom blobs, tapered strokes, gradients, clip masks, box-blur shadows |
| `src/png.ts` | PNG encoder (adaptive row filters + zlib) |
| `src/lettering.ts` | hand-inked comic lettering stroke font |
| `src/toon.ts` | cartoon finishing: brushed ink outlines, furry silhouettes, soft shadows |
| `src/room.ts` | striped wall, wood floor, navy rug, the GOOD BOY portrait, the coral polka-dot sofa with its empty slot |
| `src/stuffing.ts` | the gutted cushion and every clump of exploded stuffing |
| `src/retriever.ts` | the suspect: the golden retriever and the evidence on it |
| `src/staging.ts` | the speech balloon and the evidence markers |

## License

MIT
