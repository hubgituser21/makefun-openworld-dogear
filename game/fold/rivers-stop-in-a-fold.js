// Tuck away any reach of a river and the water stops there. Below the fold the bed drains towards the
// sea, wheels and boats stand still, and what lay on the bottom can be walked to. Open it: water returns.
import { RIVERS } from '../land/rivers-run-to-the-sea.js';
import { tuckedStrips } from './what-the-fold-hides.js';

/** How fast a riverbed drains or fills, in metres of river a second. */
const DRAIN = 340;

/** For each river: `block` is where a fold stops it, and the bed is dry from `from` to `to`. */
export function fillRivers() {
  return RIVERS.map((river) => ({ block: Infinity, from: river.length, to: river.length }));
}

/** The first metre of a river that lies inside a tucked strip. */
export function whereItStops(river, strips) {
  let stop = Infinity;
  for (const strip of strips) {
    for (const point of river.line) {
      const t = strip.axis === 0 ? point.x : point.y;
      if (t > strip.a && t < strip.b) {
        stop = Math.min(stop, point.run);
        break;
      }
    }
  }
  return stop;
}

export function flowRivers(water, folds, dt) {
  const strips = tuckedStrips(folds);
  RIVERS.forEach((river, id) => {
    const bed = water[id];
    const block = whereItStops(river, strips);
    if (block < bed.block) {
      // A new stop: the bed starts to empty just below it.
      if (bed.from >= bed.to) bed.to = block;
      bed.from = Math.min(bed.from, block);
    }
    bed.block = block;
    if (block < Infinity) {
      if (bed.from < block) bed.from = Math.min(block, bed.from + DRAIN * dt);
      bed.to = Math.min(river.length, Math.max(bed.to, bed.from) + DRAIN * dt);
    } else if (bed.from < bed.to) bed.from = Math.min(bed.to, bed.from + DRAIN * dt);
    if (block === Infinity && bed.from >= bed.to) bed.from = bed.to = river.length;
  });
}

/** Is the bed of a river dry, `run` metres from its spring? */
export function isDry(water, id, run) {
  const bed = water?.[id];
  return bed !== undefined && run > bed.from && run < bed.to;
}

/** Is a river dry where it passes nearest to a place? */
export function isDryBeside(water, id, place) {
  let near = null;
  for (const point of RIVERS[id].line) {
    const away = Math.hypot(point.x - place.x, point.y - place.y);
    if (!near || away < near.away) near = { away, run: point.run };
  }
  return isDry(water, id, near.run);
}
