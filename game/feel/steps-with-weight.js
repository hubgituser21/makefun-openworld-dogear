// How a person walks. Speed is gathered and spent, never switched; hills cost breath, roads give it back,
// each kind of ground has its own step, and every paper layer is a small hop.
import { groundAt, depthAt, footingAt, WADE } from '../land/print-the-country.js';
import { keepOnSheet } from '../land/map-sheet.js';
import { slopeAt } from '../land/hills-of-stacked-paper.js';
import { stepAcross } from '../fold/walk-across-the-crease.js';
import { pushOutOfThings } from './walls-and-trunks-are-solid.js';
import { tearUnder } from '../fold/third-fold-tears-the-paper.js';

/** pace: share of full speed. stride: metres per double step. bounce: how high the body rides. */
export const FOOTING = {
  road: { pace: 1.3, stride: 7.6, bounce: 0.2 },
  planks: { pace: 1.1, stride: 6.4, bounce: 0.16 },
  stubble: { pace: 1, stride: 6.6, bounce: 0.26 },
  leaf: { pace: 0.94, stride: 6, bounce: 0.3 },
  snow: { pace: 0.78, stride: 5, bounce: 0.42 },
  rock: { pace: 0.9, stride: 5.6, bounce: 0.24 },
  mud: { pace: 0.74, stride: 4.8, bounce: 0.34 },
  salt: { pace: 0.98, stride: 6.8, bounce: 0.22 },
};
export const WALK_SPEED = 13;
export const RUN_SPEED = 20;
const GATHER = 34;
const SPEND = 46;

export function createWalker(x, y) {
  return { x, y, vx: 0, vz: 0, yaw: Math.PI, lean: 0, pitch: 0, stride: 0, height: 0, climb: 0, speed: 0, footing: 'road', travelled: 0, riding: false, rolled: 0 };
}

const turnTowards = (from, to, most) => {
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + Math.max(-most, Math.min(most, d));
};

const incline = { x: 0, y: 0 };

/** How fast the walk goes at a map point in a direction { dx, dy } of length 1. */
export function speedOver(country, x, y, dx, dy, water = null) {
  slopeAt(country.heights, x, y, incline);
  const uphill = incline.x * dx + incline.y * dy;
  const breath = uphill > 0 ? 1 / (1 + 1.5 * uphill) : 1 + Math.min(0.22, -uphill * 0.4);
  const wading = 1 - 0.45 * Math.min(1, depthAt(country, x, y, water) / WADE);
  return WALK_SPEED * FOOTING[footingAt(country, x, y)].pace * breath * wading;
}

/** One step of walking. `wish` is a direction in the world, its length 0 to 1. */
export function walk(walker, wish, running, dt, { country, folds, water = null, tears = [], solids = null }) {
  walker.footing = footingAt(country, walker.x, walker.y);
  const footing = FOOTING[walker.footing];
  const size = Math.hypot(wish.x, wish.z);
  const [ex, ez] = size > 0.01 ? [wish.x / size, wish.z / size] : [0, 0];
  const top = speedOver(country, walker.x, walker.y, ex, ez, water) * (running ? RUN_SPEED / WALK_SPEED : 1);
  const [tx, tz] = [wish.x * top, wish.z * top];
  const [dx, dz] = [tx - walker.vx, tz - walker.vz];
  const gap = Math.hypot(dx, dz);
  const change = Math.min(gap, (size > 0.01 ? GATHER : SPEND) * dt);
  if (gap > 1e-6) {
    walker.vx += (dx / gap) * change;
    walker.vz += (dz / gap) * change;
  }
  const before = { x: walker.x, y: walker.y };
  const free = (p) => depthAt(country, p.x, p.y, water) < WADE && !tearUnder(tears, p.x, p.y);
  const tries = [[walker.vx, walker.vz], [walker.vx, 0], [0, walker.vz]];
  for (const [vx, vz] of tries) {
    const next = keepOnSheet(stepAcross(folds, { x: before.x, y: before.y }, vx * dt, vz * dt));
    if (solids) pushOutOfThings(solids, folds, next);
    if (!free(next) && free(before)) continue;
    walker.x = next.x;
    walker.y = next.y;
    walker.vx = vx;
    walker.vz = vz;
    break;
  }
  walker.speed = Math.hypot(walker.vx, walker.vz);
  const moved = walker.speed * dt;
  walker.travelled += moved;
  walker.stride = (walker.stride + moved / footing.stride) % 1;
  if (walker.speed > 0.6) {
    const heading = Math.atan2(walker.vx, walker.vz);
    const turned = turnTowards(walker.yaw, heading, 9 * dt);
    const swing = Math.atan2(Math.sin(turned - walker.yaw), Math.cos(turned - walker.yaw)) / dt;
    walker.yaw = turned;
    walker.lean += (-swing * 0.035 * Math.min(1, walker.speed / RUN_SPEED) - walker.lean) * Math.min(1, 9 * dt);
  } else walker.lean += -walker.lean * Math.min(1, 9 * dt);
  const push = (Math.hypot(tx, tz) - walker.speed) / RUN_SPEED;
  walker.pitch += (0.1 * (walker.speed / RUN_SPEED) + 0.22 * push - walker.pitch) * Math.min(1, 8 * dt);
  restOnGround(walker, dt, groundAt(country, folds, walker.x, walker.y));
  return moved;
}

/** The body follows the ground on a stiff spring, so each layer is climbed and not teleported. */
export function restOnGround(walker, dt, ground) {
  walker.climb += ((ground - walker.height) * 260 - walker.climb * 26) * dt;
  walker.height += walker.climb * dt;
  if (walker.height < ground - 0.9) {
    walker.height = ground - 0.9;
    walker.climb = Math.max(walker.climb, 0);
  }
}
