// What rivers carry and what they cover: folded paper boats that ride high on the water or lie on their
// sides in the mud, and rows of stepping stones, flat on the bed until somebody sets them upright.
import { STONES_AT, crossingAt } from '../find/stepping-stones-cross-for-good.js';
import { layerHeight } from '../land/hills-of-stacked-paper.js';
import { ease, mix } from '../land/3-km-by-2-km.js';
import { paperShape } from './cut-paper-shapes.js';

const STONE_TALL = 12;
const RISE = 1.6;

/** One sheet, folded six times: a long hull with a tall peak in the middle. */
function paperBoat(s) {
  const [bow, stern, front, back, peak] = [[0, 6.4, 11], [0, 6.4, -11], [0, 0, 6], [0, 0, -6], [0, 9.6, 0]];
  for (const side of [-1, 1]) {
    const brim = [side * 4.4, 3.8, 0];
    s.paper('#fffaf0').face([stern, back, brim]).face([back, front, brim]).face([front, bow, brim]);
    s.paper([1, 1, 1], 1).face([[0, 3.4, 6], [side * 3.2, 3.4, 0], peak]).face([[side * 3.2, 3.4, 0], [0, 3.4, -6], peak]);
    // The brim is turned over, and shows the other side of the sheet.
    s.paper([1, 1, 1], 1).face([bow, [side * 4.5, 3.9, 0], [side * 4.1, 2.5, 0], [0, 4.9, 9.8]]).face([stern, [side * 4.5, 3.9, 0], [side * 4.1, 2.5, 0], [0, 4.9, -9.8]]);
  }
}

function steppingStone(s) {
  s.paper('#e9d9b4').tube(3.1, 2.7, STONE_TALL - 0.7, 8);
  s.paper([1, 1, 1], 1).at(0, STONE_TALL - 0.7, 0, () => s.tube(2.7, 2.5, 0.7, 8));
}

/** The same boat left behind: tipped over in the last puddle of the river. */
function boatAground(s) {
  s.at(1, 0, 0, () => {
    s.paper('#fff6e2').tube(6.6, 6.4, 0.45, 13);
    s.paper('teal').at(0, 0.45, 0, () => s.tube(5.9, 5.9, 0.08, 13));
  }, { size: [1, 1, 1.75] });
  s.at(0, -0.4, 0, () => paperBoat(s), { roll: 0.62, pitch: -0.08 });
}

const cut = (build) => {
  const shape = paperShape();
  build(shape);
  return shape.finish();
};

export function floatTheBoats(standing, journey) {
  const afloat = standing.add(cut(paperBoat), [], { sways: -1, room: journey.boats.length });
  const aground = standing.add(cut(boatAground), [], { sways: -1, room: journey.boats.length });
  return ({ boats }) => {
    const copy = (boat) => ({ x: boat.x, y: boat.y, z: boat.z, yaw: boat.yaw, size: boat.size, tint: boat.coat });
    afloat.refresh(boats.filter((boat) => boat.aground < 0.75).map(copy));
    aground.refresh(boats.filter((boat) => boat.aground >= 0.75).map(copy));
  };
}

export function layTheStones(standing, country, secrets) {
  const crossings = secrets.filter((secret) => secret.gives === 'stones').map((secret) => ({ secret, ...crossingAt(secret) }));
  const stones = standing.add(cut(steppingStone), [], { sways: -1, room: crossings.length * STONES_AT.length });
  let laid = null;
  return ({ time }) => {
    const rising = crossings.map(({ secret }) => (secret.raisedAt === undefined ? 0 : ease(0, RISE, time - secret.raisedAt)));
    const now = rising.join();
    if (now === laid) return;
    laid = now;
    stones.refresh(crossings.flatMap((crossing, i) => STONES_AT.map((t) => {
      const spot = crossing.over(t);
      const bed = layerHeight(country.heights, spot.x, spot.y);
      const top = mix(bed + 0.8, Math.max(bed + 0.8, crossing.level + 1.3), rising[i]);
      return { x: spot.x, y: spot.y, z: top - STONE_TALL, yaw: t, size: 1, tint: rising[i] > 0 ? 'coral' : '#b9c4cc' };
    })));
  };
}
