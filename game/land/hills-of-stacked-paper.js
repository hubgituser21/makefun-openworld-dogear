// The height of the land: raw ground, cut by rivers, levelled under places, laid flat at the sheet's
// margin, and then read as a stack of paper layers. Feet and hills ask the same triangles.
import { CELL, COLUMNS, DEEP, LAYER, MARGIN, ROWS, SEA, WIDE, clamp, ease, mix } from './map-sheet.js';
import { PLACES } from './places-with-names.js';
import { mapRivers, settleRivers } from './rivers-run-to-the-sea.js';
import { rawGround } from './six-regions.js';

const ACROSS = COLUMNS + 1;

/** Print the whole country: corner heights, and where the rivers run. */
export function printHills() {
  const heights = new Float32Array(ACROSS * (ROWS + 1));
  settleRivers(rawGround);
  const rivers = mapRivers();
  for (const place of PLACES) place.ground = place.stands ?? Math.max(SEA + 5, levelOf(place));
  for (let j = 0; j <= ROWS; j += 1) {
    for (let i = 0; i <= COLUMNS; i += 1) {
      const k = j * ACROSS + i;
      const x = i * CELL;
      const y = j * CELL;
      let h = rawGround(x, y);
      for (const place of PLACES) {
        const d = Math.hypot(x - place.x, y - place.y);
        // Levelled a little wider than the place itself, so its name can be read on flat paper.
        const flat = place.flat + 26;
        if (d < flat + 90) h = mix(place.ground + 0.6, h, ease(flat, flat + 90, d));
      }
      if (rivers.river[k] >= 0) {
        const away = rivers.away[k];
        const level = rivers.level[k];
        // The bed runs a little past the water's edge, so the river lies on it like a cut strip of paper.
        const bank = Math.max(h, level + 2.4);
        h = away < 11 ? mix(level - 5.5, level - 0.7, ease(-9, 5, away)) : mix(level - 0.7, bank, ease(11, 72, away));
      }
      const border = Math.min(x, y, WIDE - x, DEEP - y);
      heights[k] = mix(7, h, ease(MARGIN - 6, MARGIN + 40, border));
    }
  }
  return { heights, rivers };
}

function levelOf(place) {
  let sum = 0;
  for (let i = 0; i < 9; i += 1) sum += rawGround(place.x + ((i % 3) - 1) * place.flat * 0.6, place.y + (Math.floor(i / 3) - 1) * place.flat * 0.6);
  return sum / 9;
}

/** The smooth height at (x, y), on the very triangle that is drawn there. */
export function smoothHeight(heights, x, y) {
  const gx = clamp(x / CELL, 0, COLUMNS - 1e-4);
  const gy = clamp(y / CELL, 0, ROWS - 1e-4);
  const i = Math.floor(gx);
  const j = Math.floor(gy);
  const u = gx - i;
  const v = gy - j;
  const k = j * ACROSS + i;
  const nw = heights[k];
  const se = heights[k + ACROSS + 1];
  if (u > v) {
    const ne = heights[k + 1];
    return nw + (ne - nw) * u + (se - ne) * v;
  }
  const sw = heights[k + ACROSS];
  return nw + (se - sw) * u + (sw - nw) * v;
}

/** The top of the paper layer at (x, y). */
export function layerHeight(heights, x, y) {
  return Math.floor(smoothHeight(heights, x, y) / LAYER) * LAYER;
}

/** Where a foot rests: on the layer, already lifting towards the next one just before its edge. */
export function footHeight(heights, x, y) {
  const h = smoothHeight(heights, x, y) / LAYER;
  const layer = Math.floor(h);
  return (layer + ease(0.72, 1, h - layer)) * LAYER;
}

/** Which way is uphill and how steep, as a gradient in map metres. */
export function slopeAt(heights, x, y, out) {
  const d = CELL * 0.75;
  out.x = (smoothHeight(heights, x + d, y) - smoothHeight(heights, x - d, y)) / (2 * d);
  out.y = (smoothHeight(heights, x, y + d) - smoothHeight(heights, x, y - d)) / (2 * d);
  return out;
}
