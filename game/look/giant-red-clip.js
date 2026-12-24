// The clip that holds a fold: as big as a barn, coral red, biting down on the crease of the country.
import { chain, shift, turnX, turnY } from './matrix.js';

const BODY = { wide: 84, tall: 46, deep: 34 };

export function cutClip(cut) {
  return {
    jaw: cut((s) => {
      const { wide, tall, deep } = BODY;
      const [a, c, b] = [wide / 2, wide * 0.36, deep / 2];
      // A folded steel spring: wide jaws on the crease, a narrower back above them.
      s.paper('coral').face([[-a, 0, 3], [a, 0, 3], [c, tall, b], [-c, tall, b]]).face([[a, 0, -3], [-a, 0, -3], [-c, tall, -b], [c, tall, -b]]);
      s.paper('#ff7a5e').face([[-c, tall, b], [c, tall, b], [c, tall, -b], [-c, tall, -b]]);
      s.paper('#c93a28').face([[a, 0, 3], [a, 0, -3], [c, tall, -b], [c, tall, b]]).face([[-a, 0, -3], [-a, 0, 3], [-c, tall, b], [-c, tall, -b]]);
      for (const z of [4, -4]) s.paper('#ff8d70').at(0, 0, z, () => s.box(wide + 5, 6, 5));
      s.paper('#ffd9c9').at(-c * 0.55, tall * 0.5, b * 0.72, () => s.box(17, 7, 2));
    }),
    handle: cut((s) => {
      s.paper('navy');
      const path = [[-13, 0], [-16, 24], [-12, 48], [0, 57], [12, 48], [16, 24], [13, 0]];
      for (let i = 1; i < path.length; i += 1) s.rod([path[i - 1][0], path[i - 1][1], 0], [path[i][0], path[i][1], 0], 2.3, 6);
    }),
  };
}

/** The clip on a crease at a world spot; `bite` runs from 0 (open jaws) to 1 (shut tight). */
export function poseClip(shapes, x, y, z, axis, bite) {
  const upright = chain(shift(x, y + (1 - bite) * 26, z), turnY(axis === 0 ? Math.PI / 2 : 0));
  return [
    { shape: shapes.jaw, pose: upright },
    { shape: shapes.handle, pose: chain(upright, shift(0, BODY.tall - 4, BODY.deep / 2), turnX(0.85 + 0.6 * (1 - bite))) },
    { shape: shapes.handle, pose: chain(upright, shift(0, BODY.tall - 4, -BODY.deep / 2), turnX(-0.85 - 0.6 * (1 - bite))) },
  ];
}
