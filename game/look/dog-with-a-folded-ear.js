// Dogear: cream paper with a marigold saddle, one ear up and one ear folded over like the corner of a
// page. The folded ear is a pointer; it turns by itself towards the nearest secret.
import { chain, grow, shift, turnX, turnY, turnZ } from './matrix.js';

export function cutDog(cut) {
  return {
    trunk: cut((s) => {
      s.paper('#fff8e6').at(0, 0, -1.15, () => s.tube(0.6, 0.72, 2.3, 8), { pitch: Math.PI / 2 });
      s.paper('marigold').at(0, 0.1, -0.75, () => s.tube(0.74, 0.76, 1.1, 8), { pitch: Math.PI / 2 });
      s.paper('coral').at(0, 0.24, 1.04, () => s.tube(0.56, 0.52, 0.26, 8), { pitch: 0.9 });
    }),
    leg: cut((s) => {
      s.paper('#fff8e6').at(0, -1.05, 0, () => s.tube(0.17, 0.25, 1.1, 5));
      s.paper('navy').at(0, -1.12, 0.07, () => s.box(0.38, 0.22, 0.5));
    }),
    head: cut((s) => {
      s.paper('#fff8e6').box(0.98, 0.86, 0.92, 0.8, 0.76);
      s.paper('marigold').at(-0.26, 0.3, 0.02, () => s.box(0.48, 0.58, 0.95, 0.36, 0.8));
      s.paper('#fff8e6').at(0, 0.02, 0.7, () => s.box(0.56, 0.44, 0.72, 0.42, 0.62));
      s.paper('navy').at(0, 0.34, 1.02, () => s.box(0.28, 0.2, 0.16));
      for (const x of [-0.27, 0.27]) s.paper('navy').at(x, 0.5, 0.45, () => s.box(0.12, 0.17, 0.06));
      s.paper('navy').at(0.33, 0.8, -0.1, () => s.card([[-0.3, 0], [0.3, 0], [0.14, 0.92]], 0.14), { roll: -0.18 });
    }),
    // The folded ear lies along +z, so turning it turns the pointer.
    ear: cut((s) => {
      s.paper('navy').face([[-0.32, 0, 0], [0.32, 0, 0], [0.22, 0.44, 0.22], [-0.22, 0.44, 0.22]]).face([[-0.22, 0.44, 0.22], [0.22, 0.44, 0.22], [0.32, 0, 0], [-0.32, 0, 0]]);
      s.paper('coral').face([[-0.25, 0.44, 0.2], [0.25, 0.44, 0.2], [0, 0.3, 1.32]]).face([[0, 0.3, 1.32], [0.25, 0.44, 0.2], [-0.25, 0.44, 0.2]]);
    }),
    tail: cut((s) => s.paper('marigold').tube(0.17, 0.05, 1.15, 5)),
  };
}

/** The dog in place. `wag` is a clock; `dog.ear` is where the folded ear points, relative to his nose. */
export function poseDog(shapes, stand, dog, wag, size = 1.12) {
  const beat = dog.stride * Math.PI * 2;
  const go = Math.min(1, dog.speed / 12);
  const sit = dog.sitting;
  const bob = Math.abs(Math.sin(beat)) * 0.3 * go;
  const body = chain(stand, turnY(dog.yaw), grow(size), shift(0, 1.42 + bob - sit * 0.22, 0), turnX(-0.5 * sit + 0.12 * Math.sin(beat) * go));
  const parts = [{ shape: shapes.trunk, pose: body }];
  const legs = [[-0.36, 0.8, 0], [0.36, 0.8, 0.35], [-0.36, -0.8, 3.3], [0.36, -0.8, 3.0]];
  for (const [x, z, late] of legs) {
    const front = z > 0;
    parts.push({ shape: shapes.leg, pose: chain(body, shift(x, -0.28, z), turnX(-Math.sin(beat + late) * 0.95 * go + (front ? 0.5 : -0.75) * sit)) });
  }
  const head = chain(body, shift(0, 0.48, 1.12), turnX(0.42 * sit - 0.05), turnY(Math.max(-0.5, Math.min(0.5, dog.ear * 0.3)) * sit));
  parts.push({ shape: shapes.head, pose: head });
  parts.push({ shape: shapes.ear, pose: chain(head, shift(-0.3, 0.82, -0.02), turnY(dog.ear)) });
  parts.push({ shape: shapes.tail, pose: chain(body, shift(0, 0.3, -1.1), turnZ(Math.sin(wag * (6 + 6 * go)) * 0.5), turnX(-0.85)) });
  return parts;
}
