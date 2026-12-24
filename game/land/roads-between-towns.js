// The printed roads. Each one is walked out by a small planner that dislikes climbing and hates getting
// wet, and gladly joins a road that is already there; where it must cross a river it builds a bridge.
import { DEEP, WIDE } from './3-km-by-2-km.js';
import { placeById } from './24-landmarks-9-towns.js';
import { nearestRiver } from './rivers-run-to-the-sea.js';
import { smoothHeight } from './hills-of-stacked-paper.js';

const STEP = 25;
const ACROSS = WIDE / STEP + 1;
const DOWN = DEEP / STEP + 1;
export const ROAD_HALF = 4.2;

const PAIRS = [
  ['halfpenny', 'selvage'], ['halfpenny', 'gnomon'], ['halfpenny', 'skep'], ['selvage', 'quillmill'], ['selvage', 'antlers'],
  ['antlers', 'underleaf'], ['underleaf', 'toadstool'], ['underleaf', 'acorn'], ['acorn', 'owlpost'], ['quillmill', 'coldpress'],
  ['coldpress', 'signalhorn'], ['coldpress', 'skywinch'], ['skywinch', 'needles'], ['skywinch', 'icechoir'], ['gnomon', 'kitepost'],
  ['kitepost', 'blotting'], ['blotting', 'bucketmill'], ['blotting', 'heron'], ['blotting', 'ferrybell'], ['ferrybell', 'wetproof'],
  ['wetproof', 'inkwell'], ['kitepost', 'oldcrane'], ['oldcrane', 'gutterby'], ['gutterby', 'sisters'], ['gutterby', 'keyhole'],
  ['gutterby', 'pipecliff'], ['skep', 'paperweight'], ['paperweight', 'unprinted'], ['unprinted', 'errata'], ['errata', 'marginend'],
  ['marginend', 'blank'], ['marginend', 'longruler'], ['blank', 'toadstool'],
];

function planner(heights) {
  const size = ACROSS * DOWN;
  const ground = new Float32Array(size);
  const wet = new Uint8Array(size);
  const paved = new Uint8Array(size);
  for (let j = 0; j < DOWN; j += 1) {
    for (let i = 0; i < ACROSS; i += 1) {
      const k = j * ACROSS + i;
      ground[k] = smoothHeight(heights, i * STEP, j * STEP);
      const river = nearestRiver(i * STEP, j * STEP);
      wet[k] = river.away < 6 || ground[k] < 5 ? 1 : 0;
      if (i < 3 || j < 3 || i > ACROSS - 4 || j > DOWN - 4) wet[k] = 2;
    }
  }
  return { ground, wet, paved, cost: new Float32Array(size), from: new Int32Array(size) };
}

function plan(map, start, goal) {
  const { ground, wet, paved, cost, from } = map;
  const index = (p) => Math.round(p.y / STEP) * ACROSS + Math.round(p.x / STEP);
  const a = index(start);
  const b = index(goal);
  cost.fill(Infinity);
  cost[a] = 0;
  from[a] = -1;
  const open = [[0, a]];
  while (open.length > 0) {
    let best = 0;
    for (let i = 1; i < open.length; i += 1) if (open[i][0] < open[best][0]) best = i;
    const [spent, k] = open[best];
    open[best] = open[open.length - 1];
    open.pop();
    if (k === b) break;
    if (spent > cost[k]) continue;
    for (let dj = -1; dj <= 1; dj += 1) {
      for (let di = -1; di <= 1; di += 1) {
        const n = k + dj * ACROSS + di;
        if ((di === 0 && dj === 0) || n < 0 || n >= cost.length || wet[n] === 2) continue;
        const length = STEP * Math.hypot(di, dj);
        const climb = Math.abs(ground[n] - ground[k]) / length;
        const next = spent + length * (paved[n] ? 0.45 : 1) * (1 + 14 * climb * climb + 2 * climb) + (wet[n] ? 130 : 0);
        if (next >= cost[n]) continue;
        cost[n] = next;
        from[n] = k;
        open.push([next, n]);
      }
    }
  }
  const cells = [];
  for (let k = b; k >= 0; k = from[k]) cells.push(k);
  return cells.reverse();
}

/** Pull a planned line taut: every point moves towards its neighbours, the ends stay. */
function pullTaut(points, times) {
  let line = points;
  for (let n = 0; n < times; n += 1) line = line.map((p, i) => (i === 0 || i === line.length - 1 ? p : [0, 1].map((c) => p[c] * 0.4 + (line[i - 1][c] + line[i + 1][c]) * 0.3)));
  return line;
}

/** The nearest spot of an earlier road, so a joining road ends on it and not beside it. */
function joinTo(roads, end) {
  let best = null;
  for (const road of roads) for (const p of road.line) if (Math.hypot(p[0] - end[0], p[1] - end[1]) < (best ? best.away : 26)) best = { away: Math.hypot(p[0] - end[0], p[1] - end[1]), p };
  return best ? [...best.p] : end;
}

/** Cut the corners off a line until it bends like a road. */
export function roundCorners(points, times) {
  let line = points;
  for (let n = 0; n < times; n += 1) {
    const next = [line[0]];
    for (let i = 0; i < line.length - 1; i += 1) {
      const [p, q] = [line[i], line[i + 1]];
      next.push([p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]);
    }
    next.push(line[line.length - 1]);
    line = next;
  }
  return line;
}

/** Every road as a line of points, and every bridge as { x, y, yaw, river, run }. */
export function layRoads(heights) {
  const map = planner(heights);
  const roads = [];
  const bridges = [];
  for (const [one, other] of PAIRS) {
    const start = placeById(one);
    const goal = placeById(other);
    const cells = plan(map, start, goal);
    const fresh = cells.map((k) => !map.paved[k]);
    for (const k of cells) map.paved[k] = 1;
    // Only the new stretches are drawn; a road that joins another does not print it twice.
    let stretch = [];
    const finish = () => {
      if (stretch.length > 1) {
        const ends = [joinTo(roads, stretch[0]), joinTo(roads, stretch[stretch.length - 1])];
        roads.push({ from: one, to: other, line: roundCorners(pullTaut([ends[0], ...stretch.slice(1, -1), ends[1]], 4), 3) });
      }
      stretch = [];
    };
    cells.forEach((k, i) => {
      const at = [(k % ACROSS) * STEP, Math.floor(k / ACROSS) * STEP];
      if (i === 0) at[0] = start.x, at[1] = start.y;
      if (i === cells.length - 1) at[0] = goal.x, at[1] = goal.y;
      const joined = !fresh[i] && (i === 0 || !fresh[i - 1]) && (i === cells.length - 1 || !fresh[i + 1]);
      if (joined) finish();
      else stretch.push(at);
    });
    finish();
  }
  for (const road of roads) {
    let wetFrom = null;
    for (let i = 1; i < road.line.length; i += 1) {
      const [x, y] = road.line[i];
      const river = nearestRiver(x, y);
      if (river.away < 0 && !wetFrom) wetFrom = road.line[i - 1];
      if (river.away >= 0 && wetFrom) {
        const near = nearestRiver((x + wetFrom[0]) / 2, (y + wetFrom[1]) / 2);
        const yaw = Math.atan2(y - wetFrom[1], x - wetFrom[0]);
        if (!bridges.some((b) => Math.hypot(b.x - near.x, b.y - near.y) < 40)) bridges.push({ x: near.x, y: near.y, yaw, river: near.id, run: near.run, level: near.level });
        wetFrom = null;
      }
    }
  }
  return { roads, bridges };
}
