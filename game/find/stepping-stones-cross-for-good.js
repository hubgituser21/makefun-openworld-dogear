// Old stepping stones lie flat on the beds of the rivers, where only a stopped river shows them. Set them
// upright once and that river can be crossed there for good: by you, the wheel, the herds, and the routes.
import { fillRivers } from '../fold/rivers-stop-in-a-fold.js';
import { RIVERS } from '../land/rivers-run-to-the-sea.js';
import { chartRoad, findTheWay } from './route-over-folded-land.js';

const BANK = 46;
const ABOVE_WATER = 1.3;
/** Where the stones stand, in metres from the middle of the river. */
export const STONES_AT = [-21, -14, -7, 0, 7, 14, 21];

/** The crossing at a point of a river: which way over, and both banks. */
export function crossingAt({ river, run, spots: [spot] }) {
  const { line } = RIVERS[river];
  const i = Math.max(1, Math.min(line.length - 2, line.findIndex((p) => p.run >= run)));
  const yaw = Math.atan2(line[i + 1].y - line[i - 1].y, line[i + 1].x - line[i - 1].x) + Math.PI / 2;
  const over = (t) => ({ x: spot.x + Math.cos(yaw) * t, y: spot.y + Math.sin(yaw) * t });
  return { x: spot.x, y: spot.y, yaw, level: line[i].level, river, run, over };
}

/** Raise the stones, put the crossing on the chart, and say how many metres it saves from bank to bank. */
export function setTheStonesUpright(journey, secret) {
  const { chart, country, tears } = journey;
  const crossing = crossingAt(secret);
  const [near, far] = [crossing.over(-BANK), crossing.over(BANK)];
  const flat = { folds: { shut: [], lift: null }, water: fillRivers(), tears };
  const before = findTheWay(chart, country, flat, near, far);
  country.bridges.push({ ...crossing, above: ABOVE_WATER, stones: true });
  chartRoad(chart, country, [-BANK, -24, 0, 24, BANK].map((t) => [crossing.over(t).x, crossing.over(t).y]));
  const after = findTheWay(chart, country, flat, near, far);
  secret.raisedAt = journey.time;
  return before && after ? Math.max(0, Math.round((before.metres - after.metres) / 10) * 10) : 0;
}

/** A new survey starts with every stone lying down. */
export function layTheStonesDown(country) {
  country.bridges = country.bridges.filter((bridge) => !bridge.stones);
}
