// A surveyor who already knows every answer. It has the same feet, hands, clips and daylight as you and
// goes through the same calls; tests use it to prove the atlas can be filled, pictures to get mid-journey.
import { slideShut } from '../fold/fold-the-map-fold-the-land.js';
import { STAND_BACK, whyNotFold } from '../fold/never-fold-where-you-stand.js';
import { foldedDistance } from '../fold/walk-across-the-crease.js';
import { findTheWay } from '../find/route-over-folded-land.js';
import { weighNow } from '../find/walk-or-fold-route-costs.js';
import { CREASE_EVERY, DEEP, WIDE } from '../land/3-km-by-2-km.js';
import { LANDMARKS, TOWNS, placeById } from '../land/24-landmarks-9-towns.js';
import { depthAt } from '../land/print-the-country.js';
import { RIVERS } from '../land/rivers-run-to-the-sea.js';
import { PROBLEMS, isAtLandmark } from '../play/every-landmark-wants-a-fold.js';
import { clipTheFold, mountOrDismount, openFold, passTime, pinchTheMap, useTheFreeHand } from '../play/three-day-survey.js';

const STILL = { x: 0, z: 0 };
const up = (t) => Math.ceil(t / CREASE_EVERY) * CREASE_EVERY;
const down = (t) => Math.floor(t / CREASE_EVERY) * CREASE_EVERY;
const flat = (j, p) => [slideShut(j.folds, 0, p.x), slideShut(j.folds, 1, p.y)];

function* wait(seconds) {
  for (let t = 0; t < seconds; t += 1 / 60) yield { wish: STILL };
}

/** Let the fold in hand finish what it is doing. */
export function* settle(j) {
  for (let n = 0; n < 900 && j.folds.lift && j.folds.lift.doing !== 'hold'; n += 1) yield { wish: STILL };
}

/** Follow the route finder's line to a place until `there` says so. */
export function* goTo(j, place, there, tries = 12) {
  for (let n = 0; n < tries && !there(); n += 1) {
    const route = findTheWay(j.chart, j.country, { folds: { shut: j.folds.shut, lift: null }, water: j.water, tears: j.tears, wheel: j.walker.riding }, j.walker, place);
    if (!route) return false;
    let next = 1;
    let steps = 0;
    let seen = flat(j, j.walker);
    while (next < route.line.length && !there()) {
      const [x, z] = flat(j, j.walker);
      const [dx, dz] = [route.line[next][0] - x, route.line[next][1] - z];
      const away = Math.hypot(dx, dz);
      const reach = j.walker.riding ? 5 + j.walker.speed * 0.22 : 1.6;
      if (away < reach) {
        next += 1;
        continue;
      }
      const slow = j.walker.riding ? Math.min(1, 0.35 + away / 70) : Math.min(1, away / 5 + 0.3);
      yield { wish: { x: (dx / away) * slow, z: (dz / away) * slow }, running: true };
      steps += 1;
      if (steps % 60 > 0) continue;
      const here = flat(j, j.walker);
      const got = Math.hypot(here[0] - seen[0], here[1] - seen[1]);
      seen = here;
      if (got > 2.5) continue;
      // Up against something, or a river that is just coming back: step aside, wait, look again.
      for (let s = 0; s < 45; s += 1) yield { wish: { x: -dz / away, z: dx / away }, running: true };
      yield* wait(0.8);
      break;
    }
  }
  return there();
}

export function* openEverything(j) {
  if (j.folds.lift?.doing === 'hold') pinchTheMap(j);
  while (j.folds.lift) yield { wish: STILL };
  while (j.folds.shut.length > 0) {
    openFold(j);
    while (j.folds.lift) yield { wish: STILL };
  }
}

function* raiseStrip(j, strip) {
  if (whyNotFold(j.folds, strip, j.walker, j.clips) || !pinchTheMap(j, strip)) return false;
  yield* settle(j);
  return true;
}

export function* shutStrip(j, strip) {
  if (!(yield* raiseStrip(j, strip))) return false;
  clipTheFold(j);
  while (j.folds.lift) yield { wish: STILL };
  return true;
}

