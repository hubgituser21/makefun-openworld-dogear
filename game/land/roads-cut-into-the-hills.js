// Road-building. A road does not climb every layer it meets: its own height is evened out along its
// length, and the hillside is cut or banked to meet it, so it runs as a smooth ribbon up the slope.
import { CELL, COLUMNS, ROWS, clamp, ease, mix } from './3-km-by-2-km.js';
import { smoothHeight } from './hills-of-stacked-paper.js';

const EVERY = 4;
/** The road looks this many metres back and ahead when it evens out its climb. */
const EVEN_OVER = 64;
const BED = 7.5;
const BANK = 30;

function walkLine(line) {
  const spots = [];
  for (let n = 1; n < line.length; n += 1) {
    const [a, b] = [line[n - 1], line[n]];
    const steps = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / EVERY));
    for (let i = n === 1 ? 0 : 1; i <= steps; i += 1) spots.push([a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps]);
  }
  return spots;
}

/** Running averages that shrink towards both ends, so a road still meets the one it joins. */
function evenOut(climb) {
  let line = climb;
  for (let pass = 0; pass < 2; pass += 1) {
    const sums = [0];
    for (const h of line) sums.push(sums[sums.length - 1] + h);
    line = line.map((_, i) => {
      const reach = Math.min(i, line.length - 1 - i, Math.round(EVEN_OVER / EVERY));
      return (sums[i + reach + 1] - sums[i - reach]) / (2 * reach + 1);
    });
  }
  return line;
}

/** Cut every road into `heights`, leaving river banks as the river made them. */
export function cutRoadsIn(heights, rivers, roads) {
  const across = COLUMNS + 1;
  const cells = Math.ceil(BANK / CELL);
  for (const road of roads) {
    const spots = walkLine(road.line);
    const climb = evenOut(spots.map(([x, y]) => smoothHeight(heights, x, y)));
    const near = new Map();
    spots.forEach(([x, y], n) => {
      const ci = Math.round(x / CELL);
      const cj = Math.round(y / CELL);
      for (let j = clamp(cj - cells, 0, ROWS); j <= clamp(cj + cells, 0, ROWS); j += 1) {
        for (let i = clamp(ci - cells, 0, COLUMNS); i <= clamp(ci + cells, 0, COLUMNS); i += 1) {
          const away = Math.hypot(i * CELL - x, j * CELL - y);
          if (away > BANK) continue;
          const k = j * across + i;
          const known = near.get(k);
          if (!known || away < known.away) near.set(k, { away, level: climb[n] });
        }
      }
    });
    for (const [k, { away, level }] of near) {
      const cut = (1 - ease(BED, BANK, away)) * ease(10, 30, rivers.away[k]);
      heights[k] = mix(heights[k], level, cut);
    }
  }
}
