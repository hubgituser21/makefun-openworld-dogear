// Watermark Fells: a horn that calls across the snow, a crown of needles, a choir of ice and the great
// wheel that winds cable cars up the mountain.

const ICE = ['#ffffff', '#d5efec', '#a9dcd8', '#7cc9c4'];

export const FELLS_LANDMARKS = {
  signalhorn(s) {
    s.paper('#cfdcd8').tube(30, 24, 14, 8);
    s.paper('#fff6e2').at(0, 14, 0, () => s.tube(13, 9, 38, 8));
    s.paper('coral').at(0, 50, 0, () => s.ball(12, 5, 10));
    // The horn itself, flaring out towards the south.
    s.at(0, 52, 0, () => {
      let low = 4;
      let y = 0;
      for (const [r, h] of [[6, 18], [10, 16], [17, 13], [28, 11], [40, 7]]) {
        s.paper(y % 2 < 1 ? 'marigold' : '#ffc04a').at(0, y, 0, () => s.tube(low, r, h, 14, false));
        low = r;
        y += h;
      }
      s.paper('navy').at(0, y - 14, 0, () => s.tube(24, 24, 1, 14));
      s.paper('coral').at(0, y - 1, 0, () => s.tube(41.5, 41.5, 3, 14, false));
    }, { pitch: 0.92 });
    s.paper('navy').rod([0, 40, -8], [0, 14, -26], 2, 5);
  },
  needles(s) {
    const spires = [[0, 0, 15, 170, 0], [-26, 8, 11, 118, 1], [24, 12, 11, 132, 2], [-12, -24, 10, 104, 3], [16, -22, 9, 92, 1], [40, -4, 8, 74, 3], [-42, -8, 8, 70, 2], [4, 30, 8, 62, 1]];
    for (const [x, z, r, h, shade] of spires) {
      s.at(x, 0, z, () => {
        s.paper(ICE[shade]).tube(r, r * 0.62, h * 0.55, 5);
        s.paper(ICE[(shade + 1) % 4]).at(0, h * 0.55, 0, () => s.tube(r * 0.62, 0, h * 0.45, 5), { yaw: 0.2 });
      }, { yaw: x });
    }
    s.paper('navy').rod([0, 166, 0], [0, 190, 0], 0.8, 4);
    s.paper('coral').at(0, 176, 0, () => s.card([[0, 0], [22, 6], [0, 13]], 0.8));
  },
  icechoir(s) {
    s.paper('#cfdcd8').tube(48, 44, 8, 14);
    for (let i = 0; i < 11; i += 1) {
      const a = -1.35 + (i / 10) * 2.7;
      const h = 52 + 62 * Math.cos(a * 0.95) + (i % 2 ? 8 : 0);
      s.at(Math.sin(a) * 36, 8, -Math.cos(a) * 30 + 12, () => {
        s.paper(ICE[i % 4]).tube(6.4, 6.4, h, 8);
        s.paper('navy').at(0, h * 0.26, 6.2, () => s.box(5, 7, 1.4));
        s.paper('teal').at(0, h, 0, () => s.tube(7.4, 7.4, 3.4, 8));
      }, { yaw: a });
    }
    s.paper('coral').at(0, 8, 18, () => s.box(24, 9, 11));
    s.paper('#fff6e2').at(0, 17, 20, () => s.box(22, 1.6, 8));
  },
  skywinch(s) {
    s.paper('#cfdcd8').box(62, 10, 44);
    s.paper('coral');
    for (const z of [-13, 13]) for (const side of [-1, 1]) s.rod([side * 27, 8, z], [0, 88, z], 3.4, 6);
    s.paper('navy').rod([0, 88, -17], [0, 88, 17], 3, 8);
    s.paper('#fff6e2').at(0, 10, -8, () => s.box(26, 24, 20));
    s.paper('teal').at(0, 34, -8, () => s.roof(26, 13, 20, 2));
    s.paper('navy').rod([0, 128, 0], [140, 150, -60], 0.7, 4).rod([0, 48, 0], [140, 110, -60], 0.7, 4);
    for (const t of [0.35, 0.72]) {
      s.at(140 * t, 128 + 22 * t - 11, -60 * t, () => {
        s.paper('marigold').box(13, 9, 8);
        s.paper('navy').at(0, 9, 0, () => s.box(1, 5, 1));
      });
    }
  },
};

export const FELLS_MOVING = {
  skywinch: {
    at: [0, 88, 0], turns: 'slow',
    cut(s) {
      s.paper('marigold').hoop(40, 7, 9, 30);
      s.paper('navy').hoop(9, 6, 11, 12);
      for (let i = 0; i < 8; i += 1) s.paper('#fff6e2').at(0, 0, 0, () => s.at(0, 9, 0, () => s.box(2.6, 29, 3)), { roll: (i * Math.PI) / 4 });
    },
  },
};
