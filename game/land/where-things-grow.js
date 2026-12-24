// Scatters the small things of each region where they belong: never on a road, in a river, on a slope
// too steep to stand on, or in somebody's square.
import { DEEP, MARGIN, SEA, WIDE } from './3-km-by-2-km.js';
import { layerHeight, slopeAt } from './hills-of-stacked-paper.js';
import { LANDMARKS, START, TOWNS } from './24-landmarks-9-towns.js';
import { nearestRiver } from './rivers-run-to-the-sea.js';
import { REGIONS, regionIndexAt } from './six-regions.js';
import { noiseAt, seededRandom } from './seeded-noise.js';

const TREE_GREENS = ['#5f8f35', '#7ba544', '#4d8a5a', '#93b24a', '#3f8f7f'];
const PINE_GREENS = ['#2f8a80', '#3f9a86', '#4f8f5c', '#dfeae6'];
const WHEAT = ['#f7c456', '#f2a72c', '#fbd98a'];
const STONES = ['#f0b093', '#d9765a', '#f6c9ae'];
const ROOFS = ['#e84b35', '#1f9e96', '#f5a81c', '#e84b35', '#35508c'];

/** What grows where: how many to try, and how close to others of its kind it likes to be. */
const PLANTING = {
  wood: [{ kind: 'tree', tries: 5200, clump: 0.36, tints: TREE_GREENS, size: [0.85, 1.7] }],
  downs: [{ kind: 'sheaf', tries: 1500, clump: 0.55, tints: WHEAT, size: [0.8, 1.2] }, { kind: 'tree', tries: 900, clump: 0.62, tints: TREE_GREENS, size: [0.8, 1.3] }],
  fells: [{ kind: 'pine', tries: 2600, clump: 0.5, tints: PINE_GREENS, size: [0.8, 1.6] }],
  canyons: [{ kind: 'stone', tries: 700, clump: 0.5, tints: STONES, size: [0.7, 2.2] }, { kind: 'pine', tries: 260, clump: 0.6, tints: TREE_GREENS, size: [0.6, 0.9] }],
  bleedwater: [{ kind: 'reed', tries: 2400, clump: 0.42, tints: ['#4d9a6a', '#8fb64f', '#f0c35a'], size: [0.8, 1.5] }, { kind: 'tree', tries: 300, clump: 0.55, tints: TREE_GREENS, size: [0.7, 1.1] }],
  flats: [{ kind: 'stone', tries: 260, clump: 0.56, tints: ['#f7ead0', '#e9d3a5', '#fff7e4'], size: [0.5, 1.4] }, { kind: 'reed', tries: 260, clump: 0.6, tints: ['#d9b45f', '#b9b65b'], size: [0.6, 0.9] }],
};

/** Buckets of road points, to ask quickly whether a road runs near a spot. */
export function roadFinder(roads) {
  const buckets = new Map();
  const key = (x, y) => Math.floor(x / 20) * 1000 + Math.floor(y / 20);
  for (const road of roads) {
    for (let n = 1; n < road.line.length; n += 1) {
      const [a, b] = [road.line[n - 1], road.line[n]];
      const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6);
      for (let i = 0; i <= steps; i += 1) {
        const spot = [a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps];
        const k = key(...spot);
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(spot);
      }
    }
  }
  return (x, y) => {
    let near = 40;
    for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) for (const s of buckets.get(key(x + i * 20, y + j * 20)) ?? []) near = Math.min(near, Math.hypot(s[0] - x, s[1] - y));
    return near;
  };
}

/** Every small thing as { kind, x, y, z, yaw, size, tint }. */
export function plantTheLand(heights, roads) {
  const chance = seededRandom(20261224);
  const roadAway = roadFinder(roads);
  const slope = { x: 0, y: 0 };
  const things = [];
  const free = (x, y, room) => {
    if (x < MARGIN + 14 || y < MARGIN + 14 || x > WIDE - MARGIN - 14 || y > DEEP - MARGIN - 14) return false;
    if (roadAway(x, y) < 8 + room) return false;
    if (LANDMARKS.some((p) => Math.hypot(p.x - x, p.y - y) < p.flat + room)) return false;
    if (Math.hypot(START.x - x, START.y - y) < 95) return false;
    if (nearestRiver(x, y).away < 3 + room || layerHeight(heights, x, y) < SEA) return false;
    slopeAt(heights, x, y, slope);
    return Math.hypot(slope.x, slope.y) < 0.62;
  };
  for (const town of TOWNS) {
    let built = 0;
    for (let n = 0; n < 260 && built < town.homes; n += 1) {
      const around = chance() * Math.PI * 2;
      const out = 14 + Math.sqrt(chance()) * (town.flat - 8);
      const x = town.x + Math.cos(around) * out;
      const y = town.y + Math.sin(around) * out * 0.8;
      if (!free(x, y, 5) || things.some((t) => t.town && Math.hypot(t.x - x, t.y - y) < 19)) continue;
      things.push({ kind: chance() < 0.24 ? 'tallhouse' : 'house', town: town.id, x, y, z: layerHeight(heights, x, y), yaw: Math.round(chance() * 4) * (Math.PI / 2) + (chance() - 0.5) * 0.3, size: 0.9 + chance() * 0.35, tint: ROOFS[Math.floor(chance() * ROOFS.length)] });
      built += 1;
    }
  }
  const homes = things.length;
  REGIONS.forEach((region, index) => {
    for (const plant of PLANTING[region.id]) {
      for (let n = 0; n < plant.tries; n += 1) {
        const x = region.x + (chance() - 0.5) * region.wide * 2.6;
        const y = region.y + (chance() - 0.5) * region.deep * 2.8;
        const pick = chance();
        const [turn, big] = [chance(), chance()];
        if (noiseAt(x / 95, y / 95, 700 + index) < plant.clump - pick * 0.14) continue;
        if (regionIndexAt(x, y) !== index || !free(x, y, 3)) continue;
        if (TOWNS.some((p) => Math.hypot(p.x - x, p.y - y) < p.flat + 4)) continue;
        things.push({ kind: plant.kind, x, y, z: layerHeight(heights, x, y), yaw: turn * 6.28, size: plant.size[0] + (plant.size[1] - plant.size[0]) * big * big, tint: plant.tints[Math.floor(pick * plant.tints.length)] });
      }
    }
  });
  return { things, homes };
}
