// Finds the quickest way on foot or on the wheel through the country as it is folded right now. Roads are
// followed, rivers need a bridge or a dry bed, and a shut crease is simply the next step.
import { isDry } from '../fold/rivers-stop-in-a-fold.js';
import { slideShut } from '../fold/fold-the-map-fold-the-land.js';
import { TEAR_HALF, tearUnder } from '../fold/third-fold-tears-the-paper.js';
import { CELL, COLUMNS, DEEP, MARGIN, ROWS, WIDE, clamp } from '../land/map-sheet.js';
import { depthAt, WADE } from '../land/print-the-country.js';
import { LANDMARKS } from '../land/24-landmarks-9-towns.js';
import { solidRound } from '../feel/walls-and-trunks-are-solid.js';
import { WALK_SPEED, speedOver } from '../feel/steps-with-weight.js';
import { WHEEL_WADES, wheelSpeedOver } from '../feel/wheel-leans-into-turns.js';
import { unfoldPoint } from './unfold-a-point.js';

const STEP = 25;
const ACROSS = WIDE / STEP + 1;
const DOWN = DEEP / STEP + 1;
const EVERY = 6.25;
const FASTEST = 44;
/** Going through a building is no way at all; going round it always wins. */
const THROUGH_A_WALL = 9;

const inTheWay = (x, y) => LANDMARKS.some((mark) => Math.abs(mark.x - x) < 40 && Math.hypot(mark.x - x, mark.y - y) < solidRound(mark) + 3);

const inside = (x, y) => x >= MARGIN && y >= MARGIN && x <= WIDE - MARGIN && y <= DEEP - MARGIN;

/** Measure one straight stretch of the printed map: metres, seconds each way, and the river it needs dry. */
function surveyStretch(country, ax, ay, bx, by) {
  const metres = Math.hypot(bx - ax, by - ay);
  const steps = Math.max(1, Math.ceil(metres / EVERY));
  const [dx, dy] = metres > 0 ? [(bx - ax) / metres, (by - ay) / metres] : [1, 0];
  const way = { metres, foot: 0, footBack: 0, wheel: 0, wheelBack: 0, river: -1, run: 0 };
  for (let i = 0; i < steps; i += 1) {
    const t = (i + 0.5) / steps;
    const [x, y] = [ax + (bx - ax) * t, ay + (by - ay) * t];
    if (!inside(x, y)) return null;
    const deep = depthAt(country, x, y);
    if (deep >= WADE * 0.85) {
      const k = Math.round(clamp(y / CELL, 0, ROWS)) * (COLUMNS + 1) + Math.round(clamp(x / CELL, 0, COLUMNS));
      if (country.rivers.away[k] >= 24 || depthAt(country, x, y, country.allDry) >= WADE * 0.85) return null;
      way.river = country.rivers.river[k];
      way.run = country.rivers.run[k];
    }
    const part = (metres / steps) * (inTheWay(x, y) ? THROUGH_A_WALL : 1);
    // The wheel turns back at a ford that feet can still wade.
    if (deep >= WHEEL_WADES && deep < WADE * 0.85) way.wheel = way.wheelBack = Infinity;
    way.foot += part / speedOver(country, x, y, dx, dy, country.allDry);
    way.footBack += part / speedOver(country, x, y, -dx, -dy, country.allDry);
    way.wheel += part / wheelSpeedOver(country, x, y, dx, dy);
    way.wheelBack += part / wheelSpeedOver(country, x, y, -dx, -dy);
  }
  return way;
}

/** Every crossing point of the country and the ways between them, surveyed once at the start. */
export function chartTheWays(country) {
  country.allDry = [0, 1, 2].map(() => ({ from: -1, to: Infinity }));
  const chart = { x: [], y: [], ways: [], grid: ACROSS * DOWN };
  for (let j = 0; j < DOWN; j += 1) for (let i = 0; i < ACROSS; i += 1) addSpot(chart, i * STEP, j * STEP);
  for (let j = 0; j < DOWN; j += 1) {
    for (let i = 0; i < ACROSS; i += 1) {
      const k = j * ACROSS + i;
      for (const [di, dj] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
        if (i + di < 0 || i + di >= ACROSS || j + dj >= DOWN) continue;
        join(chart, country, k, k + dj * ACROSS + di);
      }
    }
  }
  for (const road of country.roads) chartRoad(chart, country, road.line);
  return chart;
}

