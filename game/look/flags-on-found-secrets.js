// A secret has no mark until it is found. Then it gets a small pennant, coral for a find and marigold for
// one that a hidden picture has given away.
import { layerHeight } from '../land/hills-of-stacked-paper.js';
import { paperShape } from './cut-paper-shapes.js';

function pennant(s) {
  s.paper('navy').tube(0.22, 0.16, 11, 5);
  s.paper([1, 1, 1], 1).at(0.1, 7.2, 0, () => s.card([[0, 0], [6, 1.8], [0, 3.6]], 0.2));
}

export function createSecretFlags(standing, country) {
  const shape = paperShape();
  pennant(shape);
  const flags = standing.add(shape.finish(), [], { sways: -1, room: 128 });
  let shown = '';
  return ({ secrets, found, hinted }) => {
    const now = `${found.size}|${hinted.size}`;
    if (now === shown) return;
    shown = now;
    flags.refresh(secrets.filter((s) => s.kind !== 'picture' && (found.has(s.id) || hinted.has(s.id))).flatMap((s) => s.spots.map((spot) => ({ x: spot.x, y: spot.y, z: layerHeight(country.heights, spot.x, spot.y), yaw: 0.5, size: 1, tint: found.has(s.id) ? 'coral' : 'marigold' }))));
  };
}
