// What hands do to the map: raise a country, hold it standing, close it under a clip, let it down, or
// open an old fold again. Only one fold is ever in the hands; finished ones lie shut under their clips.
import { ease } from '../land/3-km-by-2-km.js';
import { slideShut } from './fold-the-map-fold-the-land.js';

const RAISE_SECONDS = 1.9;
const CLOSE_SECONDS = 2.3;

export function openMap() {
  return { shut: [], lift: null };
}

/** The side of a strip that will move: always the one the walker is not on. */
export function sideThatMoves({ axis, a }, walker) {
  return (axis === 0 ? walker.x : walker.y) <= a ? 1 : -1;
}

function takeInHand(folds, strip, walker) {
  const side = sideThatMoves(strip, walker);
  // The clip is remembered where it bites the map; the picture of it slides with the other folds.
  const clipOn = strip.clipOn ?? (strip.axis === 0 ? walker.y : walker.x);
  const clipAt = slideShut(folds, 1 - strip.axis, clipOn) || clipOn;
  const near = slideShut(folds, strip.axis, side > 0 ? strip.a : strip.b);
  return { axis: strip.axis, a: strip.a, b: strip.b, side, near, width: strip.b - strip.a, clipOn, clipAt, angle: 0, tuck: 0, progress: 0, doing: 'raise' };
}

/** Start lifting everything beyond a strip { axis, a, b }. */
export function raise(folds, strip, walker) {
  folds.lift = takeInHand(folds, strip, walker);
  return folds.lift;
}

export function letDown(folds) {
  if (folds.lift && folds.lift.doing !== 'close') folds.lift.doing = 'lower';
}

/** Tuck the strip into the crease; the standing land comes down with its far edge on the near one. */
export function closeFold(folds) {
  if (!folds.lift || folds.lift.doing === 'close') return;
  folds.lift.doing = 'close';
  folds.lift.progress = 0;
}

/**
 * Take a finished fold back into the hands and open it. The walker may stand on the other side by now, so
 * the side that moves is chosen again; returns how far that slides the whole picture, for the camera.
 */
export function reopen(folds, index, walker) {
  const [old] = folds.shut.splice(index, 1);
  const lift = takeInHand(folds, old, walker);
  lift.tuck = 1;
  lift.doing = 'open';
  folds.lift = lift;
  const slid = lift.side === old.side ? 0 : old.side * lift.width;
  return old.axis === 0 ? { x: slid, z: 0 } : { x: 0, z: slid };
}

/** Move the fold in hand along; returns 'standing', 'shut', 'flat' or 'open' in the moment it gets there. */
export function moveFold(folds, dt) {
  const lift = folds.lift;
  if (!lift) return null;
  if (lift.doing === 'raise') {
    lift.progress = Math.min(1, lift.progress + dt / RAISE_SECONDS);
    lift.angle = ease(0, 1, lift.progress);
    if (lift.progress < 1) return null;
    lift.doing = 'hold';
    return 'standing';
  }
  if (lift.doing === 'lower') {
    lift.angle = Math.max(0, lift.angle - dt / (RAISE_SECONDS * 0.7));
    if (lift.angle > 0) return null;
    folds.lift = null;
    return 'flat';
  }
  if (lift.doing === 'close') {
    lift.progress = Math.min(1, lift.progress + dt / CLOSE_SECONDS);
    poseWhileTucking(lift, lift.progress);
    if (lift.progress < 1) return null;
    folds.lift = null;
    folds.shut.push({ axis: lift.axis, a: lift.a, b: lift.b, side: lift.side, clipOn: lift.clipOn });
    return 'shut';
  }
  if (lift.doing === 'open') {
    lift.progress = Math.min(1, lift.progress + dt / CLOSE_SECONDS);
    poseWhileTucking(lift, 1 - lift.progress);
    if (lift.progress < 1) return null;
    lift.doing = 'lower';
    return 'open';
  }
  return null;
}

function poseWhileTucking(lift, t) {
  lift.tuck = ease(0, 0.86, t);
  lift.angle = 1 - ease(0.3, 1, t);
}