/** Strips one crease wide on each side of a place: { axis, a, b, side }. A strip that would swallow `keep` is left out. */
function creasesRound(p, gap = STAND_BACK + 2, keep = null) {
  return [
    { axis: 0, side: 1, a: up(p.x + gap), b: up(p.x + gap) + CREASE_EVERY }, { axis: 0, side: -1, a: down(p.x - gap) - CREASE_EVERY, b: down(p.x - gap) },
    { axis: 1, side: 1, a: up(p.y + gap), b: up(p.y + gap) + CREASE_EVERY }, { axis: 1, side: -1, a: down(p.y - gap) - CREASE_EVERY, b: down(p.y - gap) },
  ].filter((s) => !keep || (s.axis === 0 ? keep.x : keep.y) <= s.a || (s.axis === 0 ? keep.x : keep.y) >= s.b).filter((s) => s.a >= CREASE_EVERY && s.b <= (s.axis === 0 ? WIDE : DEEP) - CREASE_EVERY);
}

/** Hold the land up on each side in turn until the problem is answered. */
function* holdUntilMet(j, mark, prefer = () => 0) {
  const problem = PROBLEMS[mark.id];
  for (const strip of creasesRound(j.walker).sort((p, q) => prefer(q) - prefer(p))) {
    if (!(yield* raiseStrip(j, strip))) continue;
    for (let n = 0; n < 420 && !problem.met(j, mark) && !j.stamps.has(mark.id); n += 1) yield { wish: STILL };
    if (problem.met(j, mark) || j.stamps.has(mark.id)) return true;
    pinchTheMap(j);
    while (j.folds.lift) yield { wish: STILL };
  }
  return false;
}

/** The narrowest strip that brings two places within some metres of each other, or null. */
function stripBetween(j, one, other, limit) {
  let best = null;
  for (const axis of [0, 1]) {
    const [p, q] = axis === 0 ? [one.x, other.x] : [one.y, other.y];
    for (let a = up(Math.min(p, q) + 1); a < Math.max(p, q); a += CREASE_EVERY) {
      for (let b = a + CREASE_EVERY; b < Math.max(p, q); b += CREASE_EVERY) {
        const strip = { axis, a, b };
        if ((best && b - a >= best.b - best.a) || b - a > j.foldReach || whyNotFold(j.folds, strip, j.walker, j.clips)) continue;
        if (foldedDistance({ shut: [{ ...strip, side: 1 }], lift: null }, one, other) < limit) best = strip;
      }
    }
  }
  return best;
}

/** A narrow strip that swallows a river a little way above a place. */
function stripAcrossRiver(j, id, mark) {
  let near = null;
  for (const p of RIVERS[id].line) {
    const away = Math.hypot(p.x - mark.x, p.y - mark.y);
    if (!near || away < near.away) near = { away, run: p.run };
  }
  for (const p of RIVERS[id].line.filter((q) => q.run < near.run - 60).reverse()) {
    for (const axis of [0, 1]) {
      const a = down(axis === 0 ? p.x : p.y);
      const strip = { axis, a, b: a + CREASE_EVERY };
      if (!whyNotFold(j.folds, strip, j.walker, j.clips) && !(axis === 0 ? mark.x > a - 40 && mark.x < a + 90 : mark.y > a - 40 && mark.y < a + 90)) return strip;
    }
  }
  return null;
}

/** Stand under a tower that is about to lean: at the foot of a crease, in line with it. */
function* underTheLean(j, mark) {
  for (const strip of creasesRound(mark, mark.flat * 0.4 + 24)) {
    // The crease lies between us and the tower, so the strip is turned round.
    const crease = strip.side > 0 ? strip.a : strip.b;
    const out = { axis: strip.axis, side: -strip.side, a: strip.side > 0 ? crease - CREASE_EVERY : crease, b: strip.side > 0 ? crease : crease + CREASE_EVERY };
    const t = crease + strip.side * 44;
    const spot = strip.axis === 0 ? { x: t, y: mark.y } : { x: mark.x, y: t };
    if (depthAt(j.country, spot.x, spot.y, j.water) > 0.5) continue;
    if (!(yield* goTo(j, spot, () => foldedDistance(j.folds, j.walker, spot) < 8))) continue;
    if (!(yield* raiseStrip(j, out))) continue;
    for (let n = 0; n < 90 && !j.stamps.has(mark.id); n += 1) yield { wish: STILL };
    if (j.stamps.has(mark.id)) return true;
    pinchTheMap(j);
    while (j.folds.lift) yield { wish: STILL };
  }
  return false;
}

