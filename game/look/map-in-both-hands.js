// Where the surveyor holds the map: out in front, north side up like the land itself, tilted so that both
// they and we can read it. It is folded by the same function as the country, only much smaller.
import { DEEP, WIDE } from '../land/3-km-by-2-km.js';
import { chain, grow, shift, turnX, turnY } from './matrix.js';

/** `stand` is the surveyor's place, `holding` how far the map is raised, `wide` its width in metres. */
export function poseMapInHands(stand, walker, holding, wide = 6.6) {
  const scale = wide / WIDE;
  const out = 1.9 + 0.75 * holding;
  // The printed north keeps pointing north, whichever way the surveyor has turned.
  return chain(
    stand,
    turnY(walker.yaw),
    shift(-0.9 * holding, 2.3 + 1.25 * holding, out),
    turnY(-walker.yaw),
    turnY(walker.yaw - Math.PI),
    turnX(0.5 - 0.1 * holding),
    turnY(Math.PI - walker.yaw),
    grow(scale),
    shift(-WIDE / 2, 0, -DEEP / 2),
  );
}
