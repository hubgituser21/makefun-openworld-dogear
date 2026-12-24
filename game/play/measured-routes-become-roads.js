// A line measured all the way from one named place to another is opened as a road. From then on it is as
// good as printed: quicker underfoot, on the route finder's chart, and used by neighbours and herds.
import { foldedDistance } from '../fold/walk-across-the-crease.js';
import { chartRoad } from '../find/route-over-folded-land.js';
import { PLACES } from '../land/24-landmarks-9-towns.js';
import { roadFinder } from '../land/where-things-grow.js';
import { tell } from './news-of-the-moment.js';
import { remark } from './residents-remark-on-your-folds.js';
import { freshLine } from './wheel-prints-a-red-line.js';

const AT_A_PLACE = 40;
const SHORTEST = 200;
/** A road that mostly follows a printed one is not a new road. */
const NEW_GROUND = 0.4;

export function noRoadsYet() {
  return { metres: 0, pieces: [], fresh: [], roads: [], opened: [] };
}

const placeHere = (journey) => PLACES.find((place) => foldedDistance(journey.folds, journey.walker, place) < place.flat + AT_A_PLACE);

/** Called while the wheel rolls; returns the road that was opened in this moment, if any. */
export function openMeasuredRoad(journey) {
  const { ride, measured, country } = journey;
  const here = placeHere(journey);
  if (!here) return null;
  if (!ride.from || ride.from === here) {
    if (ride.from !== here || ride.line.length > 40) {
      const { metres } = ride;
      journey.ride = { ...freshLine(), from: here, line: [[journey.walker.x, journey.walker.y]], metres };
      journey.ride.since = metres;
    }
    return null;
  }
  const long = ride.metres - (ride.since ?? 0);
  const known = measured.roads.some((road) => (road.from === ride.from && road.to === here) || (road.from === here && road.to === ride.from));
  const road = { from: ride.from, to: here, metres: Math.round(long), line: ride.line };
  journey.ride = { ...freshLine(), from: here, line: [[journey.walker.x, journey.walker.y]], metres: ride.metres, since: ride.metres };
  const fresh = road.line.filter(([x, y]) => country.roadAway(x, y) > 9).length / road.line.length;
  if (known || long < SHORTEST || road.line.length < 4 || fresh < NEW_GROUND) return null;
  measured.roads.push(road);
  measured.opened.push(road);
  // A crease in the middle leaves two roads, one on each side of what was tucked away.
  let piece = [road.line[0]];
  const pieces = [piece];
  for (let i = 1; i < road.line.length; i += 1) {
    if (Math.hypot(road.line[i][0] - road.line[i - 1][0], road.line[i][1] - road.line[i - 1][1]) > 40) pieces.push((piece = []));
    piece.push(road.line[i]);
  }
  for (const line of pieces) if (line.length > 1) chartRoad(journey.chart, country, line);
  road.pieces = pieces;
  country.measuredAway = roadFinder(measured.roads.flatMap((r) => r.pieces.map((line) => ({ line }))));
  tell(journey, 'road', `ROAD ${measured.roads.length} OPENED: ${road.metres} M`, `${road.from.name.toUpperCase()} TO ${road.to.name.toUpperCase()}, PRINTED BY YOUR WHEEL`);
  remark(journey, 'road');
  return road;
}
