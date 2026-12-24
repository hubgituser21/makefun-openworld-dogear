// The height of the land: raw ground, cut by rivers, levelled under places, laid flat at the sheet's
// margin, and then read as a stack of paper layers. Feet and hills ask the same triangles.
import { CELL, COLUMNS, DEEP, LAYER, MARGIN, ROWS, SEA, WIDE, clamp, ease, mix } from './3-km-by-2-km.js';
import { PLACES } from './24-landmarks-9-towns.js';
import { mapRivers, settleRivers } from './rivers-run-to-the-sea.js';
import { rawGround } from './six-regions.js';

const ACROSS = COLUMNS + 1;

/** Twice as many points along a line, on a smooth curve (a cubic spline) through the neighbourhood. */
function refine(read, points, write) {
  const at = (i) => read(clamp(i, 0, points - 1));
  for (let i = 0; i < points; i += 1) {
    write(i * 2, (at(i - 1) + 4 * at(i) + at(i + 1)) / 6);
    if (i < points - 1) write(i * 2 + 1, (at(i - 1) + 23 * at(i) + 23 * at(i + 1) + at(i + 2)) / 48);
  }
}

/** The bare ground, worked out at every second corner and drawn through with curves: no hill has a kink. */
function drawBareGround() {
  const [wide, deep] = [COLUMNS / 2 + 1, ROWS / 2 + 1];
  const rough = new Float32Array(wide * deep);
  for (let j = 0; j < deep; j += 1) for (let i = 0; i < wide; i += 1) rough[j * wide + i] = rawGround(i * CELL * 2, j * CELL * 2);
  const rows = new Float32Array(ACROSS * deep);
  for (let j = 0; j < deep; j += 1) refine((i) => rough[j * wide + i], wide, (i, h) => (rows[j * ACROSS + i] = h));
  const heights = new Float32Array(ACROSS * (ROWS + 1));
  for (let i = 0; i < ACROSS; i += 1) refine((j) => rows[j * ACROSS + i], deep, (j, h) => (heights[j * ACROSS + i] = h));
  return heights;
}

/** Rub the land once with a thumb: every corner takes a little from its neighbours. */
function rubSmooth(heights) {
  const before = heights.slice();
  for (let j = 1; j < ROWS; j += 1) {
    for (let i = 1; i < COLUMNS; i += 1) {
      const k = j * ACROSS + i;
      const near = before[k - 1] + before[k + 1] + before[k - ACROSS] + before[k + ACROSS];
      const corners = before[k - ACROSS - 1] + before[k - ACROSS + 1] + before[k + ACROSS - 1] + before[k + ACROSS + 1];
      heights[k] = before[k] * 0.25 + near * 0.125 + corners * 0.0625;
    }
  }
}

/** Print the whole country: corner heights, and where the rivers run. */
export function printHills() {
  const heights = drawBareGround();
  settleRivers(rawGround);
  const rivers = mapRivers();
  for (const place of PLACES) place.ground = place.stands ?? Math.max(SEA + 5, levelOf(place));
  for (let j = 0; j <= ROWS; j += 1) {
    for (let i = 0; i <= COLUMNS; i += 1) {
      const k = j * ACROSS + i;
      const x = i * CELL;
      const y = j * CELL;
      let h = heights[k];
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
  rubSmooth(heights);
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
  const d = 7.5;
  out.x = (smoothHeight(heights, x + d, y) - smoothHeight(heights, x - d, y)) / (2 * d);
  out.y = (smoothHeight(heights, x, y + d) - smoothHeight(heights, x, y - d)) / (2 * d);
  return out;
}
