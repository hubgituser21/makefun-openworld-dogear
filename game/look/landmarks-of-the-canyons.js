// Gutter Canyons: a rock with a keyhole in it, two stone sisters roped together, a crane that never left,
// and a cliff of pipes. All of it cut from layered red paper.

const ROCK = ['#d9674a', '#ee9670', '#f7bd95', '#e07f5c'];

function layers(s, steps, sides = 8) {
  let y = 0;
  steps.forEach(([low, high, h], i) => {
    s.paper(ROCK[i % 4]).at(0, y, 0, () => s.tube(low, high, h, sides), { yaw: i * 0.24 });
    y += h;
  });
  return y;
}

export const CANYONS_LANDMARKS = {
  keyhole(s) {
    // A wall of rock in five sheets, with the keyhole cut clean through.
    const half = (side) => [[side * 13, 0], [side * 48, 0], [side * 52, 40], [side * 44, 84], [side * 30, 116], [0, 124], [0, 92], [side * 12, 88], [side * 19, 76], [side * 18, 63], [side * 8, 54]];
    [[-14, ROCK[0], 0.96], [-5, ROCK[1], 1], [4, ROCK[2], 0.97], [13, ROCK[3], 0.9]].forEach(([z, ink, size]) => {
      s.at(0, 0, z, () => {
        s.paper(ink).card(half(1), 9);
        s.card(half(-1).reverse(), 9);
      }, { size: [size, size, 1] });
    });
    s.paper('marigold').at(0, 124, -4, () => s.tube(7, 0, 14, 6));
    for (const x of [-46, 46]) s.paper(ROCK[3]).at(x, 0, 14, () => s.tube(14, 10, 10, 7));
  },
  sisters(s) {
    for (const side of [-1, 1]) {
      s.at(side * 32, 0, side * 6, () => {
        const top = layers(s, [[24, 20, 22], [17, 17, 26], [20, 15, 20], [13, 13, 24], [17, 12, 16], [10, 11, 18]], 8);
        // Each sister wears a hat and a scarf.
        s.paper(side < 0 ? 'teal' : 'marigold').at(0, top, 0, () => s.tube(20, 18, 4, 12));
        s.at(0, top + 4, 0, () => s.tube(11, 9, 14, 10));
        s.paper('coral').at(0, 92, 0, () => s.tube(16, 16, 6, 10));
      });
    }
    s.paper('navy').rod([-30, 100, -5], [30, 100, 5], 0.8, 4).rod([-30, 109, -5], [30, 109, 5], 0.6, 4);
    for (let i = -4; i <= 4; i += 1) s.paper('#fff6e2').at(i * 6, 99.4, i, () => s.box(4.6, 1, 8));
    s.paper('coral').at(4, 101, 1, () => s.tube(1.6, 1, 5, 6));
  },
  oldcrane(s) {
    s.paper('#f7bd95').tube(32, 28, 8, 8);
    s.paper('marigold');
    for (const x of [-11, 11]) for (const z of [-11, 11]) s.rod([x, 8, z], [x * 0.7, 104, z * 0.7], 1.9, 5);
    for (let i = 0; i < 6; i += 1) for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) {
      const [y, r] = [8 + i * 16, 11 - i * 0.55];
      s.rod([a[0] * r, y, a[1] * r], [b[0] * r * 0.97, y + 16, b[1] * r * 0.97], 0.8, 4);
    }
    s.paper('coral').at(0, 104, 0, () => s.box(26, 17, 20));
    s.paper('#fff6e2').at(6, 109, 10, () => s.box(9, 7, 1.4));
    s.paper('teal').at(0, 121, 0, () => s.roof(26, 9, 20, 2));
    // The arm, reaching south-east over the gutter, and the hook that waits for a load.
    s.paper('marigold').rod([-46, 112, -20], [96, 142, 42], 2.6, 5).rod([10, 128, 4], [96, 142, 42], 1.5, 5).rod([-46, 112, -20], [0, 146, 0], 1.2, 4).rod([0, 146, 0], [96, 142, 42], 1, 4).rod([0, 120, 0], [0, 146, 0], 2, 5);
    s.paper('navy').at(-46, 98, -20, () => s.box(18, 16, 14));
    s.paper('navy').rod([88, 140, 39], [88, 74, 39], 0.7, 4);
    s.at(88, 62, 39, () => s.hoop(6, 3, 3, 14, 0.55, 1.3));
  },
  pipecliff(s) {
    s.paper(ROCK[0]).at(0, 0, -10, () => s.box(98, 34, 34, 92, 30));
    s.paper(ROCK[1]).at(0, 34, -12, () => s.box(88, 26, 28, 82, 24));
    s.paper(ROCK[2]).at(0, 60, -13, () => s.box(78, 18, 24, 70, 18));
    [[-38, 62], [-28, 80], [-18, 100], [-8, 122], [2, 130], [12, 112], [22, 92], [32, 74], [41, 58]].forEach(([x, h], i) => {
      s.at(x, 0, 13, () => {
        s.paper(i % 3 === 0 ? '#fff6e2' : i % 3 === 1 ? 'marigold' : '#ffd27a').tube(4.7, 4.7, h, 9);
        s.paper('navy').at(0, 12, 4.2, () => s.box(4.6, 7, 1.2));
        s.paper('coral').at(0, h, 0, () => s.tube(5.8, 5.8, 3.4, 9));
      });
    });
    s.paper('#8a4b2f').at(0, 0, 25, () => s.box(40, 8, 12));
    for (let i = -5; i <= 5; i += 1) s.paper(i % 2 ? 'navy' : '#fffaf0').at(i * 3.3, 8, 27, () => s.box(2.8, 1, 7));
  },
};