function addSpot(chart, x, y) {
  chart.x.push(x);
  chart.y.push(y);
  chart.ways.push([]);
  return chart.x.length - 1;
}

function join(chart, country, p, q) {
  const way = surveyStretch(country, chart.x[p], chart.y[p], chart.x[q], chart.y[q]);
  if (!way) return;
  chart.ways[p].push({ to: q, metres: way.metres, foot: way.foot, wheel: way.wheel, river: way.river, run: way.run });
  chart.ways[q].push({ to: p, metres: way.metres, foot: way.footBack, wheel: way.wheelBack, river: way.river, run: way.run });
}

const gridSpotsNear = (x, y) => {
  const [i, j] = [Math.floor(x / STEP), Math.floor(y / STEP)];
  const spots = [];
  for (let dj = 0; dj <= 1; dj += 1) for (let di = 0; di <= 1; di += 1) if (i + di >= 0 && i + di < ACROSS && j + dj >= 0 && j + dj < DOWN) spots.push((j + dj) * ACROSS + i + di);
  return spots;
};

/** Add a road, printed or measured, to the chart: its own spots in a row, tied to the open land beside it. */
export function chartRoad(chart, country, line) {
  let before = -1;
  let since = Infinity;
  line.forEach(([x, y], n) => {
    if (n > 0) since += Math.hypot(x - line[n - 1][0], y - line[n - 1][1]);
    if (since < 20 && n < line.length - 1) return;
    since = 0;
    const spot = addSpot(chart, x, y);
    if (before >= 0) join(chart, country, before, spot);
    for (const k of gridSpotsNear(x, y)) join(chart, country, spot, k);
    // Where two roads touch, they are one road.
    for (let k = chart.grid; k < spot - 1; k += 1) if (Math.hypot(chart.x[k] - x, chart.y[k] - y) < 16) join(chart, country, spot, k);
    before = spot;
  });
}

/** A heap that always gives back the smallest number first. */
function smallestFirst() {
  const keys = [];
  const values = [];
  const swap = (p, q) => {
    [keys[p], keys[q]] = [keys[q], keys[p]];
    [values[p], values[q]] = [values[q], values[p]];
  };
  return {
    size: () => keys.length,
    put(key, value) {
      let i = keys.push(key) - 1;
      values.push(value);
      while (i > 0 && keys[(i - 1) >> 1] > keys[i]) {
        swap(i, (i - 1) >> 1);
        i = (i - 1) >> 1;
      }
    },
    take() {
      const value = values[0];
      swap(0, keys.length - 1);
      keys.pop();
      values.pop();
      for (let i = 0; ;) {
        const [l, r] = [i * 2 + 1, i * 2 + 2];
        let least = i;
        if (l < keys.length && keys[l] < keys[least]) least = l;
        if (r < keys.length && keys[r] < keys[least]) least = r;
        if (least === i) return value;
        swap(i, least);
        i = least;
      }
    },
  };
}

/** One straight stretch over the folded land, in folded metres; null when something is in the way. */
function straightStretch(country, state, p, q) {
  const metres = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const steps = Math.max(1, Math.ceil(metres / EVERY));
  const [dx, dy] = metres > 0 ? [(q[0] - p[0]) / metres, (q[1] - p[1]) / metres] : [1, 0];
  const deepest = state.wheel ? WHEEL_WADES : WADE * 0.85;
  let seconds = 0;
  for (let i = 0; i < steps; i += 1) {
    const t = (i + 0.5) / steps;
    const at = unfoldPoint(state.folds, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t);
    if (!inside(at.x, at.y) || depthAt(country, at.x, at.y, state.water) >= deepest || tearUnder(state.tears, at.x, at.y)) return null;
    seconds += (inTheWay(at.x, at.y) ? THROUGH_A_WALL : 1) * metres / steps / (state.wheel ? wheelSpeedOver(country, at.x, at.y, dx, dy) : speedOver(country, at.x, at.y, dx, dy, state.water));
  }
  return { metres, seconds };
}

