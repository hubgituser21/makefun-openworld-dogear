// Lift a country and whatever is loose on it rolls down: apples, stones, snowballs and bottles gather in a
// heap at the crease, right at your feet. What you do not pick up rolls home when the land lies flat again.
import { depthAt } from '../land/print-the-country.js';
import { layerHeight } from '../land/hills-of-stacked-paper.js';
import { LANDMARKS } from '../land/24-landmarks-9-towns.js';
import { regionIndexAt, REGIONS } from '../land/six-regions.js';
import { seededRandom } from '../land/seeded-noise.js';
import { STAND_REACH, slideShut } from './fold-the-map-fold-the-land.js';

const KIND_OF_REGION = { downs: 'apple', wood: 'apple', fells: 'snowball', canyons: 'stone', bleedwater: 'bottle', flats: 'bottle' };
/** Where they lie thickest: an orchard, a snowfield, a quarry and a tideline, each beside a landmark. */
const HEAPS = [{ kind: 'apple', by: 'skep', count: 26 }, { kind: 'snowball', by: 'skywinch', count: 26 }, { kind: 'stone', by: 'oldcrane', count: 22 }, { kind: 'bottle', by: 'inkwell', count: 18 }];
const PULL = 95;
export const LOOSE_THINGS = 330;

export function scatterLooseThings(country) {
  const chance = seededRandom(4711);
  const loose = [];
  const near = HEAPS.flatMap(({ kind, by, count }) => Array.from({ length: count }, () => ({ kind, mark: LANDMARKS.find((p) => p.id === by) })));
  while (loose.length < LOOSE_THINGS) {
    const grove = near[loose.length];
    const [turn, out] = [chance() * Math.PI * 2, 90 + chance() * 330];
    const [x, y] = grove ? [grove.mark.x + Math.cos(turn) * out, grove.mark.y + Math.sin(turn) * out] : [80 + chance() * 2840, 80 + chance() * 1840];
    if (x < 60 || y < 60 || x > 2940 || y > 1940) continue;
    if (depthAt(country, x, y) > 0 || LANDMARKS.some((p) => Math.hypot(p.x - x, p.y - y) < p.flat + 8)) continue;
    const kind = grove?.kind ?? KIND_OF_REGION[REGIONS[regionIndexAt(x, y)].id];
    loose.push({ kind, x, y, z: layerHeight(country.heights, x, y), yaw: chance() * 6, size: 0.8 + chance() * 0.5, home: { x, y }, speed: 0, doing: 'lie', spin: 0 });
  }
  return loose;
}

/** Let everything loose roll for a moment. Returns true when anything has moved. */
export function rollLooseThings(loose, folds, heights, dt) {
  const lift = folds.lift;
  let moved = false;
  loose.forEach((thing, n) => {
    if (thing.doing === 'taken') return;
    const t = lift ? (lift.axis === 0 ? thing.x : thing.y) : 0;
    const beyond = lift ? (slideShut(folds, lift.axis, t) - lift.near) * lift.side : -1;
    const along = lift ? Math.abs(slideShut(folds, 1 - lift.axis, lift.axis === 0 ? thing.y : thing.x) - lift.clipAt) : 0;
    if (lift && lift.angle > 0.3 && beyond > 0 && along < STAND_REACH[0] * 1.3 && lift.doing !== 'open' && lift.tuck < 0.1) {
      thing.doing = 'roll';
      thing.speed = Math.min(420, thing.speed + PULL * lift.angle * dt * 3);
      // Over the crease it stops, a little way out, on whatever has come down before it.
      const left = beyond - thing.speed * dt > 0 ? beyond - thing.speed * dt : -4 - (n % 5) * 2.6;
      const edge = lift.side > 0 ? lift.a : lift.b;
      const to = left > 0 ? t - lift.side * (beyond - left) : edge + lift.side * left;
      if (lift.axis === 0) thing.x = to;
      else thing.y = to;
      if (left <= 0) {
        thing.doing = 'heap';
        thing.speed = 0;
      }
      moved = true;
    } else if (thing.doing === 'roll' && !lift) thing.doing = 'home';
    else if (thing.doing === 'heap' && !lift && folds.shut.length === 0) thing.doing = 'home';
    if (thing.doing === 'home') {
      const [dx, dy] = [thing.home.x - thing.x, thing.home.y - thing.y];
      const far = Math.hypot(dx, dy);
      const step = Math.max(60, far * 2.2) * dt;
      if (far <= step) [thing.x, thing.y, thing.doing, thing.speed] = [thing.home.x, thing.home.y, 'lie', 0];
      else [thing.x, thing.y] = [thing.x + (dx / far) * step, thing.y + (dy / far) * step];
      moved = true;
    }
    if (thing.doing === 'roll' || thing.doing === 'home') thing.spin += dt * 6;
    thing.z = thing.doing === 'lie' && !moved ? thing.z : layerHeight(heights, thing.x, thing.y);
  });
  return moved;
}

/** How many loose things of a kind lie in a heap within reach of a place. */
export function heapBeside(loose, folds, place, reach, kind) {
  const [px, py] = [slideShut(folds, 0, place.x), slideShut(folds, 1, place.y)];
  return loose.filter((thing) => thing.doing === 'heap' && thing.kind === kind && Math.hypot(slideShut(folds, 0, thing.x) - px, slideShut(folds, 1, thing.y) - py) < reach).length;
}

/** Put what lies underfoot in the satchel; returns the kinds picked up. */
export function pickUpLooseThings(journey, reach = 5.5) {
  const { loose, walker, satchel } = journey;
  const taken = [];
  for (const thing of loose) {
    if (thing.doing === 'taken' || thing.doing === 'roll' || Math.hypot(thing.x - walker.x, thing.y - walker.y) > reach) continue;
    if (satchel[thing.kind] >= 9) continue;
    thing.doing = 'taken';
    satchel[thing.kind] += 1;
    taken.push(thing.kind);
  }
  return taken;
}
