// Turns the state of the journey into a list of things to draw: who stands where, what turns in the wind,
// which clips bite and how the map is held.
import { blankFoldedPoint, foldTheLand, slideShut } from '../fold/fold-the-map-fold-the-land.js';
import { seamRise } from '../fold/seams-meet-at-the-crease.js';
import { DEEP, WIDE } from '../land/map-sheet.js';
import { LANDMARKS } from '../land/places-with-names.js';
import { footHeight, layerHeight } from '../land/hills-of-stacked-paper.js';
import { createStandingPainter } from './draw-standing-things.js';
import { createFigurePainter } from './draw-moving-figures.js';
import { cutClip, poseClip } from './giant-red-clip.js';
import { cutDog, poseDog } from './dog-with-a-folded-ear.js';
import { cutSmallThings } from './trees-houses-and-stones.js';
import { cutSurveyor, poseSurveyor } from './surveyor-in-a-paper-hat.js';
import { DOWNS_LANDMARKS, DOWNS_MOVING } from './landmarks-of-the-downs.js';
import { FELLS_LANDMARKS, FELLS_MOVING } from './landmarks-of-the-fells.js';
import { paperShape } from './cut-paper-shapes.js';
import { poseMapInHands } from './map-in-both-hands.js';
import { FOOTING } from '../feel/steps-with-weight.js';
import { chain, shift, turnX, turnZ } from './matrix.js';

const SHAPES = { ...DOWNS_LANDMARKS, ...FELLS_LANDMARKS };
const MOVING = { ...DOWNS_MOVING, ...FELLS_MOVING };
const spot = blankFoldedPoint();

/** The frame of a map point after folding: where it is and which way is up there. Null when tucked away. */
export function standOn(folds, x, y, height) {
  foldTheLand(folds, x, y, height, spot);
  if (!spot.shown) return null;
  const at = shift(spot.x, spot.y, spot.z);
  if (spot.lean === 0) return at;
  return chain(at, spot.axis === 0 ? turnZ(spot.lean * spot.side) : turnX(-spot.lean * spot.side));
}

export function raiseEverything(gl, country) {
  const standing = createStandingPainter(gl);
  const small = cutSmallThings();
  const byKind = Map.groupBy(country.growing.things, (thing) => thing.kind);
  // sways: 1 bends in the wind, 0 stands still but ducks from the lens, -1 is a building and does neither.
  const sways = { tree: 1, reed: 1, house: -1, tallhouse: -1 };
  for (const [kind, copies] of byKind) standing.add(small[kind], copies, { sways: sways[kind] ?? 0 });
  standing.add(small.bridge, country.bridges.map((b) => ({ x: b.x, y: b.y, z: b.level + 1.2, yaw: -b.yaw, size: 1 })), { sways: -1 });
  for (const mark of LANDMARKS) {
    mark.foot = layerHeight(country.heights, mark.x, mark.y);
    if (!SHAPES[mark.id]) continue;
    const shape = paperShape();
    SHAPES[mark.id](shape);
    // Footings go down into the ground, so a tower beside a seam never floats.
    shape.paper('#e9d9b4').at(0, -16, 0, () => shape.tube(mark.flat * 0.86, mark.flat * 0.86, 16.4, 14));
    standing.add(shape.finish(), [{ x: mark.x, y: mark.y, z: mark.foot, yaw: 0, size: 1 }], { sways: -1 });
  }
  return standing;
}

export function createComposer(gl, country) {
  const figures = createFigurePainter(gl);
  const shapes = {
    surveyor: cutSurveyor(figures.cut),
    dog: cutDog(figures.cut),
    clip: cutClip(figures.cut),
    table: figures.cut((s) => s.paper('#8fd0c4').face([[-9000, 0, 9000], [9000, 0, 9000], [9000, 0, -9000], [-9000, 0, -9000]])),
    moving: Object.fromEntries(Object.entries(MOVING).map(([id, part]) => [id, figures.cut(part.cut)])),
  };
  return {
    figures,
    compose(journey) {
      const { folds, walker, dog, camera } = journey;
      const parts = [{ shape: shapes.table, pose: shift(WIDE / 2, 1.5, DEEP / 2) }];
      const stand = standOn(folds, walker.x, walker.y, walker.height);
      const here = [stand[12], stand[13], stand[14]];
      parts.push(...poseSurveyor(shapes.surveyor, stand, walker, { holding: journey.holding, bounce: FOOTING[walker.footing].bounce }));
      const dogStand = standOn(folds, dog.x, dog.y, dog.height);
      if (dogStand) parts.push(...poseDog(shapes.dog, dogStand, dog, journey.time));
      for (const [id, part] of Object.entries(MOVING)) {
        const mark = LANDMARKS.find((m) => m.id === id);
        const base = standOn(folds, mark.x, mark.y, mark.foot + seamRise(folds, country.heights, mark.x, mark.y));
        if (base) parts.push({ shape: shapes.moving[id], pose: chain(base, shift(...part.at), turnZ(journey.time * (part.turns === 'wind' ? 0.55 : 0.12))) });
      }
      for (const fold of [...folds.shut, folds.lift].filter(Boolean)) {
        const near = fold.near ?? slideShut(folds, fold.axis, fold.side > 0 ? fold.a : fold.b);
        const along = slideShut(folds, 1 - fold.axis, fold.clipOn) || fold.clipOn;
        const [x, z] = fold.axis === 0 ? [near, along] : [along, near];
        const edge = fold.side > 0 ? fold.a : fold.b;
        const [mx, my] = fold.axis === 0 ? [edge, fold.clipOn] : [fold.clipOn, edge];
        const ground = footHeight(country.heights, mx, my) + seamRise(folds, country.heights, mx, my);
        const bite = fold.angle === undefined ? 1 : Math.min(1, fold.angle * 1.2 + fold.tuck);
        parts.push(...poseClip(shapes.clip, x, ground - 3, z, fold.axis, bite));
      }
      return {
        folds, camera, time: journey.time, hour: journey.hour, dry: journey.dryFrom, walker: here, figures: parts,
        crease: folds.lift ? [folds.lift.axis, folds.lift.a, folds.lift.b, 1] : journey.strip ? [journey.strip.axis, journey.strip.a, journey.strip.b, 1] : null,
        pocketMap: journey.holding > 0.02 ? poseMapInHands(stand, walker, journey.holding) : null,
      };
    },
  };
}