/** Pull the line of a route tight wherever going straight is at least as quick. */
function pullTight(country, state, line) {
  const out = [line[0]];
  let [metres, seconds] = [0, 0];
  const pieces = line.slice(1).map((q, i) => straightStretch(country, state, line[i], q) ?? { metres: Math.hypot(q[0] - line[i][0], q[1] - line[i][1]), seconds: Math.hypot(q[0] - line[i][0], q[1] - line[i][1]) / WALK_SPEED });
  for (let i = 0; i < line.length - 1;) {
    let taken = { to: i + 1, ...pieces[i] };
    for (const far of [40, 24, 14, 8, 4, 2]) {
      const to = Math.min(line.length - 1, i + far);
      if (to <= taken.to) continue;
      const straight = straightStretch(country, state, line[i], line[to]);
      let along = 0;
      for (let n = i; n < to; n += 1) along += pieces[n].seconds;
      if (straight && straight.seconds <= along * 1.002) {
        taken = { to, ...straight };
        break;
      }
    }
    metres += taken.metres;
    seconds += taken.seconds;
    out.push(line[taken.to]);
    i = taken.to;
  }
  return { line: out, metres, seconds };
}

/**
 * The quickest way between two map points: { line, metres, seconds }, the line in folded metres. `state`
 * is { folds, water, tears, wheel }. Null when there is no way at all.
 */
export function findTheWay(chart, country, state, from, to, { tight = true } = {}) {
  const { folds, water, tears = [], wheel = false } = state;
  const flat = (p) => [slideShut(folds, 0, p.x), slideShut(folds, 1, p.y)];
  const [start, goal] = [flat(from), flat(to)];
  if ([...start, ...goal].some(Number.isNaN)) return null;
  const count = chart.x.length;
  const ways = new Map();
  const link = (k, way) => (ways.has(k) ? ways.get(k).push(way) : ways.set(k, [way]));
  const reachable = (k) => !Number.isNaN(slideShut(folds, 0, chart.x[k])) && !Number.isNaN(slideShut(folds, 1, chart.y[k])) && !(tears.length > 0 && tearUnder(tears, chart.x[k], chart.y[k]));
  const placeOf = (k) => (k === count ? start : k === count + 1 ? goal : [slideShut(folds, 0, chart.x[k]), slideShut(folds, 1, chart.y[k])]);
  const near = (p) => {
    const spots = [];
    const [i, j] = [Math.round(p.x / STEP), Math.round(p.y / STEP)];
    for (let dj = -1; dj <= 1; dj += 1) for (let di = -1; di <= 1; di += 1) if (i + di >= 0 && i + di < ACROSS && j + dj >= 0 && j + dj < DOWN) spots.push((j + dj) * ACROSS + i + di);
    for (let k = chart.grid; k < count; k += 1) if (Math.abs(chart.x[k] - p.x) < 34 && Math.abs(chart.y[k] - p.y) < 34) spots.push(k);
    return spots.filter(reachable);
  };
  const tied = { ...state, tears };
  const tie = (k, q, p, back) => {
    const way = straightStretch(country, tied, back ? q : p, back ? p : q);
    if (way) link(back ? k : count, { to: back ? count + 1 : k, metres: way.metres, foot: way.seconds, wheel: way.seconds, river: -1, run: 0 });
  };
  for (const k of near(from)) tie(k, placeOf(k), start, false);
  for (const k of near(to)) tie(k, placeOf(k), goal, true);
  const direct = Math.hypot(goal[0] - start[0], goal[1] - start[1]) < 60 ? straightStretch(country, tied, start, goal) : null;
  if (direct) link(count, { to: count + 1, metres: direct.metres, foot: direct.seconds, wheel: direct.seconds, river: -1, run: 0 });
  // Both edges of a shut strip are the same line on the ground.
  for (const fold of folds.shut) {
    const [a, b] = [fold.a / STEP, fold.b / STEP];
    for (let n = 0; n < (fold.axis === 0 ? DOWN : ACROSS); n += 1) {
      const [p, q] = fold.axis === 0 ? [n * ACROSS + a, n * ACROSS + b] : [a * ACROSS + n, b * ACROSS + n];
      if (!reachable(p) || !reachable(q)) continue;
      link(p, { to: q, metres: 0, foot: 0, wheel: 0, river: -1, run: 0 });
      link(q, { to: p, metres: 0, foot: 0, wheel: 0, river: -1, run: 0 });
    }
  }
  for (const tear of tears) for (const tape of tear.tapes) layTape(chart, link, tear, tape, reachable);
  const spent = new Float64Array(count + 2).fill(Infinity);
  const came = new Int32Array(count + 2).fill(-1);
  const open = smallestFirst();
  const guess = (k) => {
    const p = placeOf(k);
    return Math.hypot(goal[0] - p[0], goal[1] - p[1]) / FASTEST;
  };
  spent[count] = 0;
  open.put(guess(count), count);
  const done = new Uint8Array(count + 2);
  const pace = wheel ? 'wheel' : 'foot';
  while (open.size() > 0) {
    const k = open.take();
    if (k === count + 1) break;
    if (done[k]) continue;
    done[k] = 1;
    for (const list of [k < count ? chart.ways[k] : [], ways.get(k) ?? []]) {
      for (const way of list) {
        const n = way.to;
        if (done[n]) continue;
        const next = spent[k] + way[pace];
        if (next >= spent[n]) continue;
        if (way.river >= 0 && !isDry(water, way.river, way.run)) continue;
        if (n < count && !reachable(n)) continue;
        if (tears.length > 0 && way.metres > 0 && k < count && n < count && crossesTear(tears, chart, k, n)) continue;
        spent[n] = next;
        came[n] = k;
        open.put(next + guess(n), n);
      }
    }
  }
  if (came[count + 1] < 0) return null;
  const line = [];
  for (let k = count + 1; k >= 0; k = came[k]) {
    const p = placeOf(k);
    const last = line[line.length - 1];
    if (!last || Math.hypot(last[0] - p[0], last[1] - p[1]) > 0.01) line.push(p);
  }
  line.reverse();
  if (line.length < 2) return { line: [start, goal], metres: 0, seconds: 0 };
  if (tight) return pullTight(country, tied, line);
  let metres = 0;
  for (let i = 1; i < line.length; i += 1) metres += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  return { line, metres, seconds: spent[count + 1] };
}

