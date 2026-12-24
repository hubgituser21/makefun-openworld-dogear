// The surveyor's measuring wheel, big enough to ride: one tall spoked wheel under a brass counter, a small
// one trailing behind, and between them the drum that prints the red line.
import { chain, shift, turnX, turnY, turnZ } from './matrix.js';

export const BIG_WHEEL = 4.8;
const SMALL_WHEEL = 1.5;
/** How high the saddle carries the rider's feet. */
export const SADDLE = 7.5;

function wheel(s, r, spokes, thick) {
  s.at(0, 0, 0, () => {
    s.paper('coral').hoop(r - thick / 2, thick, 0.7, spokes * 2);
    s.paper('navy').hoop(r - thick * 1.2, 0.18, 0.5, spokes * 2);
    s.paper('navy').at(0, 0, -0.6, () => s.tube(0.42, 0.42, 1.2, 8), { pitch: Math.PI / 2 });
    for (let i = 0; i < spokes; i += 1) s.paper(i === 0 ? 'marigold' : '#fff6e2').at(0, 0, 0, () => s.box(i === 0 ? 0.4 : 0.2, r - thick, 0.2), { roll: (i / spokes) * Math.PI * 2 });
  }, { yaw: Math.PI / 2 });
}

export function cutWheel(cut) {
  return {
    big: cut((s) => wheel(s, BIG_WHEEL, 14, 0.62)),
    small: cut((s) => wheel(s, SMALL_WHEEL, 6, 0.34)),
    frame: cut((s) => {
      s.paper('navy');
      for (const x of [-0.75, 0.75]) s.rod([x, BIG_WHEEL, 0], [x * 0.7, 10, -0.7], 0.2, 5);
      const spine = [[0, 10, -0.8], [0, 9.3, -3], [0, 7, -5.2], [0, 4, -6.4], [0, SMALL_WHEEL, -6.8]];
      for (let i = 1; i < spine.length; i += 1) s.rod(spine[i - 1], spine[i], 0.27, 6);
      s.paper('#8a4b2f').at(0, 9.7, -1.5, () => s.box(1.2, 0.4, 1.9, 0.9, 1.6));
      s.paper('marigold').rod([-1.7, 11.6, 0.4], [1.7, 11.6, 0.4], 0.16, 5).rod([0, 10, -0.6], [0, 11.6, 0.4], 0.18, 5);
      // The counter: a brass dial that faces the rider.
      s.at(0, 11.7, 0.7, () => s.tube(0.75, 0.75, 0.35, 14), { pitch: 2.2 });
      // The ink drum in front of the small wheel, always wet.
      s.paper('coral').at(-0.9, 1.1, -4.9, () => s.tube(0.75, 0.75, 1.8, 10), { roll: -Math.PI / 2 });
      s.paper('navy').rod([0, 5.6, -5.8], [0, 1.2, -4.9], 0.14, 4);
      s.paper('teal').at(0, 5.2, -6.6, () => s.card([[0, 0], [2.1, 0.6], [0, 1.5]], 0.12), { yaw: Math.PI / 2 });
    }),
  };
}

/** The wheel under a rider: rolled as far as it has gone, leaning as far as it must. */
export function poseWheel(shapes, stand, walker) {
  const frame = chain(stand, turnY(walker.yaw), turnZ(walker.lean), turnX(walker.pitch * 0.3));
  const turn = (walker.rolled * Math.PI * 2);
  return {
    parts: [
      { shape: shapes.frame, pose: frame },
      { shape: shapes.big, pose: chain(frame, shift(0, BIG_WHEEL, 0), turnX(turn)) },
      { shape: shapes.small, pose: chain(frame, shift(0, SMALL_WHEEL, -6.8), turnX((turn * BIG_WHEEL) / SMALL_WHEEL)) },
    ],
    /** Where the rider's feet would be if they stood on the saddle. */
    saddle: chain(stand, turnZ(0), turnY(walker.yaw), turnZ(walker.lean), shift(0, SADDLE, -1.2), turnY(-walker.yaw)),
  };
}
