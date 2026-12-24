// People go about their day along the roads. Fold one away and nobody can reach them; stop their river,
// cut their road or tear their field, and the nearest one who saw it tells you what they think.
import { metresToTheWall } from '../fold/standing-land-stops-the-wind.js';
import { foldedDistance } from '../fold/walk-across-the-crease.js';
import { isTuckedAway } from '../fold/what-the-fold-hides.js';
import { findTheWay } from '../find/route-over-folded-land.js';
import { layerHeight } from '../land/hills-of-stacked-paper.js';
import { placeById } from '../land/24-landmarks-9-towns.js';
import { RESIDENTS } from './residents-with-names.js';
import { tell } from './news-of-the-moment.js';

const AMBLE = 4.6;
const HEARS_FROM = 900;

/** Everybody at their own door, with their way to work worked out along the roads. */
export function settleResidents(country, chart) {
  return RESIDENTS.map((one, n) => {
    const [town, work] = [placeById(one.town), placeById(one.works)];
    const home = { x: town.x + Math.cos(n * 2.4) * 20, y: town.y + Math.sin(n * 2.4) * 16 };
    const way = findTheWay(chart, country, { folds: { shut: [], lift: null }, water: null }, home, work, { tight: false });
    const line = way ? way.line : [[home.x, home.y], [work.x, work.y]];
    const marks = [0];
    for (let i = 1; i < line.length; i += 1) marks.push(marks[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    const long = Math.max(20, marks[marks.length - 1] - work.flat * 0.7);
    return { ...one, id: n, home, line, marks, long, at: (n * 0.37 % 1) * long, on: n % 2 ? 1 : -1, x: home.x, y: home.y, z: 0, yaw: 0, stride: 0, doing: 'walk', rest: 0 };
  });
}

function placeOnWay(one, at) {
  let i = 1;
  while (i < one.line.length - 1 && one.marks[i] < at) i += 1;
  const t = Math.min(1, Math.max(0, (at - one.marks[i - 1]) / (one.marks[i] - one.marks[i - 1] || 1)));
  const [p, q] = [one.line[i - 1], one.line[i]];
  return { x: p[0] + (q[0] - p[0]) * t, y: p[1] + (q[1] - p[1]) * t, yaw: Math.atan2(q[0] - p[0], q[1] - p[1]) };
}

export function letResidentsWalk(residents, journey, dt) {
  const { folds, country } = journey;
  for (const one of residents) {
    if (isTuckedAway(folds, one.x, one.y)) {
      one.doing = 'hidden';
      continue;
    }
    if (one.rest > 0) {
      one.rest -= dt;
      one.doing = 'stand';
      continue;
    }
    const pace = AMBLE * (country.measuredAway(one.x, one.y) < 6 ? 1.9 : 1);
    const next = one.at + one.on * pace * dt;
    if (next <= 0 || next >= one.long) {
      one.on *= -1;
      one.rest = 6;
      continue;
    }
    const spot = placeOnWay(one, next);
    // A road that ends in a crease or at the foot of a wall is a reason to stand and stare.
    if (isTuckedAway(folds, spot.x, spot.y) || metresToTheWall(folds, spot) < 8) {
      one.doing = 'stare';
      continue;
    }
    one.at = next;
    one.doing = 'walk';
    one.x = spot.x;
    one.y = spot.y;
    one.yaw = one.on > 0 ? spot.yaw : spot.yaw + Math.PI;
    one.stride = (one.stride + (pace * dt) / 4) % 1;
    one.z = layerHeight(country.heights, one.x, one.y);
  }
}

/** Something has happened (`what` is hidden, back, dry, wall, road or tear); whoever is nearest speaks up. */
export function remark(journey, what, about = null) {
  const said = journey.said;
  const candidates = (about ?? journey.residents)
    .filter((one) => (what === 'hidden' ? true : one.doing !== 'hidden') && !said.has(`${one.id}:${what}`))
    .map((one) => ({ one, away: what === 'hidden' || what === 'back' ? 0 : foldedDistance(journey.folds, one, journey.walker) }))
    .filter(({ away }) => away < HEARS_FROM)
    .sort((p, q) => p.away - q.away);
  if (candidates.length === 0) return null;
  const { one } = candidates[0];
  said.add(`${one.id}:${what}`);
  tell(journey, 'word', one.says[what], `${one.name}, ${one.trade}`);
  return one;
}