const loosen = (j, mark, kind) => (strip) => j.loose.filter((thing) => {
  if (thing.kind !== kind || thing.doing === 'taken') return false;
  const [t, s, ms] = strip.axis === 0 ? [thing.x, thing.y, mark.y] : [thing.y, thing.x, mark.x];
  return (strip.side > 0 ? t > strip.a : t < strip.b) && Math.abs(s - ms) < 150;
}).length;

/** What this surveyor does at each landmark once it stands at the door. */
const ANSWERS = {
  *quillmill(j, m) { return yield* holdUntilMet(j, m, (s) => (s.axis === 0 ? -s.side * Math.sign(j.wind.x) : 0)); },
  *gnomon(j, m) { return yield* holdUntilMet(j, m, (s) => (s.axis === 0 ? s.side * Math.sign(j.sun[0]) : 0)); },
  *skep(j, m) { return yield* holdUntilMet(j, m, loosen(j, m, 'apple')); },
  *signalhorn(j, m) { return yield* holdUntilMet(j, m); },
  *skywinch(j, m) { return yield* holdUntilMet(j, m, loosen(j, m, 'snowball')); },
  *keyhole(j, m) { return yield* holdUntilMet(j, m, (s) => (s.axis === 0 ? s.side : 0)); },
  *oldcrane(j, m) { return yield* holdUntilMet(j, m, loosen(j, m, 'stone')); },
  *inkwell(j, m) { return yield* holdUntilMet(j, m, loosen(j, m, 'bottle')); },
  *kitepost(j, m) {
    for (const strip of creasesRound(j.walker, STAND_BACK + 2, m)) if (yield* shutStrip(j, strip)) return true;
    return false;
  },
  *owlpost(j, m) {
    const strips = TOWNS.filter((t) => ['underleaf', 'selvage', 'marginend', 'coldpress'].includes(t.id)).map((t) => stripBetween(j, m, t, 390)).filter(Boolean).sort((p, q) => p.b - p.a - q.b + q.a);
    return strips.length > 0 && (yield* shutStrip(j, strips[0]));
  },
  *antlers(j, m) {
    const strip = stripBetween(j, m, j.herds[1], 130);
    return strip !== null && (yield* shutStrip(j, strip));
  },
  *needles(j, m) { return yield* shutStrip(j, stripBetween(j, m, placeById('skywinch'), 195)); },
  *ferrybell(j, m) { return yield* shutStrip(j, stripBetween(j, m, placeById('blotting'), 175)); },
  *icechoir(j) {
    const horn = placeById('signalhorn');
    return yield* shutStrip(j, { axis: 0, a: down(horn.x), b: down(horn.x) + CREASE_EVERY });
  },
  *toadstool(j, m) { return yield* shutStrip(j, stripAcrossRiver(j, 2, m)); },
  *pipecliff(j, m) { return yield* shutStrip(j, stripAcrossRiver(j, 1, m)); },
  *bucketmill(j, m) { return yield* shutStrip(j, stripAcrossRiver(j, 0, m)); },
  *sisters(j, m) {
    for (const strip of creasesRound(j.walker, STAND_BACK + 2, m)) if (j.folds.shut.length < 2) yield* shutStrip(j, strip);
    return true;
  },
  *errata(j, m) {
    for (const strip of creasesRound(j.walker, STAND_BACK + 2, m)) {
      if (!(yield* shutStrip(j, strip))) continue;
      yield* openEverything(j);
      return yield* shutStrip(j, strip);
    }
    return false;
  },
  *blank() { return true; },
  *paperweight() { return true; },
  *longruler() { return true; },
};

