// Gives anything that moves a place to stand: the point after folding, and which way is up there.
import { blankFoldedPoint, foldTheLand } from '../fold/fold-the-map-fold-the-land.js';
import { chain, shift, turnX, turnZ } from './matrix.js';

const spot = blankFoldedPoint();

/** The frame of a map point after folding, or null when it is tucked away. */
export function standOn(folds, x, y, height) {
  foldTheLand(folds, x, y, height, spot);
  if (!spot.shown) return null;
  const at = shift(spot.x, spot.y, spot.z);
  if (spot.lean === 0) return at;
  return chain(at, spot.axis === 0 ? turnZ(spot.lean * spot.side) : turnX(-spot.lean * spot.side));
}
