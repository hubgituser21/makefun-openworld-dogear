// The crowd: fourteen neighbours in paper coats, sheep, deer and goats, and everything that rolls. Their
// places come from the journey every frame; the fold carries them like the rest of the land.
import { RESIDENTS } from '../play/residents-with-names.js';
import { paperShape } from './cut-paper-shapes.js';

const WHITE = [1, 1, 1];

function neighbour(s) {
  for (const x of [-0.42, 0.42]) s.paper('#1c2a50').at(x, 0, 0, () => s.box(0.5, 1.5, 0.6));
  s.paper(WHITE, 1).at(0, 1.2, 0, () => s.tube(1.35, 0.72, 2.4, 8));
  s.paper('#fff6e2').at(0, 1.5, 0.72, () => s.box(1, 1.5, 0.5, 0.7, 0.4));
  s.paper('#f2b98b').at(0, 4.15, 0, () => s.ball(0.62, 5, 8));
  s.paper(WHITE, 1).at(0, 4.5, 0, () => s.tube(1.15, 1.15, 0.2, 9)).at(0, 4.6, 0, () => s.tube(0.7, 0.55, 0.75, 9));
  for (const x of [-1, 1]) s.paper([0.9, 0.9, 0.9], 1).at(x * 0.95, 1.9, 0.2, () => s.tube(0.24, 0.3, 1.6, 5), { roll: x * 0.24 });
}

function sheep(s) {
  s.paper('#fffaf0').at(0, 1.9, 0, () => s.at(0, 0, 0, () => s.ball(1.5, 5, 8), { size: [0.85, 0.85, 1.25] }));
  s.paper('#1c2a50').at(0, 2.3, 1.9, () => s.box(0.8, 0.9, 1));
  for (const x of [-0.6, 0.6]) for (const z of [-0.9, 0.9]) s.paper('#1c2a50').at(x, 0, z, () => s.box(0.3, 1.1, 0.3));
}

function deer(s) {
  s.paper('#c9803f').at(0, 2.7, -1.6, () => s.tube(0.8, 0.95, 3.2, 7), { pitch: Math.PI / 2 });
  s.at(0, 3, 1.4, () => s.tube(0.55, 0.36, 1.9, 6), { pitch: 0.5 });
  s.paper('#d9914c').at(0, 4.5, 2.5, () => s.box(0.7, 0.75, 1.5, 0.55, 1.2));
  s.paper('#fff6e2').at(0, 2.7, -1.9, () => s.ball(0.55, 4, 6));
  for (const x of [-1, 1]) s.rod([x * 0.25, 5.2, 2], [x * 1.1, 6.9, 1.4], 0.14, 4).rod([x * 0.7, 6.1, 1.7], [x * 1.4, 6.5, 2.3], 0.1, 4);
  for (const x of [-0.5, 0.5]) for (const z of [-1.2, 1.2]) s.paper('#8a5a3c').at(x, 0, z, () => s.box(0.28, 2.3, 0.28));
}

function goat(s) {
  s.paper('#fff6e2').at(0, 2, -1.3, () => s.tube(0.75, 0.8, 2.6, 7), { pitch: Math.PI / 2 });
  s.paper('#d9674a').at(0, 2, -0.3, () => s.tube(0.84, 0.84, 0.9, 7), { pitch: Math.PI / 2 });
  s.paper('#fff6e2').at(0, 2.7, 1.5, () => s.box(0.7, 0.9, 1.2, 0.5, 0.9));
  for (const x of [-1, 1]) s.paper('#1c2a50').rod([x * 0.24, 3.5, 1.2], [x * 0.5, 4.6, 0.4], 0.13, 4);
  for (const x of [-0.45, 0.45]) for (const z of [-0.95, 0.95]) s.paper('#1c2a50').at(x, 0, z, () => s.box(0.26, 1.6, 0.26));
}

const ROLLING = {
  apple(s) {
    s.paper('coral').at(0, 1.5, 0, () => s.ball(1.5, 6, 9));
    s.paper('#6f9a3a').at(0.4, 2.9, 0, () => s.card([[0, 0], [1.4, 0.3], [1.1, 0.9]], 0.2));
  },
  snowball(s) { s.paper('#ffffff').at(0, 1.9, 0, () => s.ball(1.9, 6, 9)); },
  stone(s) {
    s.paper('#d9674a').at(0, 1.6, 0, () => s.ball(1.8, 4, 6));
    s.paper('#f7bd95').at(0, 2.4, 0, () => s.tube(1.5, 0.9, 0.9, 6));
  },
  bottle(s) {
    s.paper('navy').tube(1, 1, 2, 8).at(0, 2, 0, () => s.tube(1, 0.4, 0.6, 8)).at(0, 2.6, 0, () => s.tube(0.4, 0.4, 0.9, 7));
    s.paper('#fff6e2').at(0, 0.6, 0, () => s.tube(1.05, 1.05, 0.9, 8));
  },
};

const finished = (cutting) => {
  const shape = paperShape();
  cutting(shape);
  return shape.finish();
};

export function gatherTheCrowd(standing, journey) {
  const people = standing.add(finished(neighbour), [], { sways: -1, room: RESIDENTS.length });
  const herds = journey.herds.map((herd) => standing.add(finished({ sheep, deer, goat }[herd.kind]), [], { sways: -1, room: herd.count }));
  const kinds = Object.keys(ROLLING);
  const loose = kinds.map((kind) => standing.add(finished(ROLLING[kind]), [], { sways: -1, room: journey.loose.length }));
  let lately = null;
  return {
    refresh({ residents, herds: flocks, loose: things, looseMoved, satchel, time }) {
      people.refresh(residents.map((one) => ({ x: one.x, y: one.y, z: one.z + (one.doing === 'walk' ? Math.abs(Math.sin(one.stride * Math.PI * 2)) * 0.3 : 0), yaw: one.yaw, size: 1.15, tint: one.coat })));
      flocks.forEach((herd, i) => herds[i].refresh(herd.animals.map((one) => ({ x: one.x, y: one.y, z: one.z + Math.abs(Math.sin(time * 3 + one.late)) * 0.12, yaw: one.yaw, size: one.shown ? one.size * 1.5 : 0 }))));
      const carried = Object.values(satchel).join();
      if (!looseMoved && lately === carried) return;
      lately = looseMoved ? null : carried;
      kinds.forEach((kind, i) => loose[i].refresh(things.filter((thing) => thing.kind === kind).map((thing) => ({ x: thing.x, y: thing.y, z: thing.z, yaw: thing.yaw + thing.spin, size: thing.doing === 'taken' ? 0 : thing.size * 0.6 }))));
    },
  };
}
