// Where a map point lies on the paper once it is folded: shut strips are gone, the standing part leans,
// and a fold that is only being tried is pinched up into a ridge between finger and thumb.
import { STAND_ANGLE, slideShut } from '../fold/fold-the-map-fold-the-land.js';
import { unslide } from '../find/unfold-a-point.js';

/** A pinched strip keeps this share of its width, and its ridge leans this far over the paper. */
const PINCHED = 0.5;
const LEAN = 0.2;
const LIFTED = STAND_ANGLE * 1.05;

/** The pinch as distances on the folded sheet: { axis, from, wide, much } or null if a fold is in the way. */
export function pinchOf(folds, strip, much) {
  if (!strip || folds.lift || much <= 0) return null;
  const [from, to] = [slideShut(folds, strip.axis, strip.a), slideShut(folds, strip.axis, strip.b)];
  return to > from ? { axis: strip.axis, from, wide: to - from, much } : null;
}

export function foldOnPaper(folds, x, y, pinch = null) {
  const at = [slideShut(folds, 0, x), slideShut(folds, 1, y)];
  const { lift } = folds;
  let up = false;
  if (lift) {
    const beyond = (at[lift.axis] - lift.near) * lift.side;
    if (beyond > 0) {
      const tucked = Math.min(beyond, lift.width * lift.tuck);
      at[lift.axis] = lift.near + lift.side * (beyond - tucked) * Math.cos(lift.angle * LIFTED);
      up = true;
    }
  } else if (pinch) {
    const t = at[pinch.axis] - pinch.from;
    const lost = pinch.much * (1 - PINCHED);
    if (t > 0) at[pinch.axis] -= Math.min(t, pinch.wide) * lost;
    const share = t / pinch.wide;
    if (share > 0 && share < 1) at[1 - pinch.axis] -= (1 - Math.abs(2 * share - 1)) * pinch.wide * LEAN * pinch.much;
  }
  return { x: at[0], y: at[1], up };
}

/** The map point under a spot on the folded sheet, for a pointer. */
export function paperToMap(folds, u, v, pinch = null) {
  const at = [u, v];
  const { lift } = folds;
  if (lift) {
    const beyond = (at[lift.axis] - lift.near) * lift.side;
    if (beyond > 0) at[lift.axis] = lift.near + (lift.side * beyond) / Math.cos(lift.angle * LIFTED) + lift.side * lift.width * lift.tuck;
  } else if (pinch) {
    const kept = 1 - pinch.much * (1 - PINCHED);
    const t = at[pinch.axis] - pinch.from;
    if (t > 0) at[pinch.axis] = pinch.from + (t < pinch.wide * kept ? t / kept : t + pinch.wide * (1 - kept));
  }
  return { x: unslide(folds, 0, at[0]), y: unslide(folds, 1, at[1]) };
}
