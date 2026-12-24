// Towers, houses, stones and tree trunks take up room. Walk into one and you slide round it; the check
// looks only at the few things standing in the same small square of the map.
import { stepAcross } from '../fold/walk-across-the-crease.js';
import { LANDMARKS } from '../land/24-landmarks-9-towns.js';

const SQUARE = 40;
const ROOM = { house: 6.2, tallhouse: 5.2, tree: 1.3, pine: 1.1, stone: 2.9, sheaf: 1.7 };
const key = (x, y) => Math.floor(x / SQUARE) * 1000 + Math.floor(y / SQUARE);

/** How much of a landmark's square the building itself fills. */
export const solidRound = (mark) => mark.flat * 0.5;

export function sortSolids(country) {
  const squares = new Map();
  const put = (x, y, r) => {
    for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) {
      const k = key(x + i * SQUARE, y + j * SQUARE);
      if (!squares.has(k)) squares.set(k, []);
      squares.get(k).push({ x, y, r });
    }
  };
  for (const thing of country.growing.things) if (ROOM[thing.kind]) put(thing.x, thing.y, ROOM[thing.kind] * thing.size);
  for (const mark of LANDMARKS) put(mark.x, mark.y, solidRound(mark));
  // `lying` is whatever has come to rest in the way for now, such as a boat on a dry bed.
  const solids = { lying: [], pushOut: (folds, point, body) => pushOutOfThings([...(squares.get(key(point.x, point.y)) ?? []), ...solids.lying], folds, point, body) };
  return solids;
}

/** Push a map point { x, y } out of whatever it has walked into. Returns true on a bump. */
function pushOutOfThings(things, folds, point, body = 1.2) {
  let bumped = false;
  for (const thing of things) {
    const [dx, dy] = [point.x - thing.x, point.y - thing.y];
    const away = Math.hypot(dx, dy);
    const room = thing.r + body;
    if (away >= room || away < 1e-6) continue;
    // The push is a step like any other, so beside a crease it never lands inside the tucked strip.
    stepAcross(folds, point, (dx / away) * (room - away), (dy / away) * (room - away));
    bumped = true;
  }
  return bumped;
}