/** Pick up three stones wherever they lie nearest. */
function* fetchStones(j) {
  while (j.satchel.stone < 3) {
    const stones = j.loose.filter((s) => s.kind === 'stone' && s.doing !== 'taken').sort((p, q) => foldedDistance(j.folds, p, j.walker) - foldedDistance(j.folds, q, j.walker));
    const [stone] = stones;
    if (!stone || !(yield* goTo(j, stone, () => foldedDistance(j.folds, j.walker, stone) < 4))) return false;
    useTheFreeHand(j);
    yield { wish: STILL };
  }
  return true;
}

/** Travel to a landmark the quickest way: on foot, on the wheel, or through a fold. */
function* travel(j, mark, there, { folding = true, riding = true } = {}) {
  if (folding && j.folds.shut.length < j.clips && !there()) {
    const plan = weighNow(j, mark);
    const best = plan.folds[0];
    if (plan.walk && best && plan.walk.seconds - best.route.seconds > 24) yield* shutStrip(j, best.strip);
  }
  const way = (wheel) => findTheWay(j.chart, j.country, { folds: j.folds, water: j.water, tears: j.tears, wheel }, j.walker, mark, { tight: false });
  const [foot, wheel] = [way(false), way(true)];
  const ride = riding && foot && wheel && (mark.id === 'longruler' || wheel.seconds + 5 < foot.seconds * 0.65);
  if (ride !== j.walker.riding && !j.folds.lift) mountOrDismount(j);
  const got = yield* goTo(j, mark, there);
  if (j.walker.riding && mark.id !== 'longruler') mountOrDismount(j);
  return got;
}

/** The whole survey, landmark by landmark, nearest first. Yields { wish, running } once per step. */
export function* surveyEverything(j, { until = LANDMARKS.length, folding = true, riding = true, log = () => {} } = {}) {
  const failed = new Map();
  while (j.stamps.size < until && !j.ending) {
    const ready = (m) => !j.stamps.has(m.id) && (failed.get(m.id) ?? 0) < 4 && (m.id !== 'sisters' || j.clips >= 2) && (m.id !== 'paperweight' || j.satchel.stone >= 3);
    const next = LANDMARKS.filter(ready).map((m) => ({ m, cost: Math.hypot(m.x - j.walker.x, m.y - j.walker.y) + 900 * (failed.get(m.id) ?? 0) - (m.region === LANDMARKS.find((l) => l.id === j.lastStamp)?.region ? 260 : 0) })).sort((p, q) => p.cost - q.cost)[0]?.m;
    if (!next) break;
    const began = j.time;
    j.chosen = next;
    yield* openEverything(j);
    const there = () => j.stamps.has(next.id) || isAtLandmark(j, next) && foldedDistance(j.folds, j.walker, next) < next.flat + 22;
    if (next.id === 'longruler' && Math.hypot(next.x - j.walker.x, next.y - j.walker.y) < 560) yield* goTo(j, placeById('errata'), () => foldedDistance(j.folds, j.walker, placeById('errata')) < 90);
    const arrived = PROBLEMS[next.id].from === 'crease' || (yield* travel(j, next, there, { folding: folding && next.id !== 'longruler', riding }));
    if (arrived && !j.stamps.has(next.id)) {
      yield* openEverything(j);
      yield* PROBLEMS[next.id].from === 'crease' ? underTheLean(j, next) : ANSWERS[next.id](j, next);
      yield* wait(1.6);
    }
    if (j.stamps.has(next.id)) {
      j.lastStamp = next.id;
      if (next.id === 'oldcrane') yield* fetchStones(j);
    } else failed.set(next.id, (failed.get(next.id) ?? 0) + 1);
    log(next, arrived, j.stamps.has(next.id), j.time - began);
  }
  yield* openEverything(j);
}

/** Run a survey for real, step by step, until it is done or `stop` says so. */
export function runSurvey(journey, plan, { step = 1 / 60, stop = () => false } = {}) {
  for (const act of plan) {
    passTime(journey, step, act);
    if (journey.ending || stop(journey)) return journey;
  }
  return journey;
}
