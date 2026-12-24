// Sheep on the Downs, deer in the wood, goats in the canyons. A herd drifts round its pasture, keeps off
// the rivers, and takes to any road you have measured nearby. Tucked in a fold, it waits there with you.
import { slideShut } from '../fold/fold-the-map-fold-the-land.js';
import { isTuckedAway } from '../fold/what-the-fold-hides.js';
import { stepAcross } from '../fold/walk-across-the-crease.js';
import { layerHeight } from '../land/hills-of-stacked-paper.js';
import { depthAt } from '../land/print-the-country.js';
import { seededRandom } from '../land/seeded-noise.js';

export const HERDS = [
  { kind: 'sheep', x: 1640, y: 1130, count: 16 },
  { kind: 'deer', x: 840, y: 1420, count: 12 },
  { kind: 'goat', x: 2390, y: 520, count: 12 },
];
const PASTURE = 46;
const FOLLOWS_WITHIN = 260;

export function gatherHerds() {
  const chance = seededRandom(1717);
  return HERDS.map((herd, n) => ({
    ...herd, pasture: { x: herd.x, y: herd.y }, turn: n * 2, road: null, on: 1,
    animals: Array.from({ length: herd.count }, () => ({ dx: (chance() - 0.5) * 62, dy: (chance() - 0.5) * 46, x: herd.x, y: herd.y, z: 0, yaw: chance() * 6, size: 0.85 + chance() * 0.35, late: chance() * 6, shown: true })),
  }));
}

/** Where the herd is heading: round its pasture, or along the nearest road the wheel has made. */
function heading(herd, journey) {
  let near = null;
  for (const road of journey.measured.roads) for (let i = 0; i < road.line.length; i += 1) {
    const away = Math.hypot(road.line[i][0] - herd.pasture.x, road.line[i][1] - herd.pasture.y);
    if (away < (near ? near.away : FOLLOWS_WITHIN)) near = { away, road };
  }
  if (!near) return { x: herd.pasture.x + Math.cos(herd.turn) * PASTURE, y: herd.pasture.y + Math.sin(herd.turn) * PASTURE };
  const { line } = near.road;
  const at = 0.5 - 0.5 * Math.cos(herd.turn * 0.7);
  const [x, y] = line[Math.round(at * (line.length - 1))];
  return { x, y };
}

export function letHerdsDrift(herds, journey, dt) {
  const { folds, country, water } = journey;
  for (const herd of herds) {
    if (!isTuckedAway(folds, herd.x, herd.y)) {
      herd.turn += dt * 0.09;
      const goal = heading(herd, journey);
      const [dx, dz] = [slideShut(folds, 0, goal.x) - slideShut(folds, 0, herd.x) || 0, slideShut(folds, 1, goal.y) - slideShut(folds, 1, herd.y) || 0];
      const far = Math.hypot(dx, dz);
      if (far > 4) {
        const next = stepAcross(folds, { x: herd.x, y: herd.y }, (dx / far) * 4.4 * dt, (dz / far) * 4.4 * dt);
        if (depthAt(country, next.x, next.y, water) < 0.6) [herd.x, herd.y] = [next.x, next.y];
      }
    }
    for (const one of herd.animals) {
      const wander = Math.sin(journey.time * 0.13 + one.late) * 7;
      const spot = stepAcross({ shut: folds.shut, lift: null }, { x: herd.x, y: herd.y }, one.dx + wander, one.dy + wander * 0.6);
      const [mx, my] = [spot.x - one.x, spot.y - one.y];
      if (Math.hypot(mx, my) > 0.02 && Math.hypot(mx, my) < 9) one.yaw += Math.atan2(Math.sin(Math.atan2(mx, my) - one.yaw), Math.cos(Math.atan2(mx, my) - one.yaw)) * Math.min(1, dt * 2);
      one.shown = depthAt(country, spot.x, spot.y, water) < 0.6 && !isTuckedAway(folds, spot.x, spot.y);
      [one.x, one.y] = [spot.x, spot.y];
      one.z = layerHeight(country.heights, one.x, one.y);
    }
  }
}
