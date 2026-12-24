// Two small printing plates the land is coloured from. The paper plate holds each region's colour and
// number; the line plate holds distances to roads, rivers and the wheel's red line, so edges stay crisp
// however close the camera comes.
import { DEEP, WIDE, clamp, ease } from '../land/3-km-by-2-km.js';
import { REGIONS, regionShares } from '../land/six-regions.js';
import { noiseAt } from '../land/seeded-noise.js';
import { RIVERS } from '../land/rivers-run-to-the-sea.js';
import { TOWNS } from '../land/24-landmarks-9-towns.js';
import { inkRgb } from './paper-palette.js';

/** Two metres to a dot. */
export const PLATE = 2;
export const PLATE_WIDE = WIDE / PLATE;
export const PLATE_DEEP = DEEP / PLATE;
/** Distances on the line plate run from 0 to this many metres. */
export const LINE_REACH = 24;

export function printPaperPlate() {
  const data = new Uint8Array(PLATE_WIDE * PLATE_DEEP * 4);
  const inks = REGIONS.map((region) => inkRgb(region.paper));
  const coarse = 4;
  const across = PLATE_WIDE / coarse + 1;
  const shares = [];
  for (let j = 0; j <= PLATE_DEEP / coarse; j += 1) for (let i = 0; i < across; i += 1) shares.push(Array.from(regionShares(i * coarse * PLATE, j * coarse * PLATE)));
  for (let j = 0; j < PLATE_DEEP; j += 1) {
    for (let i = 0; i < PLATE_WIDE; i += 1) {
      const ci = Math.floor(i / coarse);
      const cj = Math.floor(j / coarse);
      const u = i / coarse - ci;
      const v = j / coarse - cj;
      const nw = shares[cj * across + ci];
      const ne = shares[cj * across + ci + 1];
      const sw = shares[(cj + 1) * across + ci];
      const se = shares[(cj + 1) * across + ci + 1];
      const torn = 0.1 * noiseAt(i / 9, j / 9, 401);
      let best = 0;
      let second = 0;
      let most = -1;
      let next = -1;
      for (let r = 0; r < REGIONS.length; r += 1) {
        const share = (nw[r] * (1 - u) + ne[r] * u) * (1 - v) + (sw[r] * (1 - u) + se[r] * u) * v + (r % 2 ? torn : -torn) * 0.5;
        if (share > most) [next, second, most, best] = [most, best, share, r];
        else if (share > next) [next, second] = [share, r];
      }
      // Two papers meet in a narrow wash, not on a hard line.
      const over = 0.5 * (1 - ease(0, 0.09, most - next));
      const wash = 0.955 + 0.09 * noiseAt(i / 60, j / 60, 409);
      const at = (j * PLATE_WIDE + i) * 4;
      for (let c = 0; c < 3; c += 1) data[at + c] = clamp(Math.round((inks[best][c] * (1 - over) + inks[second][c] * over) * wash * 255), 0, 255);
      data[at + 3] = best * 40;
    }
  }
  return data;
}

/** Press a line of points into one channel of the plate: 255 on the line, fading to 0 at LINE_REACH. */
export function pressLine(data, channel, points, half = 0) {
  const cells = Math.ceil((LINE_REACH + half) / PLATE);
  const box = { left: PLATE_WIDE, top: PLATE_DEEP, right: 0, bottom: 0 };
  for (let n = 1; n < points.length; n += 1) {
    const [ax, ay] = points[n - 1];
    const [bx, by] = points[n];
    const [dx, dy] = [bx - ax, by - ay];
    const size = dx * dx + dy * dy || 1;
    const left = clamp(Math.floor(Math.min(ax, bx) / PLATE) - cells, 0, PLATE_WIDE - 1);
    const right = clamp(Math.ceil(Math.max(ax, bx) / PLATE) + cells, 0, PLATE_WIDE - 1);
    const top = clamp(Math.floor(Math.min(ay, by) / PLATE) - cells, 0, PLATE_DEEP - 1);
    const bottom = clamp(Math.ceil(Math.max(ay, by) / PLATE) + cells, 0, PLATE_DEEP - 1);
    box.left = Math.min(box.left, left);
    box.right = Math.max(box.right, right);
    box.top = Math.min(box.top, top);
    box.bottom = Math.max(box.bottom, bottom);
    for (let j = top; j <= bottom; j += 1) {
      for (let i = left; i <= right; i += 1) {
        const px = (i + 0.5) * PLATE;
        const py = (j + 0.5) * PLATE;
        const t = clamp(((px - ax) * dx + (py - ay) * dy) / size, 0, 1);
        const away = Math.max(0, Math.hypot(px - ax - dx * t, py - ay - dy * t) - half);
        const at = (j * PLATE_WIDE + i) * 4 + channel;
        const ink = Math.round(255 * clamp(1 - away / LINE_REACH, 0, 1));
        if (ink > data[at]) data[at] = ink;
      }
    }
  }
  return box;
}

export function printLinePlate(roads) {
  const data = new Uint8Array(PLATE_WIDE * PLATE_DEEP * 4);
  for (const road of roads) pressLine(data, 0, road.line);
  for (const river of RIVERS) pressLine(data, 1, river.line.filter((_, i) => i % 3 === 0 || i === river.line.length - 1).map((p) => [p.x, p.y]), river.half - 6);
  for (const town of TOWNS) pressLine(data, 3, [[town.x - 8, town.y], [town.x + 8, town.y]], town.flat * 0.42);
  return data;
}
