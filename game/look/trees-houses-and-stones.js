// The shapes of the small things: what a tree, a sheaf, a house or a reed looks like cut from paper.
import { paperShape } from './cut-paper-shapes.js';

const WHITE = [1, 1, 1];

function tree(s) {
  s.paper('#8a5a3c').tube(0.9, 0.6, 6, 5, false);
  // A crown of stacked discs, each a little smaller, like a hill standing on a stick.
  [[4.6, 4.2, 5], [5.4, 6.2, 5.2], [4.4, 8.4, 4], [2.6, 10.4, 2.4]].forEach(([r, y, top], i) => {
    s.paper([0.86 + i * 0.05, 0.86 + i * 0.05, 0.86 + i * 0.05], 1).at(0, y, 0, () => s.tube(r, top * 0.92, 1.7, 8), { yaw: i * 0.5 });
  });
}

function pine(s) {
  s.paper('#8a5a3c').tube(0.7, 0.6, 3.4, 5, false);
  [[4.2, 2.6, 5], [3.3, 6, 4.6], [2.2, 9.2, 4.6]].forEach(([r, y, h], i) => {
    s.paper([0.86 + i * 0.07, 0.86 + i * 0.07, 0.86 + i * 0.07], 1).at(0, y, 0, () => s.tube(r, 0, h, 7), { yaw: i * 0.4 });
  });
}

function sheaf(s) {
  s.paper(WHITE, 1).tube(2.1, 1, 2.6, 7, false);
  s.paper('#e84b35').at(0, 2.5, 0, () => s.tube(1.1, 1.1, 0.6, 7));
  s.paper([1.06, 1.04, 0.98], 1).at(0, 3, 0, () => s.tube(1, 2.6, 2.6, 7));
}

function reed(s) {
  for (const [x, z, lean, h] of [[0, 0, 0.05, 6], [1.2, 0.6, 0.22, 5], [-1, 0.9, -0.2, 5.4], [0.3, -1.2, 0.12, 4.4]]) {
    s.at(x, 0, z, () => {
      s.paper([0.9, 0.9, 0.9], 1).tube(0.34, 0.14, h, 3, false);
      s.paper('#8a5a3c').at(0, h - 1.4, 0, () => s.tube(0.42, 0.42, 1.5, 4));
    }, { roll: lean });
  }
}

function stone(s) {
  s.paper([0.93, 0.93, 0.93], 1).tube(3.4, 2.9, 1.8, 6);
  s.paper(WHITE, 1).at(0.3, 1.8, 0.2, () => s.tube(2.5, 1.7, 1.7, 6), { yaw: 0.6 });
}

function house(s) {
  s.paper('#fff6e2').box(11, 6.5, 8.5);
  s.paper(WHITE, 1).at(0, 6.5, 0, () => s.roof(11, 5.4, 8.5, 1));
  s.paper('#1c2a50').at(2.2, 0, 4.3, () => s.box(1.9, 3.7, 0.3));
  for (const x of [-3.2, -0.4]) s.paper('#f5a81c').at(x, 2.7, 4.3, () => s.box(1.6, 1.8, 0.3));
  s.paper('#fbf0d6').at(-3.4, 8.6, -1.6, () => s.box(1.5, 4, 1.5));
}

function tallhouse(s) {
  s.paper('#fff6e2').box(8, 13, 8);
  s.paper(WHITE, 1).at(0, 13, 0, () => s.roof(8, 8, 8, 0.9));
  s.paper('#1c2a50').at(0, 0, 4, () => s.box(2, 3.8, 0.3));
  for (const y of [5.2, 9]) for (const x of [-2, 2]) s.paper('#f5a81c').at(x, y, 4, () => s.box(1.5, 2, 0.3));
}

function bridge(s) {
  s.paper('#fff6e2');
  for (let i = -5; i <= 5; i += 1) s.at(i * 4, 1.4 - 0.05 * i * i, 0, () => s.box(3.7, 1, 11));
  for (const z of [-5.2, 5.2]) {
    s.paper('#e84b35');
    for (const x of [-20, -10, 0, 10, 20]) s.at(x, 0.2, z, () => s.box(1.2, 5.4, 1.2));
    s.rod([-20, 5, z], [20, 5, z], 0.45, 4);
  }
}

const BUILDERS = { tree, pine, sheaf, reed, stone, house, tallhouse, bridge };

export function cutSmallThings() {
  return Object.fromEntries(Object.entries(BUILDERS).map(([kind, build]) => {
    const shape = paperShape();
    build(shape);
    return [kind, shape.finish()];
  }));
}
