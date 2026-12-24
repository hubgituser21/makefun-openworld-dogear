// The surveyor: coral coat, folded paper hat, a roll of maps on the back. Cut in pieces so they can walk,
// lean into a turn, and hold the map up when the land is about to move.
import { chain, shift, turnX, turnY, turnZ } from './matrix.js';

const SKIN = '#f2b98b';

export function cutSurveyor(cut) {
  return {
    leg: cut((s) => {
      s.paper('navy').at(0, -1.75, 0, () => s.tube(0.3, 0.42, 1.8, 7));
      s.paper('#8a4b2f').at(0, -2.05, 0.12, () => s.box(0.62, 0.42, 1.05, 0.55, 0.8));
    }),
    coat: cut((s) => {
      s.paper('coral').at(0, -0.75, 0, () => s.tube(1.22, 0.86, 1.15, 9), { size: [1, 1, 0.82] });
      s.paper('#f0573f').at(0, 0.4, 0, () => s.tube(0.86, 0.72, 1.35, 9), { size: [1, 1, 0.8] });
      s.paper('navy').at(0, 0.3, 0, () => s.tube(0.92, 0.92, 0.24, 9), { size: [1, 1, 0.84] });
      s.paper('marigold').at(0, 0.32, 0.72, () => s.box(0.34, 0.22, 0.12));
      s.paper('teal').at(0, 1.62, 0, () => s.tube(0.66, 0.5, 0.36, 8));
      s.paper('teal').at(0.36, 1.1, -0.66, () => s.box(0.34, 0.78, 0.1), { roll: 0.25 });
      // The roll of maps, slung across the back.
      s.paper('cream').at(-0.98, 1.5, -0.86, () => s.tube(0.36, 0.36, 2.3, 8), { roll: -1.12 });
      s.paper('marigold').at(-0.98, 1.5, -0.86, () => s.tube(0.42, 0.42, 0.3, 8), { roll: -1.12 });
      s.paper('marigold').at(0.9, 0.6, -0.86, () => s.tube(0.42, 0.42, 0.3, 8), { roll: -1.12 });
      s.paper('navy').at(0, 0.98, -0.74, () => s.box(0.26, 0.5, 0.9), { roll: -1.12 });
    }),
    arm: cut((s) => {
      s.paper('coral').at(0, -0.92, 0, () => s.tube(0.27, 0.3, 1, 6));
      s.paper('coral').at(0, -0.9, 0, () => s.ball(0.27, 3, 6));
    }),
    hand: cut((s) => {
      s.paper('#f0573f').at(0, -0.8, 0, () => s.tube(0.22, 0.26, 0.85, 6));
      s.paper(SKIN).at(0, -0.92, 0, () => s.ball(0.25, 4, 6));
    }),
    head: cut((s) => {
      s.paper(SKIN).at(0, 0.5, 0, () => s.ball(0.56, 6, 9));
      s.paper('#8a4b2f').at(0, 0.62, -0.1, () => s.ball(0.585, 5, 9, -0.5, 1));
      for (const x of [-0.2, 0.2]) s.paper('navy').at(x, 0.54, 0.52, () => s.box(0.1, 0.16, 0.06));
      s.paper(SKIN).at(0, 0.4, 0.55, () => s.box(0.14, 0.14, 0.16));
      // A hat folded from a spare sheet: a peak, and a brim turned up all round.
      const [w, d] = [1.12, 0.66];
      s.at(0, 0.82, 0, () => {
        s.paper('#fff8e6').face([[-w, 0, d], [w, 0, d], [0, 1.5, 0]]).face([[w, 0, -d], [-w, 0, -d], [0, 1.5, 0]]);
        s.face([[w, 0, d], [w, 0, -d], [0, 1.5, 0]]).face([[-w, 0, -d], [-w, 0, d], [0, 1.5, 0]]);
        s.paper('coral').face([[-w * 0.86, 0.5, d * 0.78], [-w * 0.52, 0.92, d * 0.44], [w * 0.52, 0.92, d * 0.44], [w * 0.86, 0.5, d * 0.78]].reverse());
        s.face([[-w * 0.86, 0.5, -d * 0.78], [-w * 0.52, 0.92, -d * 0.44], [w * 0.52, 0.92, -d * 0.44], [w * 0.86, 0.5, -d * 0.78]]);
        s.paper('#f3e3bd');
        const [bw, bd] = [1.42, 0.92];
        for (const [p, q] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) {
          s.face([[p[0] * w, -0.06, p[1] * d], [q[0] * w, -0.06, q[1] * d], [q[0] * bw, 0.5, q[1] * bd], [p[0] * bw, 0.5, p[1] * bd]]);
        }
      });
    }),
  };
}

/**
 * The pieces in place. `stand` is where the feet are and which way is up; `holding` (0..1) raises both
 * hands to the map, `riding` (0..1) bends the knees round the wheel's saddle.
 */
export function poseSurveyor(shapes, stand, walker, { holding = 0, riding = 0, bounce = 0.25 } = {}) {
  const beat = walker.stride * Math.PI * 2;
  const go = Math.min(1, walker.speed / 14) * (1 - riding);
  const bob = Math.abs(Math.sin(beat)) * bounce * go;
  const body = chain(stand, turnY(walker.yaw), shift(0, 2.15 + bob, 0), turnX(walker.pitch), turnZ(riding ? 0 : walker.lean));
  const swing = Math.sin(beat) * 0.85 * go;
  const parts = [{ shape: shapes.coat, pose: chain(body, turnY(Math.sin(beat) * 0.09 * go)) }];
  for (const side of [-1, 1]) {
    const leg = side * swing;
    parts.push({ shape: shapes.leg, pose: chain(body, shift(side * 0.36, 0, 0), turnX(-leg - riding * 1.1), turnZ(side * riding * 0.35)) });
    const reach = -(1.28 * holding) - riding * 0.9 + side * swing * 0.9 * (1 - holding);
    const upper = chain(body, shift(side * 0.86, 1.42, 0), turnZ(side * (0.2 + 0.22 * holding)), turnX(reach));
    parts.push({ shape: shapes.arm, pose: upper });
    parts.push({ shape: shapes.hand, pose: chain(upper, shift(0, -0.88, 0), turnX(-0.3 - 0.35 * go - 0.25 * holding), turnZ(-side * 0.4 * holding)) });
  }
  parts.push({ shape: shapes.head, pose: chain(body, shift(0, 1.86, 0.02), turnX(-walker.pitch * 0.7 - 0.16 * holding), turnZ(-walker.lean * 0.6)) });
  return parts;
}
