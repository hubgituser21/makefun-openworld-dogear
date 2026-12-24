// The paper clip that holds a fold: one bent red wire as tall as a church, its tongue in front of the
// crease and its long loop behind, biting the country shut.
import { chain, grow, shift, turnX, turnY } from './matrix.js';

/** How far along the crease from the walker the clip bites, so it never stands in the way. */
export const CLIP_ASIDE = 82;
const WIRE = 2.9;
/** Held open it towers over the crease; once it has bitten it settles to the size of a church. */
const GROWN = 1.9;
const SETTLED = 0.95;

/** A bend of the wire from angle `from` to `to` round a point. */
const bend = (x, y, r, from, to, steps = 9) => Array.from({ length: steps + 1 }, (_, i) => {
  const a = from + ((to - from) * i) / steps;
  return [x + Math.cos(a) * r, y + Math.sin(a) * r];
});

export function cutClip(cut) {
  const inner = [[-10, 30], ...bend(0, 70, 10, Math.PI, 0), ...bend(-4, 10, 14, 0, -Math.PI)];
  const outer = [[-18, 10], ...bend(0, 86, 18, Math.PI, 0), [18, 34]];
  const bent = (points, z) => (s) => {
    for (let i = 1; i < points.length; i += 1) {
      const [p, q] = [points[i - 1], points[i]];
      s.paper(i % 2 ? 'coral' : '#ee5540').rod([p[0], p[1], z(p[1])], [q[0], q[1], z(q[1])], WIRE, 7);
    }
    for (const [x, y] of [points[0], points[points.length - 1]]) s.paper('#c93a28').at(x, y, z(y), () => s.ball(WIRE * 1.02, 4, 7));
  };
  // The two loops part a little at the top, as they do with something thick between them.
  return { tongue: cut(bent(inner, (y) => 2.5 + y * 0.1)), loop: cut(bent(outer, (y) => -2.5 - y * 0.05)) };
}

/** The clip on a crease at a world spot; `bite` runs from 0 (held open) to 1 (shut tight), and `tuck`
 * from 0 (the strip still stands) to 1 (it is gone). */
export function poseClip(shapes, x, y, z, { axis, side }, bite, tuck) {
  const size = GROWN + (SETTLED - GROWN) * tuck;
  const upright = chain(shift(x, y + (1 - bite) * 40, z), grow(size), turnY((axis === 0 ? Math.PI / 2 : 0) + (side < 0 ? 0 : Math.PI)), turnX(0.1));
  return [
    { shape: shapes.tongue, pose: chain(upright, turnX(0.34 * (1 - bite))) },
    { shape: shapes.loop, pose: chain(upright, turnX(-0.2 * (1 - bite))) },
  ];
}
