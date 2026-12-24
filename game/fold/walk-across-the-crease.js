// Feet and folds. A step that reaches a shut crease comes out on the far side of the tucked strip; a step
// towards land that is standing up is stopped at its foot.
import { slideShut } from './fold-the-map-fold-the-land.js';

const FOOT_OF_THE_WALL = 7;

function crossShut(folds, axis, from, to) {
  for (const fold of folds.shut) {
    if (fold.axis !== axis) continue;
    if (from <= fold.a && to > fold.a) to += fold.b - fold.a;
    else if (from >= fold.b && to < fold.b) to -= fold.b - fold.a;
  }
  return to;
}

/** Move a map point { x, y } by a step in the world; both change only by what the folds allow. */
export function stepAcross(folds, point, dx, dy) {
  let x = crossShut(folds, 0, point.x, point.x + dx);
  let y = crossShut(folds, 1, point.y, point.y + dy);
  const lift = folds.lift;
  if (lift) {
    const [from, to] = lift.axis === 0 ? [point.x, x] : [point.y, y];
    const room = (t) => (lift.near - slideShut(folds, lift.axis, t)) * lift.side;
    if (room(to) < FOOT_OF_THE_WALL && room(to) < room(from)) {
      if (lift.axis === 0) x = point.x;
      else y = point.y;
    }
  }
  point.x = x;
  point.y = y;
  return point;
}

/** The straight distance between two map points once the folds have had their say; Infinity when one is hidden. */
export function foldedDistance(folds, p, q) {
  const [px, py, qx, qy] = [slideShut(folds, 0, p.x), slideShut(folds, 1, p.y), slideShut(folds, 0, q.x), slideShut(folds, 1, q.y)];
  const d = Math.hypot(qx - px, qy - py);
  return d === d ? d : Infinity;
}
