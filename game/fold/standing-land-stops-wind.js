// A country standing on its edge is a wall. Behind it the wind drops and the shade is deep; and a crease
// that has been shut is a narrow door, where the same wind blows twice as hard.
import { STAND_REACH, slideShut } from './fold-the-map-fold-the-land.js';

const LEE = 760;
const DOOR = 300;

/** The wind of an hour: where it blows to, and how strongly from 0 to 1. It turns slowly through the day. */
export function windOfTheHour(day, hour) {
  const turn = 0.35 * Math.sin(hour * 0.9 + day * 2.1) + 0.2 * Math.sin(hour * 2.3);
  return { x: Math.cos(turn), z: Math.sin(turn), force: 0.56 + 0.1 * Math.sin(hour * 1.7 + day) };
}

/** Metres from a place to the foot of the standing land; negative on the wall, Infinity when nothing stands. */
export function metresToTheWall(folds, place) {
  const lift = folds.lift;
  if (!lift || lift.angle < 0.55) return Infinity;
  const flat = slideShut(folds, lift.axis, lift.axis === 0 ? place.x : place.y);
  return (lift.near - flat) * lift.side;
}

/** How hard the wind blows at a place, 0 to 1, after the standing land and the shut creases have had their say. */
export function windAt(journey, place) {
  const { folds, wind } = journey;
  let force = wind.force;
  const wall = metresToTheWall(folds, place);
  if (wall < 0) return 0;
  if (wall < LEE) {
    const lift = folds.lift;
    const from = -(lift.axis === 0 ? wind.x : wind.z) * lift.side;
    if (from > 0.3) force *= Math.min(1, 0.12 + 0.75 * (wall / LEE) ** 2 + 0.6 * (1 - lift.angle));
  }
  for (const fold of folds.shut) {
    const seam = slideShut(folds, fold.axis, fold.side > 0 ? fold.a : fold.b);
    const away = Math.abs(slideShut(folds, fold.axis, fold.axis === 0 ? place.x : place.y) - seam);
    if (away < DOOR) force = Math.min(1, force + 0.4 * (1 - away / DOOR));
  }
  return force;
}

/** Is a place up on the standing land, where it can be seen like a page? */
export function isOnStandingLand(folds, place, { high = 900, wide = STAND_REACH[0] * 1.15 } = {}) {
  const lift = folds.lift;
  if (!lift || lift.angle < 0.95 || lift.tuck > 0.05) return false;
  const up = -metresToTheWall(folds, place);
  const along = slideShut(folds, 1 - lift.axis, lift.axis === 0 ? place.y : place.x);
  return up > 20 && up < high && Math.abs(along - lift.clipAt) < wide;
}

/** Does standing land keep the sun off a place? The wall must stand on the side the sun is on. */
export function isInShade(journey, place) {
  const { folds, sun } = journey;
  const wall = metresToTheWall(folds, place);
  if (!(wall >= 0) || wall === Infinity) return false;
  const lift = folds.lift;
  const towards = (lift.axis === 0 ? sun[0] : sun[2]) * lift.side;
  return towards > 0.12 && wall < (900 * towards) / Math.max(0.2, sun[1]);
}
