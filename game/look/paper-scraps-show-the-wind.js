// You can see the wind: scraps of paper ride on it past the walker. In the lee of standing land they
// sink and lie still, and by a shut crease they stream through the gap.
import { slideShut } from '../fold/fold-the-map-fold-the-land.js';
import { windAt } from '../fold/standing-land-stops-the-wind.js';
import { unfoldPoint } from '../find/unfold-a-point.js';
import { groundAt } from '../land/print-the-country.js';
import { seededRandom } from '../land/seeded-noise.js';
import { paperShape } from './cut-paper-shapes.js';

const SCRAPS = 46;
const ROOM = 78;

export function releaseTheScraps(standing) {
  const shape = paperShape();
  shape.paper([1, 1, 1], 1).at(0, 0, 0, () => shape.card([[-0.42, -0.3], [0.42, -0.24], [0.36, 0.34], [-0.38, 0.28]], 0.05), { pitch: 1.1 });
  const chance = seededRandom(99);
  const scraps = Array.from({ length: SCRAPS }, (_, n) => ({ u: (chance() - 0.5) * ROOM * 2, v: (chance() - 0.5) * ROOM * 2, high: 1 + chance() * 9, late: chance() * 6, tint: ['#fffaf0', '#fffaf0', '#f5a81c', '#e84b35'][n % 4] }));
  const copies = standing.add(shape.finish(), [], { sways: -1, room: SCRAPS });
  return (journey, dt) => {
    const { walker, wind, folds, country, time } = journey;
    const force = windAt(journey, walker);
    const [cx, cz] = [slideShut(folds, 0, walker.x), slideShut(folds, 1, walker.y)];
    const wrap = (t) => ((((t + ROOM) % (ROOM * 2)) + ROOM * 2) % (ROOM * 2)) - ROOM;
    copies.refresh(scraps.map((scrap) => {
      scrap.u = wrap(scrap.u + wind.x * force * force * 46 * dt - (cx - (scrap.cx ?? cx)));
      scrap.v = wrap(scrap.v + wind.z * force * force * 46 * dt - (cz - (scrap.cz ?? cz)));
      [scrap.cx, scrap.cz] = [cx, cz];
      const at = unfoldPoint(folds, cx + scrap.u, cz + scrap.v);
      const lift = Math.min(1, force * 1.7);
      const high = 0.15 + scrap.high * lift * (0.7 + 0.3 * Math.sin(time * 1.9 + scrap.late));
      return { x: at.x, y: at.y, z: groundAt(country, { shut: [], lift: null }, at.x, at.y) + high, yaw: time * (0.4 + force * 3) + scrap.late, size: 1.2, tint: scrap.tint };
    }));
    return force;
  };
}
