// Paper remembers. A crease turns white on its first fold, goes soft on its second, and on the third it
// tears: a gorge right through the country that stays for good, to be walked round, folded over or taped.
import { CREASE_EVERY, DEEP, MARGIN, WIDE, clamp } from '../land/3-km-by-2-km.js';

export const FOLDS_TO_TEAR = 3;
export const MOST_TEARS = 4;
/** A tear opens this far to each side of the clip, and is this wide. */
export const TEAR_REACH = 230;
export const TEAR_HALF = 7;
const TAPE_HALF = 7;

export const creaseKey = (axis, at) => `${axis}:${at}`;
export const wearOf = (journey, axis, at) => journey.wear.get(creaseKey(axis, at)) ?? 0;

/** Count a finished fold on both its creases; returns the tears it opened. */
export function wearTheCreases(journey, fold) {
  const opened = [];
  for (const at of [fold.a, fold.b]) {
    if (journey.printedCreases.has(creaseKey(fold.axis, at))) continue;
    const worn = wearOf(journey, fold.axis, at) + 1;
    journey.wear.set(creaseKey(fold.axis, at), worn);
    if (worn < FOLDS_TO_TEAR || journey.tears.length >= MOST_TEARS || journey.tears.some((t) => t.axis === fold.axis && t.at === at)) continue;
    const far = (fold.axis === 0 ? DEEP : WIDE) - MARGIN;
    const tear = { axis: fold.axis, at, from: clamp(fold.clipOn - TEAR_REACH, MARGIN, far), to: clamp(fold.clipOn + TEAR_REACH, MARGIN, far), tapes: [] };
    journey.tears.push(tear);
    opened.push(tear);
  }
  return opened;
}

/** The tear a point has fallen into, unless there is tape under it. */
export function tearUnder(tears, x, y) {
  for (const tear of tears) {
    const [t, s] = tear.axis === 0 ? [x, y] : [y, x];
    if (Math.abs(t - tear.at) < TEAR_HALF && s > tear.from && s < tear.to && !tear.tapes.some((at) => Math.abs(at - s) < TAPE_HALF)) return tear;
  }
  return null;
}

/** The tear within a step or two of a walker, for the offer to tape it. */
export function tearNear(tears, x, y, reach = 16) {
  return tears.find((tear) => {
    const [t, s] = tear.axis === 0 ? [x, y] : [y, x];
    return Math.abs(t - tear.at) < TEAR_HALF + reach && s > tear.from && s < tear.to && !tear.tapes.some((at) => Math.abs(at - s) < 30);
  });
}

export function tapeAcross(journey, tear) {
  if (journey.tape < 1) return false;
  journey.tape -= 1;
  tear.tapes.push(tear.axis === 0 ? journey.walker.y : journey.walker.x);
  return true;
}

/** Linen on the back of the sheet: the most worn crease that has not torn is as good as new. */
export function patchWorstCrease(journey) {
  let worst = null;
  for (const [key, worn] of journey.wear) if (worn < FOLDS_TO_TEAR && worn > 0 && (!worst || worn > worst.worn)) worst = { key, worn };
  if (!worst) return null;
  journey.wear.set(worst.key, 0);
  return worst.key;
}

/** Does the dog hesitate? He knows when a crease beside him has one fold left. */
export function creaseAboutToTear(journey, x, y, reach = 60) {
  for (const [key, worn] of journey.wear) {
    if (worn !== FOLDS_TO_TEAR - 1) continue;
    const [axis, at] = key.split(':').map(Number);
    if (Math.abs((axis === 0 ? x : y) - at) < reach) return { axis, at };
  }
  return null;
}

export const CREASES_ON_THE_SHEET = WIDE / CREASE_EVERY - 1 + (DEEP / CREASE_EVERY - 1);
