// Walk it or fold it? Both ways are really walked out on the chart: so many metres on foot, or so many
// after a fold, and what that fold would cost the country. Nothing in the decision box is a guess.
import { whyNotFold, STAND_BACK } from '../fold/never-fold-where-you-stand.js';
import { whereItStops } from '../fold/rivers-stop-in-a-fold.js';
import { sayWhatGoes, whatTheFoldHides } from '../fold/what-the-fold-hides.js';
import { FOLDS_TO_TEAR, creaseKey, wearOf } from '../fold/third-fold-tears-the-paper.js';
import { CREASE_EVERY } from '../land/map-sheet.js';
import { RIVERS } from '../land/rivers-run-to-the-sea.js';
import { solidRound } from '../feel/walls-and-trunks-are-solid.js';
import { asIfShut } from './unfold-a-point.js';
import { findTheWay, stopAtTheDoor } from './route-over-folded-land.js';

const COMPASS = { '0,1': 'EAST', '0,-1': 'WEST', '1,1': 'SOUTH', '1,-1': 'NORTH' };

/** The riverbeds as they will be once these folds have been shut for a while. */
export const bedsUnder = (folds) => RIVERS.map((river) => ({ block: whereItStops(river, folds.shut), from: whereItStops(river, folds.shut), to: Infinity }));

/** How much a strip takes from the country, for choosing the kindest one. */
export const harmOf = (hid, tears = false) => (tears ? 8 : 0) + hid.towns.length * 5 + hid.landmarks.length * 3 + hid.rivers.length * 3 + hid.people.length + hid.bridges;

/** Strips between the walker and a goal: on each axis the widest one, and the one that hurts least. */
export function stripsTowards(journey, goal, room = 40) {
  const { walker, folds, foldReach, country, residents } = journey;
  const strips = [];
  for (const axis of [0, 1]) {
    const [from, to] = axis === 0 ? [walker.x, goal.x] : [walker.y, goal.y];
    const ahead = to > from;
    const near = STAND_BACK + 1;
    const lo = Math.ceil((ahead ? from + near : to + room) / CREASE_EVERY) * CREASE_EVERY;
    const hi = Math.floor((ahead ? to - room : from - near) / CREASE_EVERY) * CREASE_EVERY;
    if (hi - lo < CREASE_EVERY) continue;
    const choices = [];
    for (const width of new Set([Math.min(foldReach, hi - lo), Math.round((Math.min(foldReach, hi - lo) * 0.6) / CREASE_EVERY) * CREASE_EVERY])) {
      if (width < CREASE_EVERY) continue;
      for (let a = lo; a + width <= hi; a += CREASE_EVERY) {
        const strip = { axis, a, b: a + width };
        if (whyNotFold({ shut: folds.shut, lift: null }, strip, walker, folds.shut.length + 1)) continue;
        const hid = whatTheFoldHides(strip, country, residents);
        const tears = [strip.a, strip.b].some((at) => !journey.printedCreases.has(creaseKey(axis, at)) && wearOf(journey, axis, at) >= FOLDS_TO_TEAR - 1);
        choices.push({ strip, hid, tears, harm: harmOf(hid, tears), width, heading: COMPASS[`${axis},${ahead ? 1 : -1}`] });
      }
    }
    if (choices.length === 0) continue;
    choices.sort((p, q) => (p.tears ? 1 : 0) - (q.tears ? 1 : 0) || q.width - p.width || p.harm - q.harm);
    strips.push(choices[0]);
    const kindest = [...choices].sort((p, q) => p.harm - q.harm || q.width - p.width)[0];
    if (kindest !== choices[0] && kindest.harm < choices[0].harm) strips.push(kindest);
  }
  return strips;
}

/**
 * Weigh every way to a goal, one route at a time so that no frame waits for all of them. Yields after each
 * route; the last value is { walk, folds: [{ strip, route, hid, says, heading }] }, quickest fold first.
 */
export function* weighTheRoutes(journey, goal, room = goal.flat ?? 20) {
  const { chart, country, water, tears, walker } = journey;
  const from = { x: walker.x, y: walker.y };
  const open = { shut: [...journey.folds.shut], lift: null };
  const lift = journey.folds.lift && journey.folds.lift.doing !== 'open' && journey.folds.lift.doing !== 'lower' ? journey.folds.lift : null;
  const door = goal.tall ? solidRound(goal) + 2 : 0;
  const plan = { goal, walk: stopAtTheDoor(findTheWay(chart, country, { folds: open, water, tears, wheel: walker.riding }, from, goal), door), folds: [] };
  yield plan;
  const inHand = lift ?? journey.strip;
  const strips = inHand ? [{ strip: inHand, hid: whatTheFoldHides(inHand, country, journey.residents), heading: 'IN HAND' }] : stripsTowards(journey, goal, room);
  for (const choice of strips) {
    const side = inHand?.side ?? ((choice.strip.axis === 0 ? from.x : from.y) <= choice.strip.a ? 1 : -1);
    const folds = asIfShut(open, { ...choice.strip, side });
    const route = stopAtTheDoor(findTheWay(chart, country, { folds, water: bedsUnder(folds), tears, wheel: walker.riding }, from, goal), door);
    if (route) plan.folds.push({ ...choice, folds, route, says: choice.tears ? 'the paper tears' : sayWhatGoes(choice.hid) });
    plan.folds.sort((p, q) => p.route.seconds - q.route.seconds);
    yield plan;
  }
  plan.ready = true;
  return plan;
}

/** All at once, for tests and the map on the table. */
export function weighNow(journey, goal, room) {
  let plan = null;
  for (const step of weighTheRoutes(journey, goal, room)) plan = step;
  return plan;
}

export const kilometres = (metres) => (metres >= 995 ? `${(metres / 1000).toFixed(1)} KM` : `${Math.round(metres / 10) * 10} M`);
