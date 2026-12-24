// Vellum Flats: a tower nobody printed, a heap of giant letters that fell off a page, a glass weight that
// holds the corner down, and a ruler standing on its end.

const LETTER = {
  E: [[0, 0], [26, 0], [26, 8], [10, 8], [10, 18], [22, 18], [22, 26], [10, 26], [10, 36], [26, 36], [26, 44], [0, 44]],
  R: [[0, 0], [9, 0], [9, 16], [14, 16], [20, 0], [30, 0], [23, 18], [29, 26], [27, 38], [18, 44], [0, 44]],
  A: [[0, 0], [9, 0], [12, 10], [22, 10], [25, 0], [34, 0], [21, 44], [13, 44]],
  T: [[11, 0], [20, 0], [20, 36], [31, 36], [31, 44], [0, 44], [0, 36], [11, 36]],
};

export const FLATS_LANDMARKS = {
  blank(s) {
    // The same white on every side: no doors, no windows, only edges.
    const white = ['#ffffff', '#fbf3e0', '#ffffff', '#f3e6c8'];
    [[34, 32, 22], [27, 27, 34], [30, 28, 8], [21, 20, 44], [24, 22, 8], [15, 14, 38], [18, 0, 26]].reduce((y, [low, high, h], i) => {
      s.paper(white[i % 4]).at(0, y, 0, () => s.tube(low, high, h, 4), { yaw: Math.PI / 4 });
      return y + h;
    }, 0);
    s.paper('#e9dcb9');
    for (const side of [-1, 1]) for (const z of [-1, 1]) s.at(side * 30, 0, z * 30, () => s.box(9, 58, 9, 5, 5));
    s.paper('coral').rod([0, 178, 0], [0, 200, 0], 0.8, 4).at(0.6, 188, 0, () => s.card([[0, 0], [17, 5], [0, 11]], 0.7));
  },
  errata(s) {
    // ERRATA, spelled by a fall.
    [['E', -44, 0, 10, 0.1, 0, 1.25, 'coral'], ['R', -12, 0, -6, -0.35, 0.06, 1.5, 'navy'], ['A', 20, 0, 14, 0.5, 0, 1.1, 'teal'], ['T', -30, 46, 4, 0.2, -0.42, 1.05, 'marigold'], ['R', 26, 0, -24, -0.8, 0, 1.2, '#fffaf0'], ['A', -2, 62, 0, 0.1, 0.24, 1.1, 'coral']].forEach(([letter, x, y, z, yaw, roll, size, ink]) => {
      s.paper(ink).at(x, y, z, () => s.card(LETTER[letter], 11), { yaw, roll, size });
    });
    s.paper('#e9d9b4').tube(52, 48, 4, 12);
  },
  paperweight(s) {
    s.paper('navy').tube(50, 48, 9, 18);
    s.paper('marigold').at(0, 9, 0, () => s.tube(47, 46, 3, 18));
    // A dome of pale glass with a flower pressed inside; only its facets show.
    const dome = [[45, 12], [46, 26], [42, 44], [33, 62], [20, 76], [0, 84]];
    for (let i = 1; i < dome.length; i += 1) s.paper(['#8fd0c4', '#b9e3da', '#d9f1ea', '#b9e3da', '#fffaf0'][i - 1]).at(0, dome[i - 1][1], 0, () => s.tube(dome[i - 1][0], dome[i][0], dome[i][1] - dome[i - 1][1], 14), { yaw: i * 0.11 });
    for (let i = 0; i < 6; i += 1) s.paper(i % 2 ? 'coral' : '#ff8d70').at(Math.sin(i * 1.047 + 0.3) * 32, 44, Math.cos(i * 1.047 + 0.3) * 32, () => s.at(0, 0, 0, () => s.tube(9, 9, 6, 9), { pitch: Math.PI / 2 - 0.45 }), { yaw: i * 1.047 + 0.3 });
    s.paper('marigold').at(0, 80, 0, () => s.ball(7, 4, 10));
  },
  longruler(s) {
    s.paper('#e9d9b4').box(46, 8, 30);
    s.paper('marigold').at(0, 8, 0, () => s.box(26, 190, 7));
    s.paper('#ffd27a').at(-9.4, 8, 3.7, () => s.box(7, 190, 0.6));
    for (let i = 0; i <= 38; i += 1) {
      const long = i % 10 === 0 ? 16 : i % 5 === 0 ? 11 : 6;
      s.paper('navy').at(13 - long / 2, 10 + i * 4.9, 3.6, () => s.box(long, i % 5 === 0 ? 1.4 : 0.8, 0.8));
    }
    for (let i = 1; i <= 3; i += 1) s.paper('coral').at(-7, 8 + i * 49, 4, () => s.tube(4, 4, 1.4, 10), { pitch: Math.PI / 2 });
    s.paper('navy').at(0, 186, 3.4, () => s.tube(4, 4, 1.6, 10), { pitch: Math.PI / 2 });
    s.paper('coral').rod([-30, 6, 0], [-12, 76, 0], 2, 5).rod([30, 6, 0], [12, 76, 0], 2, 5);
  },
};
