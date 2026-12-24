// Cuts the hills out of paper. Every grid triangle is sliced along the contour lines that cross it: the
// tops become flat layers, and along each contour stands a thin wall, the edge of the sheet above.
import { CELL, COLUMNS, LAYER, ROWS, SEA } from './map-sheet.js';
import { SEA_ID } from './rivers-run-to-the-sea.js';

const ACROSS = COLUMNS + 1;
/** Bytes per corner: map x, y (1/20 m), cell column and row, height and smooth height (1/100 m), then four small numbers. */
export const LAND_STRIDE = 16;
/** The land is drawn in square tiles this many cells wide, so what the camera cannot see is skipped. */
export const TILE = 25;

function cornerWriter(corners) {
  let bytes = new ArrayBuffer(corners * LAND_STRIDE);
  let words = new Uint16Array(bytes);
  let signed = new Int16Array(bytes);
  let small = new Int8Array(bytes);
  let count = 0;
  return {
    put(x, y, i, j, top, h, a, b, c, d) {
      if ((count + 1) * LAND_STRIDE > bytes.byteLength) {
        const bigger = new ArrayBuffer(bytes.byteLength * 2);
        new Uint8Array(bigger).set(new Uint8Array(bytes));
        bytes = bigger;
        words = new Uint16Array(bytes);
        signed = new Int16Array(bytes);
        small = new Int8Array(bytes);
      }
      const w = count * 8;
      words[w] = Math.round(x * 20);
      words[w + 1] = Math.round(y * 20);
      words[w + 2] = i;
      words[w + 3] = j;
      signed[w + 4] = Math.round(top * 100);
      signed[w + 5] = Math.round(h * 100);
      const s = count * LAND_STRIDE + 12;
      small[s] = a;
      small[s + 1] = b;
      small[s + 2] = c;
      small[s + 3] = d;
      count += 1;
    },
    size: () => count,
    done: () => ({ data: new Uint8Array(bytes, 0, count * LAND_STRIDE), count }),
  };
}

/** The part of a polygon of [x, y, h] corners on one side of a height. */
function slice(polygon, height, keepAbove) {
  const kept = [];
  for (let n = 0; n < polygon.length; n += 1) {
    const p = polygon[n];
    const q = polygon[(n + 1) % polygon.length];
    const pIn = keepAbove ? p[2] >= height : p[2] <= height;
    const qIn = keepAbove ? q[2] >= height : q[2] <= height;
    if (pIn) kept.push(p);
    if (pIn !== qIn) {
      const t = (height - p[2]) / (q[2] - p[2]);
      kept.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, height]);
    }
  }
  return kept;
}

/** Where a contour enters and leaves a triangle. */
function crossing(triangle, height) {
  const ends = [];
  for (let n = 0; n < 3; n += 1) {
    const p = triangle[n];
    const q = triangle[(n + 1) % 3];
    if (p[2] < height === q[2] < height) continue;
    const t = (height - p[2]) / (q[2] - p[2]);
    ends.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
  }
  return ends;
}

/** The layered land as triangles ready for the graphics card. */
export function cutLayers(heights) {
  const out = cornerWriter(1400000);
  const downhill = (x, y) => {
    const i = Math.min(COLUMNS - 1, Math.max(1, Math.round(x / CELL)));
    const j = Math.min(ROWS - 1, Math.max(1, Math.round(y / CELL)));
    const k = j * ACROSS + i;
    const gx = heights[k - 1] - heights[k + 1];
    const gy = heights[k - ACROSS] - heights[k + ACROSS];
    const size = Math.hypot(gx, gy) || 1;
    return [Math.round((gx / size) * 127), Math.round((gy / size) * 127)];
  };
  const cutCell = (i, j) => {
    const k = j * ACROSS + i;
    const [x0, y0, x1, y1] = [i * CELL, j * CELL, (i + 1) * CELL, (j + 1) * CELL];
    const nw = [x0, y0, heights[k]];
    const ne = [x1, y0, heights[k + 1]];
    const se = [x1, y1, heights[k + ACROSS + 1]];
    const sw = [x0, y1, heights[k + ACROSS]];
    for (const triangle of [[nw, ne, se], [nw, se, sw]]) {
      const low = Math.floor(Math.min(triangle[0][2], triangle[1][2], triangle[2][2]) / LAYER);
      const high = Math.floor(Math.max(triangle[0][2], triangle[1][2], triangle[2][2]) / LAYER);
      for (let layer = low; layer <= high; layer += 1) {
        let top = triangle;
        if (layer > low) top = slice(top, layer * LAYER, true);
        if (layer < high) top = slice(top, (layer + 1) * LAYER, false);
        for (let n = 1; n < top.length - 1; n += 1) {
          for (const p of [top[0], top[n], top[n + 1]]) out.put(p[0], p[1], i, j, layer * LAYER, p[2], 0, 0, 0, 0);
        }
        if (layer === low) continue;
        const ends = crossing(triangle, layer * LAYER);
        if (ends.length < 2) continue;
        const [p, q] = ends;
        const np = downhill(p[0], p[1]);
        const nq = downhill(q[0], q[1]);
        const [foot, brim] = [(layer - 1) * LAYER, layer * LAYER];
        for (const [e, n, up] of [[p, np, 0], [q, nq, 0], [q, nq, 1], [p, np, 0], [q, nq, 1], [p, np, 1]]) out.put(e[0], e[1], i, j, up ? brim : foot, brim, n[0], n[1], 1, up * 127);
      }
    }
  };
  const tiles = [];
  for (let tj = 0; tj < ROWS; tj += TILE) {
    for (let ti = 0; ti < COLUMNS; ti += TILE) {
      const first = out.size();
      for (let j = tj; j < Math.min(ROWS, tj + TILE); j += 1) for (let i = ti; i < Math.min(COLUMNS, ti + TILE); i += 1) cutCell(i, j);
      tiles.push({ x: (ti + TILE / 2) * CELL, y: (tj + TILE / 2) * CELL, first, count: out.size() - first });
    }
  }
  return { ...out.done(), tiles };
}

/** Flat sheets of water over every cell that lies below its river or below the sea. */
export function layWater(heights, rivers) {
  const out = cornerWriter(200000);
  for (let j = 0; j < ROWS; j += 1) {
    for (let i = 0; i < COLUMNS; i += 1) {
      const k = j * ACROSS + i;
      const corners = [k, k + 1, k + ACROSS + 1, k + ACROSS];
      const lowest = Math.min(...corners.map((c) => heights[c]));
      const river = Math.max(...corners.map((c) => (rivers.away[c] < 30 ? rivers.river[c] : -1)));
      const run = Math.min(...corners.map((c) => rivers.run[c]));
      const flowing = river >= 0 && Math.max(...corners.map((c) => rivers.level[c])) > SEA + 0.4;
      const levels = corners.map((c) => (flowing && rivers.river[c] === river ? rivers.level[c] : SEA));
      if (lowest > Math.max(...levels)) continue;
      const spots = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
      for (const n of [0, 1, 2, 0, 2, 3]) {
        const depth = levels[n] - heights[corners[n]];
        out.put(spots[n][0] * CELL, spots[n][1] * CELL, i, j, levels[n], Math.min(300, flowing ? rivers.run[corners[n]] / 10 : run / 10), flowing ? river : SEA_ID, Math.max(-127, Math.min(127, Math.round(depth * 10))), 0, 0);
      }
    }
  }
  return out.done();
}
