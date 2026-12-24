// Three rivers, each a line from its spring to the sea. The water only ever steps down, so the bed is
// cut into whatever ground stands in its way, and any reach can be asked how far it is from the spring.
import { CELL, COLUMNS, ROWS, SEA, WIDE, DEEP } from './3-km-by-2-km.js';

export const RIVERS = [
  {
    id: 'stitch', name: 'The Long Stitch', half: 15,
    course: [[1660, 360], [1700, 500], [1745, 640], [1690, 800], [1700, 930], [1680, 1060], [1880, 1080], [1905, 1220], [1880, 1360], [1990, 1470], [2060, 1600], [2150, 1740], [2190, 1960]],
  },
  {
    id: 'gutter', name: 'Red Gutter', half: 17,
    course: [[2890, 300], [2770, 390], [2730, 560], [2610, 700], [2640, 860], [2560, 1010], [2600, 1160], [2580, 1330], [2620, 1470], [2560, 1640], [2600, 1960]],
  },
  {
    id: 'foxbrook', name: 'Foxbrook', half: 12,
    course: [[540, 330], [470, 480], [440, 640], [390, 800], [410, 960], [460, 1110], [600, 1250], [710, 1380], [700, 1540], [620, 1700], [600, 1960]],
  },
];
export const SEA_ID = RIVERS.length;

/** A smooth line through the course points, one point every few metres, with the distance from the spring. */
function drawCourse(course) {
  const line = [];
  let travelled = 0;
  for (let i = 0; i < course.length - 1; i += 1) {
    const [p0, p1, p2, p3] = [course[Math.max(0, i - 1)], course[i], course[i + 1], course[Math.min(course.length - 1, i + 2)]];
    const steps = Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 8);
    for (let k = 0; k < steps; k += 1) {
      const t = k / steps;
      const at = [0, 1].map((n) => 0.5 * (2 * p1[n] + (p2[n] - p0[n]) * t + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * t * t + (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * t * t * t));
      const last = line[line.length - 1];
      if (last) travelled += Math.hypot(at[0] - last.x, at[1] - last.y);
      line.push({ x: at[0], y: at[1], run: travelled, level: 0 });
    }
  }
  return line;
}

/** Settle each river's water level: always a little under the raw ground, and never rising again. */
export function settleRivers(groundAt) {
  for (const river of RIVERS) {
    river.line = drawCourse(river.course);
    river.length = river.line[river.line.length - 1].run;
    let level = Infinity;
    for (const point of river.line) {
      level = Math.max(SEA, Math.min(level - 0.02, groundAt(point.x, point.y) - 5));
      point.level = level;
    }
  }
}

/**
 * For every grid corner within reach of a river: which river, how far from its middle, how far from the
 * spring and how high the water stands. Elsewhere `river` is -1.
 */
export function mapRivers(reach = 90) {
  const size = (COLUMNS + 1) * (ROWS + 1);
  const near = { river: new Int8Array(size).fill(-1), away: new Float32Array(size).fill(1e6), run: new Float32Array(size), level: new Float32Array(size) };
  const cells = Math.ceil(reach / CELL);
  RIVERS.forEach((river, id) => {
    for (const point of river.line) {
      const ci = Math.round(point.x / CELL);
      const cj = Math.round(point.y / CELL);
      for (let j = Math.max(0, cj - cells); j <= Math.min(ROWS, cj + cells); j += 1) {
        for (let i = Math.max(0, ci - cells); i <= Math.min(COLUMNS, ci + cells); i += 1) {
          const away = Math.hypot(i * CELL - point.x, j * CELL - point.y) - river.half;
          const k = j * (COLUMNS + 1) + i;
          if (away >= near.away[k]) continue;
          near.away[k] = away;
          near.river[k] = id;
          near.run[k] = point.run;
          near.level[k] = point.level;
        }
      }
    }
  });
  return near;
}

/** The nearest point of any river to (x, y): its river, metres from the bank (negative in the water) and run. */
export function nearestRiver(x, y) {
  let found = null;
  RIVERS.forEach((river, id) => {
    for (const point of river.line) {
      const away = Math.hypot(x - point.x, y - point.y) - river.half;
      if (!found || away < found.away) found = { id, away, run: point.run, level: point.level, x: point.x, y: point.y };
    }
  });
  return found;
}

export const insideSheet = (x, y) => x > 0 && y > 0 && x < WIDE && y < DEEP;
