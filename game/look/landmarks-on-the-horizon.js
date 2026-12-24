// Puts all 24 landmarks on the land, each tall enough to be known by its outline from across the sheet,
// turns the wheels that turn, and raises a round red seal over every one that is already in the atlas.
import { seamRise } from '../fold/seams-meet-at-the-crease.js';
import { layerHeight } from '../land/hills-of-stacked-paper.js';
import { LANDMARKS, placeById } from '../land/24-landmarks-9-towns.js';
import { paperShape } from './cut-paper-shapes.js';
import { DOWNS_LANDMARKS, DOWNS_MOVING } from './landmarks-of-the-downs.js';
import { WOOD_LANDMARKS } from './landmarks-of-the-wood.js';
import { FELLS_LANDMARKS, FELLS_MOVING } from './landmarks-of-the-fells.js';
import { CANYONS_LANDMARKS } from './landmarks-of-the-canyons.js';
import { BLEEDWATER_LANDMARKS, BLEEDWATER_MOVING } from './landmarks-of-bleedwater.js';
import { FLATS_LANDMARKS } from './landmarks-of-the-flats.js';
import { chain, shift, turnX, turnZ } from './matrix.js';
import { standOn } from './stand-on-the-folded-land.js';

const SHAPES = { ...DOWNS_LANDMARKS, ...WOOD_LANDMARKS, ...FELLS_LANDMARKS, ...CANYONS_LANDMARKS, ...BLEEDWATER_LANDMARKS, ...FLATS_LANDMARKS };
const MOVING = { ...DOWNS_MOVING, ...FELLS_MOVING, ...BLEEDWATER_MOVING };

function seal(s) {
  s.paper('#fff6e2').tube(1.1, 0.8, 52, 6);
  s.at(0, 62, 0, () => {
    s.paper('coral').at(0, 0, -1.2, () => s.tube(12, 12, 2.4, 18), { pitch: Math.PI / 2 });
    for (const z of [1.4, -1.4]) s.paper('#fff6e2').at(0, 0, z, () => s.hoop(9.4, 1.1, 0.4, 20));
    for (const z of [1.6, -1.6]) s.paper('#fff6e2').at(0, -0.6, z, () => s.card([[-5.4, 0], [-3.6, 1.8], [-1.6, -0.4], [4.2, 5.2], [5.8, 3.5], [-1.6, -4]], 0.4));
  });
}

export function raiseLandmarks(standing, country) {
  for (const mark of LANDMARKS) {
    mark.foot = layerHeight(country.heights, mark.x, mark.y);
    const shape = paperShape();
    SHAPES[mark.id](shape);
    // Footings go down into the ground, so a tower beside a seam never floats.
    shape.paper('#e9d9b4').at(0, -16, 0, () => shape.tube(mark.flat * 0.86, mark.flat * 0.86, 16.4, 14));
    standing.add(shape.finish(), [{ x: mark.x, y: mark.y, z: mark.foot, yaw: 0, size: 1 }], { sways: -1 });
  }
  const flag = paperShape();
  seal(flag);
  const seals = standing.add(flag.finish(), [], { sways: -1, room: LANDMARKS.length });
  let shown = 0;
  return {
    /** One seal beside each stamped landmark. */
    showStamps(stamps) {
      if (stamps.size === shown) return;
      shown = stamps.size;
      seals.refresh([...stamps.keys()].map((id) => {
        const mark = placeById(id);
        return { x: mark.x + mark.flat * 0.8, y: mark.y + mark.flat * 0.35, z: mark.foot, yaw: 0, size: 1 };
      }));
    },
  };
}

export const cutMovingParts = (cut) => Object.fromEntries(Object.entries(MOVING).map(([id, part]) => [id, cut(part.cut)]));

/** Sails, buckets and the cable wheel, turned as far as wind and water have turned them. */
export function poseMovingParts(shapes, journey) {
  const { folds, country, mills } = journey;
  const parts = [];
  for (const [id, part] of Object.entries(MOVING)) {
    const mark = placeById(id);
    const base = standOn(folds, mark.x, mark.y, mark.foot + seamRise(folds, country.heights, mark.x, mark.y));
    if (base) parts.push({ shape: shapes[id], pose: chain(base, shift(...part.at), part.axis === 'x' ? turnX(mills[id].angle) : turnZ(mills[id].angle)) });
  }
  return parts;
}
