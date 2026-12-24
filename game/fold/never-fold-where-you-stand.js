// The laws of folding. A fold that would trap somebody, cross an old one or need a clip you do not have
// is refused, with the reason in words.
import { CREASE_EVERY, DEEP, WIDE, clamp } from '../land/3-km-by-2-km.js';

export const NARROWEST = CREASE_EVERY;
export const WIDEST = 1200;
/** The walker keeps at least this far from a crease while the land beyond it moves. */
export const STAND_BACK = 24;

export const snapToCrease = (t, axis) => clamp(Math.round(t / CREASE_EVERY) * CREASE_EVERY, CREASE_EVERY, (axis === 0 ? WIDE : DEEP) - CREASE_EVERY);

/** Null when the strip { axis, a, b } may be folded, or why it may not. */
export function whyNotFold(folds, strip, walker, clips) {
  const { axis, a, b } = strip;
  if (folds.lift) return 'ONE FOLD AT A TIME';
  if (folds.shut.length >= clips) return 'NO CLIP LEFT';
  if (b - a < NARROWEST) return 'TOO NARROW TO FOLD';
  if (b - a > WIDEST) return 'TOO WIDE FOR ONE CLIP';
  const at = axis === 0 ? walker.x : walker.y;
  if (at > a - STAND_BACK && at < b + STAND_BACK) return 'YOU ARE STANDING ON IT';
  for (const old of folds.shut) if (old.axis === axis && old.a <= b && old.b >= a) return 'A CLIP IS ALREADY THERE';
  return null;
}

/** The strip that starts a little way ahead of the walker, in the direction they look. */
export function stripAhead(walker, looking, width, gap = 60) {
  const axis = Math.abs(looking.x) > Math.abs(looking.z) ? 0 : 1;
  const at = axis === 0 ? walker.x : walker.y;
  const forward = (axis === 0 ? looking.x : looking.z) > 0;
  if (forward) {
    const a = snapToCrease(at + gap + CREASE_EVERY / 2, axis);
    return { axis, a, b: snapToCrease(a + width, axis) };
  }
  const b = snapToCrease(at - gap - CREASE_EVERY / 2, axis);
  return { axis, a: snapToCrease(b - width, axis), b };
}
