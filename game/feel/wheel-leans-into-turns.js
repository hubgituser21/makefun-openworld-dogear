// The measuring wheel: three men high, slow to start and slow to stop. It leans into a turn like a coin,
// flies along roads, sinks in snow and mud, and no gate or river will take it.
import { depthAt, footingAt, groundAt } from '../land/print-the-country.js';
import { slopeAt } from '../land/hills-of-stacked-paper.js';
import { keepOnSheet } from '../land/map-sheet.js';
import { stepAcross } from '../fold/walk-across-the-crease.js';
import { tearUnder } from '../fold/third-fold-tears-the-paper.js';
import { restOnGround } from './steps-with-weight.js';
import { pushOutOfThings } from './walls-and-trunks-are-solid.js';

/** Metres rolled in one turn of the big wheel. */
export const WHEEL_ROUND = 30.2;
/** Full speed on each kind of ground, in metres a second. */
const WHEEL_SPEED = { road: 40, planks: 30, stubble: 27, leaf: 21, snow: 13, rock: 20, mud: 12, salt: 32 };
const TOO_DEEP = 1.1;
/** What the route finder trusts it with. */
export const WHEEL_WADES = 0.95;
const slope = { x: 0, y: 0 };

export function wheelSpeedOver(country, x, y, dx, dy) {
  slopeAt(country.heights, x, y, slope);
  const uphill = slope.x * dx + slope.y * dy;
  return WHEEL_SPEED[footingAt(country, x, y)] * (uphill > 0 ? 1 / (1 + 2.6 * uphill) : 1 + Math.min(0.3, -uphill * 0.9));
}

/** One moment of riding. The wish steers and pushes; the wheel answers in its own time. */
export function ride(walker, wish, dt, journey) {
  const { country, folds, water, tears, solids } = journey;
  const push = Math.hypot(wish.x, wish.z);
  const [sin, cos] = [Math.sin(walker.yaw), Math.cos(walker.yaw)];
  const top = wheelSpeedOver(country, walker.x, walker.y, sin, cos);
  let turn = 0;
  if (push > 0.01) {
    const heading = Math.atan2(wish.x, wish.z);
    const off = Math.atan2(Math.sin(heading - walker.yaw), Math.cos(heading - walker.yaw));
    // The faster it rolls, the wider it turns.
    const most = 2.3 / (1 + walker.speed / 15);
    turn = Math.max(-most, Math.min(most, off * 3));
    const along = Math.max(0, Math.cos(off));
    const goal = top * push * (0.25 + 0.75 * along);
    walker.speed += Math.max(-26 * dt, Math.min(11 * dt, goal - walker.speed));
  } else walker.speed = Math.max(0, walker.speed - (4 + walker.speed * 0.22) * dt);
  walker.yaw += turn * dt;
  walker.lean += (-Math.atan((turn * walker.speed) / 24) - walker.lean) * Math.min(1, 6 * dt);
  walker.pitch += ((goalPitch(walker, top) - walker.pitch) * Math.min(1, 5 * dt));
  walker.vx = Math.sin(walker.yaw) * walker.speed;
  walker.vz = Math.cos(walker.yaw) * walker.speed;
  const before = { x: walker.x, y: walker.y };
  const free = (p) => depthAt(country, p.x, p.y, water) < TOO_DEEP && !tearUnder(tears, p.x, p.y);
  const next = keepOnSheet(stepAcross(folds, { ...before }, walker.vx * dt, walker.vz * dt));
  if (pushOutOfThings(solids, folds, next, 2)) walker.speed *= Math.max(0, 1 - 2.5 * dt);
  if (free(next) || !free(before)) [walker.x, walker.y] = [next.x, next.y];
  else walker.speed *= Math.max(0, 1 - 9 * dt);
  const stopped = next.x === before.x && next.y === before.y && walker.speed > 3;
  if (stopped) walker.speed *= Math.max(0, 1 - 9 * dt);
  const moved = Math.hypot(next.x - before.x, next.y - before.y) > 60 ? walker.speed * dt : Math.hypot(walker.x - before.x, walker.y - before.y);
  walker.travelled += moved;
  walker.rolled = (walker.rolled ?? 0) + moved / WHEEL_ROUND;
  walker.footing = footingAt(country, walker.x, walker.y);
  restOnGround(walker, dt, groundAt(country, folds, walker.x, walker.y));
  return moved;
}

const goalPitch = (walker, top) => 0.1 * Math.min(1, walker.speed / Math.max(8, top));
