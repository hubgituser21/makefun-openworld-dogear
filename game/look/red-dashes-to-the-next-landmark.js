// The way ahead, printed on the ground: red dashes from the surveyor's feet to the landmark in mind, over
// bridges, across shut creases, and straight up the standing land when a fold is in hand.
import { groundAt } from '../land/print-the-country.js';
import { unfoldPoint } from '../find/unfold-a-point.js';
import { slideShut } from '../fold/fold-the-map-fold-the-land.js';
import { paperShape } from './cut-paper-shapes.js';

const MOST = 420;
const BEAT = 10.5;
const FLAT = { shut: [], lift: null };

function dash(s) {
  s.paper('#fff6e2').at(0, -0.3, 0, () => s.box(2.7, 0.72, 6.1));
  s.paper('coral').at(0, 0.4, 0, () => s.box(1.6, 0.2, 5));
}

export function createRouteDashes(standing, country) {
  const shape = paperShape();
  dash(shape);
  const dashes = standing.add(shape.finish(), [], { sways: -1, room: MOST });
  let drawn = null;
  return {
    /** Lay the dashes of a route { line } planned for `folds`; null clears them. */
    lay(route, folds) {
      if (route === drawn) return;
      drawn = route;
      const copies = [];
      if (route) {
        let next = 5;
        let gone = 0;
        for (let i = 1; i < route.line.length && copies.length < MOST; i += 1) {
          const [p, q] = [route.line[i - 1], route.line[i]];
          const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
          while (next <= gone + long && copies.length < MOST) {
            const t = (next - gone) / long;
            const at = unfoldPoint(folds, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t);
            // Far dashes are printed larger, so the line can still be read across the valley.
            const size = Math.min(7, 0.62 + Math.max(0, next - 40) / 85);
            const [dx, dz] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long];
            const high = Math.max(...[-2, 0, 2].map((n) => groundAt(country, FLAT, at.x + dx * n * size, at.y + dz * n * size)));
            if (next < route.metres - 8) copies.push({ x: at.x, y: at.y, z: high, yaw: Math.atan2(dx, dz), size });
            next += BEAT * size;
          }
          gone += long;
        }
      }
      dashes.refresh(copies);
    },
  };
}

/** The route to show: over the fold in hand or planned, or on foot over the land as it lies. */
export function routeInMind(journey) {
  const { plan, folds } = journey;
  if (!plan) return null;
  if ((folds.lift && folds.lift.doing !== 'lower' && folds.lift.doing !== 'open') || journey.planned) {
    const [best] = plan.folds;
    if (best) return { route: best.route, folds: best.folds };
  }
  return plan.walk && !Number.isNaN(slideShut(folds, 0, journey.walker.x)) ? { route: plan.walk, folds: { shut: folds.shut, lift: null } } : null;
}
