// What the map does not say. 24 signs printed in two halves far apart, 16 pictures too big to see until
// the land stands up, 14 things buried where only a dog would look, and 10 on the beds of rivers:
// lamps, and stepping stones.
import { SEA } from '../land/3-km-by-2-km.js';
import { LANDMARKS, PLACES } from '../land/24-landmarks-9-towns.js';
import { depthAt } from '../land/print-the-country.js';
import { RIVERS, nearestRiver } from '../land/rivers-run-to-the-sea.js';
import { seededRandom } from '../land/seeded-noise.js';
import { slopeAt } from '../land/hills-of-stacked-paper.js';

/** The pictures drawn across the country, and how wide each one is. */
export const PICTURES = [
  { id: 'key', x: 2640, y: 260, wide: 170 }, { id: 'crown', x: 1250, y: 170, wide: 170 }, { id: 'star', x: 1740, y: 190, wide: 150 },
  { id: 'cat', x: 760, y: 420, wide: 170 }, { id: 'moon', x: 180, y: 720, wide: 150 }, { id: 'leaf', x: 820, y: 850, wide: 160 },
  { id: 'bell', x: 1620, y: 1240, wide: 150 }, { id: 'kite', x: 1240, y: 1380, wide: 160 }, { id: 'fish', x: 2080, y: 1240, wide: 170 },
  { id: 'compass', x: 2780, y: 1260, wide: 170 }, { id: 'ship', x: 1700, y: 1660, wide: 180 }, { id: 'clock', x: 2420, y: 930, wide: 160 },
  { id: 'bird', x: 930, y: 1390, wide: 170 }, { id: 'whale', x: 980, y: 1570, wide: 200 }, { id: 'snail', x: 300, y: 1640, wide: 160 },
  { id: 'hand', x: 2070, y: 560, wide: 160 },
];

const SIGNS = 24;
const BURIED = 14;
const SUNKEN = 10;
const slope = { x: 0, y: 0 };

/** Stepping stones were laid where it was farthest to a bridge, or to the stones laid before. */
function farthestFromACrossing(river, wet, crossings) {
  const ends = [0, RIVERS[river].length, ...crossings.filter((one) => one.river === river).map((one) => one.run)];
  const lonely = (point) => Math.min(...ends.map((run) => Math.abs(run - point.run)));
  return wet.reduce((best, point) => (lonely(point) > lonely(best) ? point : best));
}

/** Every secret as { id, kind, spots, ... }; the same sheet is always printed with the same secrets. */
export function hideSecrets(country) {
  const chance = seededRandom(640064);
  const secrets = [];
  const taken = [];
  const open = (x, y, room) => {
    if (x < 90 || y < 90 || x > 2910 || y > 1910 || depthAt(country, x, y) > 0 || nearestRiver(x, y).away < 22) return false;
    if (PLACES.some((p) => Math.hypot(p.x - x, p.y - y) < p.flat + room) || country.roadAway(x, y) < 14) return false;
    slopeAt(country.heights, x, y, slope);
    return Math.hypot(slope.x, slope.y) < 0.5 && !taken.some((p) => Math.hypot(p.x - x, p.y - y) < 120);
  };
  for (let n = 0; secrets.length < SIGNS && n < 60000; n += 1) {
    const axis = secrets.length % 2;
    const width = 150 + Math.floor(chance() * 9) * 50;
    const [long, across] = axis === 0 ? [3000, 2000] : [2000, 3000];
    const a = Math.round((150 + chance() * (long - width - 300)) / 50) * 50;
    const s = 120 + chance() * (across - 240);
    const spots = [a - 14, a + width + 14].map((t) => (axis === 0 ? { x: t, y: s } : { x: s, y: t }));
    if (!spots.every((p) => open(p.x, p.y, 20)) || LANDMARKS.some((p) => (axis === 0 ? Math.abs(p.y - s) : Math.abs(p.x - s)) < 40 && (axis === 0 ? p.x : p.y) > a && (axis === 0 ? p.x : p.y) < a + width)) continue;
    taken.push(...spots);
    secrets.push({ id: `sign${secrets.length + 1}`, kind: 'sign', axis, a, b: a + width, spots });
  }
  for (const picture of PICTURES) secrets.push({ id: `picture-${picture.id}`, kind: 'picture', picture, spots: [picture] });
  for (let n = 0, made = 0; made < BURIED && n < 60000; n += 1) {
    const spot = { x: 100 + chance() * 2800, y: 100 + chance() * 1800 };
    if (!open(spot.x, spot.y, 45)) continue;
    taken.push(spot);
    made += 1;
    secrets.push({ id: `buried${made}`, kind: 'buried', gives: made % 2 ? 'tape' : 'wire', spots: [spot] });
  }
  const crossings = country.bridges.map(({ river, run }) => ({ river, run }));
  for (let n = 0; n < SUNKEN; n += 1) {
    const river = n % 3;
    const wet = RIVERS[river].line.filter((p) => p.level > SEA + 1 && p.run > 160);
    const share = (Math.floor(n / 3) + 0.6) / (river === 0 ? 4 : 3);
    const gives = n % 2 ? 'stones' : 'lamp';
    const spot = gives === 'stones' ? farthestFromACrossing(river, wet, crossings) : wet[Math.min(wet.length - 1, Math.floor(share * wet.length))];
    if (gives === 'stones') crossings.push({ river, run: spot.run });
    secrets.push({ id: `sunken${n + 1}`, kind: 'sunken', gives, river, run: spot.run, spots: [{ x: spot.x, y: spot.y }] });
  }
  return secrets;
}