/** The same route, but ending at the wall of the place it leads to, where feet really stop. */
export function stopAtTheDoor(route, round) {
  if (!route) return route;
  const line = [...route.line];
  const goal = line[line.length - 1];
  let { metres } = route;
  while (line.length > 2 && Math.hypot(line[line.length - 2][0] - goal[0], line[line.length - 2][1] - goal[1]) < round) {
    const last = line.pop();
    metres -= Math.hypot(last[0] - line[line.length - 1][0], last[1] - line[line.length - 1][1]);
  }
  const [p, q] = [line[line.length - 2], line[line.length - 1]];
  const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
  let keep = long;
  while (keep > 0 && Math.hypot(p[0] + ((q[0] - p[0]) * keep) / long - goal[0], p[1] + ((q[1] - p[1]) * keep) / long - goal[1]) < round) keep -= 0.5;
  keep = Math.max(0, keep);
  if (long > 0) line[line.length - 1] = [p[0] + ((q[0] - p[0]) * keep) / long, p[1] + ((q[1] - p[1]) * keep) / long];
  metres = Math.max(0, metres - (long - keep));
  return { line, metres, seconds: route.metres > 0 ? (route.seconds * metres) / route.metres : 0 };
}

function crossesTear(tears, chart, k, n) {
  return tears.some((tear) => {
    const [p, q] = tear.axis === 0 ? [chart.x[k], chart.x[n]] : [chart.y[k], chart.y[n]];
    const s = tear.axis === 0 ? chart.y[k] : chart.x[k];
    return Math.sign(p - tear.at) !== Math.sign(q - tear.at) && Math.min(Math.abs(p - tear.at), Math.abs(q - tear.at)) < STEP && s > tear.from && s < tear.to;
  });
}

/** Tape across a tear joins the nearest open spots on both sides. */
function layTape(chart, link, tear, at, reachable) {
  const n = Math.round(at / STEP);
  const [i, j] = [Math.round(tear.at / STEP), Math.round(tear.at / STEP)];
  const [p, q] = tear.axis === 0 ? [n * ACROSS + i - 1, n * ACROSS + i + 1] : [(j - 1) * ACROSS + n, (j + 1) * ACROSS + n];
  if (!reachable(p) || !reachable(q)) return;
  const metres = 2 * STEP + TEAR_HALF;
  for (const [a, b] of [[p, q], [q, p]]) link(a, { to: b, metres, foot: metres / WALK_SPEED, wheel: metres / WALK_SPEED, river: -1, run: 0 });
}
