// Cuts the hills out of paper. Every grid triangle is sliced along the contour lines that cross it: the
// tops become flat layers, and along each contour stands a thin wall, the edge of the sheet above.
import { CELL, COLUMNS, LAYER, ROWS, SEA, clamp } from './3-km-by-2-km.js';
import { SEA_ID } from './rivers-run-to-the-sea.js';

const ACROSS = COLUMNS + 1;
/**
 * Bytes per corner: map x, y (1/20 m), cell column and row, layer and smooth height (1/100 m), then the
 * slope of the smooth hill (1/50), whether it is a cut edge, and how far up that edge.
 */
export const LAND_STRIDE = 16;
export const SLOPE_SCALE = 50;
/** The land is drawn in square tiles this many cells wide, so what the camera cannot see is skipped. */
export const TILE = 50;

function cornerWriter(corners) {
  let room = corners;
  let words = new Uint16Array(room * 8);
  let signed = new Int16Array(words.buffer);
  let small = new Int8Array(words.buffer);
  let count = 0;
  return {
    put(x, y, i, j, top, h, a, b, c, d) {
      if (count === room) {
        room *= 2;
        const bigger = new Uint16Array(room * 8);
        bigger.set(words);
        words = bigger;
        signed = new Int16Array(words.buffer);
        small = new Int8Array(words.buffer);
      }
      const w = count * 8;
      words[w] = x * 20 + 0.5;
      words[w + 1] = y * 20 + 0.5;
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
    done: () => ({ data: new Uint8Array(words.buffer, 0, count * LAND_STRIDE), count }),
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

/** The slope of the hill at every corner, and a reader that bends smoothly between corners. */
function slopeReader(heights) {
  const east = new Float32Array(heights.length);
  const south = new Float32Array(heights.length);
  for (let j = 0; j <= ROWS; j += 1) {
    for (let i = 0; i <= COLUMNS; i += 1) {
      const k = j * ACROSS + i;
      const [w, e] = [i > 0 ? k - 1 : k, i < COLUMNS ? k + 1 : k];
      const [n, s] = [j > 0 ? k - ACROSS : k, j < ROWS ? k + ACROSS : k];
      east[k] = (heights[e] - heights[w]) / (CELL * (e - w));
      south[k] = (heights[s] - heights[n]) / ((CELL * (s - n)) / ACROSS);
    }
  }
  const out = [0, 0];
  const pack = (v) => clamp(Math.round(v * SLOPE_SCALE), -127, 127);
  return (x, y) => {
    const i = Math.min(COLUMNS - 1, Math.floor(x / CELL));
    const j = Math.min(ROWS - 1, Math.floor(y / CELL));
    const u = x / CELL - i;
    const v = y / CELL - j;
    const k = j * ACROSS + i;
    const [a, b, c, d] = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v];
    out[0] = pack(east[k] * a + east[k + 1] * b + east[k + ACROSS] * c + east[k + ACROSS + 1] * d);
    out[1] = pack(south[k] * a + south[k + 1] * b + south[k + ACROSS] * c + south[k + ACROSS + 1] * d);
    return out;
  };
}

/** The layered land as triangles ready for the graphics card. */
export function cutLayers(heights) {
  const out = cornerWriter(3200000);
  const slopeTo = slopeReader(heights);
  const layerOf = (k) => Math.floor(heights[k] / LAYER);
  const putTop = (p, i, j, layer) => {
    const s = slopeTo(p[0], p[1]);
    out.put(p[0], p[1], i, j, layer * LAYER, p[2], s[0], s[1], 0, 0);
  };
  const cutTriangle = (triangle, i, j) => {
    const [h0, h1, h2] = [triangle[0][2], triangle[1][2], triangle[2][2]];
    const low = Math.floor(Math.min(h0, h1, h2) / LAYER);
    const high = Math.floor(Math.max(h0, h1, h2) / LAYER);
    for (let layer = low; layer <= high; layer += 1) {
      let top = triangle;
      if (layer > low) top = slice(top, layer * LAYER, true);
      if (layer < high) top = slice(top, (layer + 1) * LAYER, false);
      for (let n = 1; n < top.length - 1; n += 1) for (const p of [top[0], top[n], top[n + 1]]) putTop(p, i, j, layer);
      if (layer === low) continue;
      const ends = crossing(triangle, layer * LAYER);
      if (ends.length < 2) continue;
      const brim = layer * LAYER;
      for (const [e, up] of [[ends[0], 0], [ends[1], 0], [ends[1], 1], [ends[0], 0], [ends[1], 1], [ends[0], 1]]) {
        const s = slopeTo(e[0], e[1]);
        out.put(e[0], e[1], i, j, up ? brim : brim - LAYER, brim, s[0], s[1], 1, up * 127);
      }
    }
  };
  const corner = (i, j) => [i * CELL, j * CELL, heights[j * ACROSS + i]];
  const cutSquare = (i, j, size) => {
    const [nw, ne, se, sw] = [corner(i, j), corner(i + size, j), corner(i + size, j + size), corner(i, j + size)];
    cutTriangle([nw, ne, se], i, j);
    cutTriangle([nw, se, sw], i, j);
  };
  /** Four squares that no contour touches are one flat piece of paper. */
  const isFlat = (i, j) => {
    const layer = layerOf(j * ACROSS + i);
    for (let dj = 0; dj <= 2; dj += 1) for (let di = 0; di <= 2; di += 1) if (layerOf((j + dj) * ACROSS + i + di) !== layer) return false;
    return true;
  };
  const tiles = [];
  for (let tj = 0; tj < ROWS; tj += TILE) {
    for (let ti = 0; ti < COLUMNS; ti += TILE) {
      const first = out.size();
      for (let j = tj; j < tj + TILE; j += 2) {
        for (let i = ti; i < ti + TILE; i += 2) {
          if (isFlat(i, j)) cutSquare(i, j, 2);
          else for (const [di, dj] of [[0, 0], [1, 0], [0, 1], [1, 1]]) cutSquare(i + di, j + dj, 1);
        }
      }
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
      const flowing = river >= 0 && Math.max(...corners.map((c) => rivers.level[c])) > SEA + 0.4;
      const levels = corners.map((c) => (flowing && rivers.river[c] === river ? rivers.level[c] : SEA));
      if (lowest > Math.max(...levels)) continue;
      const spots = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
      for (const n of [0, 1, 2, 0, 2, 3]) {
        const depth = levels[n] - heights[corners[n]];
        out.put(spots[n][0] * CELL, spots[n][1] * CELL, i, j, levels[n], Math.min(300, rivers.run[corners[n]] / 10), flowing ? river : SEA_ID, clamp(Math.round(depth * 10), -127, 127), 0, 0);
      }
    }
  }
  return out.done();
}
