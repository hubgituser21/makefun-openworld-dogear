// Turns the state of the journey into a list of things to draw: who stands where, what turns in the wind,
// which clips bite, how the wheel leans and how the map is held.
import { slideShut } from '../fold/fold-the-map-fold-the-land.js';
import { seamRise } from '../fold/seams-meet-at-the-crease.js';
import { FOOTING } from '../feel/steps-with-weight.js';
import { DEEP, WIDE, clamp } from '../land/3-km-by-2-km.js';
import { footHeight } from '../land/hills-of-stacked-paper.js';
import { LANDMARKS } from '../land/24-landmarks-9-towns.js';
import { cutDog, poseDog } from './dog-with-a-folded-ear.js';
import { createFigurePainter } from './draw-moving-figures.js';
import { createStandingPainter } from './draw-standing-things.js';
import { createSecretFlags } from './flags-on-found-secrets.js';
import { CLIP_ASIDE, cutClip, poseClip } from './giant-red-clip.js';
import { cutMovingParts, poseMovingParts, raiseLandmarks } from './landmarks-on-the-horizon.js';
import { poseMapInHands } from './map-in-both-hands.js';
import { shift } from './matrix.js';
import { gatherTheCrowd } from './neighbours-herds-and-loose-things.js';
import { floatTheBoats, layTheStones } from './paper-boats-and-stepping-stones.js';
import { releaseTheScraps } from './paper-scraps-show-the-wind.js';
import { createRouteDashes, routeInMind } from './red-dashes-to-the-next-landmark.js';
import { standOn } from './stand-on-the-folded-land.js';
import { cutSurveyor, poseSurveyor } from './surveyor-in-a-paper-hat.js';
import { cutWheel, poseWheel } from './surveyors-measuring-wheel.js';
import { tearsForTheCard } from './torn-paper-gorge.js';
import { cutSmallThings } from './trees-houses-and-stones.js';

/** Everything that stands on the land, grown once; and the parts of it that change, to be told each frame. */
export function raiseEverything(gl, country, journey) {
  const standing = createStandingPainter(gl);
  const small = cutSmallThings();
  const byKind = Map.groupBy(country.growing.things, (thing) => thing.kind);
  // sways: 1 bends in the wind, 0 stands still but ducks from the lens, -1 is solid and does neither.
  const sways = { tree: 1, reed: 1, house: -1, tallhouse: -1 };
  for (const [kind, copies] of byKind) standing.add(small[kind], copies, { sways: sways[kind] ?? 0 });
  standing.add(small.bridge, country.bridges.map((b) => ({ x: b.x, y: b.y, z: b.level + 1.2, yaw: -b.yaw, size: 1 })), { sways: -1 });
  return {
    standing,
    landmarks: raiseLandmarks(standing, country),
    crowd: gatherTheCrowd(standing, journey),
    boats: floatTheBoats(standing, journey),
    stones: layTheStones(standing, country, journey.secrets),
    dashes: createRouteDashes(standing, country),
    flags: createSecretFlags(standing, country),
    scraps: releaseTheScraps(standing),
  };
}

/** The clip bites beside whoever folded, on the first side where no landmark stands in front of it. */
function clipSpot(fold) {
  const right = fold.axis === 0 ? fold.side : -fold.side;
  const edge = fold.side > 0 ? fold.a : fold.b;
  const free = (on) => LANDMARKS.every((mark) => Math.abs((fold.axis === 0 ? mark.x : mark.y) - edge) > 260 || Math.abs((fold.axis === 0 ? mark.y : mark.x) - on) > mark.flat + 24);
  const spots = [1, -1, 1.7, -1.7].map((by) => clamp(fold.clipOn + right * CLIP_ASIDE * by, 60, (fold.axis === 0 ? DEEP : WIDE) - 60));
  return spots.find(free) ?? spots[0];
}

function poseClips(shapes, folds, heights) {
  const parts = [];
  for (const fold of [...folds.shut, folds.lift].filter(Boolean)) {
    const near = fold.near ?? slideShut(folds, fold.axis, fold.side > 0 ? fold.a : fold.b);
    const on = clipSpot(fold);
    const along = slideShut(folds, 1 - fold.axis, on) || on;
    const [x, z] = fold.axis === 0 ? [near, along] : [along, near];
    const edge = fold.side > 0 ? fold.a : fold.b;
    const [mx, my] = fold.axis === 0 ? [edge, on] : [on, edge];
    const ground = footHeight(heights, mx, my) + seamRise(folds, heights, mx, my);
    const bite = fold.angle === undefined ? 1 : Math.min(1, fold.angle * 1.2 + fold.tuck);
    parts.push(...poseClip(shapes, x, ground - 9, z, fold, bite, fold.tuck ?? 1));
  }
  return parts;
}

export function createComposer(gl, country, things) {
  const figures = createFigurePainter(gl);
  const shapes = {
    surveyor: cutSurveyor(figures.cut),
    dog: cutDog(figures.cut),
    clip: cutClip(figures.cut),
    wheel: cutWheel(figures.cut),
    table: figures.cut((s) => s.paper('#8fd0c4').face([[-9000, 0, 9000], [9000, 0, 9000], [9000, 0, -9000], [-9000, 0, -9000]])),
    moving: cutMovingParts(figures.cut),
  };
  let before = 0;
  return {
    figures,
    compose(journey) {
      const { folds, walker, dog, camera } = journey;
      const dt = clamp(journey.time - before, 0, 0.1);
      before = journey.time;
      things.crowd.refresh(journey);
      things.boats(journey);
      things.stones(journey);
      things.landmarks.showStamps(journey.stamps);
      things.flags(journey);
      const way = journey.ending ? null : routeInMind(journey);
      things.dashes.lay(way?.route ?? null, way?.folds);
      const breeze = things.scraps(journey, dt);
      const parts = [{ shape: shapes.table, pose: shift(WIDE / 2, 1.5, DEEP / 2) }];
      const stand = standOn(folds, walker.x, walker.y, walker.height);
      const here = [stand[12], stand[13], stand[14]];
      const mount = walker.riding ? poseWheel(shapes.wheel, stand, walker) : null;
      if (mount) parts.push(...mount.parts);
      parts.push(...poseSurveyor(shapes.surveyor, mount ? mount.saddle : stand, walker, { holding: journey.holding, riding: mount ? 1 : 0, bounce: FOOTING[walker.footing].bounce }));
      const dogStand = standOn(folds, dog.x, dog.y, dog.height);
      if (dogStand) parts.push(...poseDog(shapes.dog, dogStand, dog, journey.time));
      parts.push(...poseMovingParts(shapes.moving, journey));
      parts.push(...poseClips(shapes.clip, folds, country.heights));
      const strip = folds.lift ?? journey.strip ?? journey.planned;
      return {
        folds, camera, time: journey.time, hour: journey.hour, dry: journey.water, walker: here, figures: parts, breeze,
        torn: tearsForTheCard(journey.tears), measured: journey.measured,
        crease: strip ? [strip.axis, strip.a, strip.b, 1] : null,
        pocketMap: journey.holding > 0.02 ? poseMapInHands(stand, walker, journey.holding) : null,
      };
    },
  };
}
