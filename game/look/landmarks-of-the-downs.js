// Ream Downs: a windmill with quills for sails, a sundial as big as a church, a beehive you can live in,
// and a mast that flies the largest kite in the country.

const FEATHER = [[-1.2, 0], [1.2, 0], [1.6, 12], [11, 17], [13, 36], [10, 58], [2, 74], [-3, 60], [-4, 34], [-3, 16], [-1.4, 12]];

export const DOWNS_LANDMARKS = {
  quillmill(s) {
    s.paper('#e9d9b4').tube(30, 27, 7, 10);
    s.paper('#fff6e2').at(0, 7, 0, () => s.tube(22, 15, 72, 10));
    for (const y of [22, 48]) s.paper('coral').at(0, y, 0, () => s.tube(21.6 - y * 0.075, 21.2 - y * 0.075, 5, 10));
    s.paper('navy').at(0, 0, 21, () => s.box(9, 17, 5));
    for (const [y, a] of [[34, 0], [62, 0.6], [62, -0.6]]) s.paper('marigold').at(Math.sin(a) * 17.5, y, Math.cos(a) * 17.5, () => s.box(5, 8, 3), { yaw: a });
    s.paper('teal').at(0, 79, 0, () => s.tube(18, 0, 24, 10));
    s.paper('navy').rod([0, 86, 0], [0, 86, 26], 2.2, 6);
  },
  gnomon(s) {
    s.paper('#fff6e2').tube(56, 53, 5, 24);
    s.paper('marigold').at(0, 5, 0, () => s.tube(44, 44, 1.6, 24));
    for (let hour = 0; hour < 12; hour += 1) {
      const a = (hour / 12) * Math.PI * 2;
      s.paper(hour % 3 === 0 ? 'coral' : 'navy').at(Math.sin(a) * 48, 5, Math.cos(a) * 48, () => s.box(hour % 3 === 0 ? 6 : 3, 7, 7), { yaw: a });
    }
    // The blade leans exactly as a sundial's does, and throws the longest shadow on the Downs.
    s.paper('coral').at(0, 6, 0, () => s.card([[-40, 0], [30, 0], [30, 6], [16, 118], [10, 122]], 7), { yaw: 0.45 });
    s.paper('#fff6e2').at(0, 6, 0, () => s.card([[-12, 9], [21, 9], [13, 76]], 8), { yaw: 0.45 });
    s.paper('marigold').at(11.7, 130, -5.6, () => s.ball(8, 5, 8));
  },
  skep(s) {
    const rings = [[46, 0], [48, 11], [46, 22], [42, 33], [36, 44], [28, 55], [18, 66], [9, 76]];
    rings.forEach(([r, y], i) => {
      s.paper(i % 2 ? '#f2a22a' : '#f9c04e').at(0, y, 0, () => s.tube(r, r * 0.97, 11.4, 16), { yaw: i * 0.13 });
    });
    s.paper('coral').at(0, 87, 0, () => s.tube(4, 0, 12, 6));
    s.paper('navy').at(0, 0, 40, () => s.card([[-10, 0], [10, 0], [10, 14], [6, 21], [0, 24], [-6, 21], [-10, 14]], 18));
    for (const [a, y] of [[0.8, 26], [-0.8, 26], [0.45, 48], [-0.45, 48], [2.4, 30], [-2.4, 30]]) s.paper('navy').at(Math.sin(a) * 40 * (1 - y / 190), y, Math.cos(a) * 40 * (1 - y / 190), () => s.tube(4.4, 4.4, 5, 6), { yaw: a, pitch: Math.PI / 2 });
  },
  kitepost(s) {
    s.paper('#e9d9b4').tube(16, 12, 8, 8);
    s.paper('#fff6e2').at(0, 8, 0, () => s.tube(4.4, 2.4, 92, 7));
    for (const y of [28, 52, 76]) s.paper('coral').at(0, y, 0, () => s.tube(5, 4.8, 7, 7));
    s.paper('navy').rod([0, 98, 0], [34, 150, -10], 0.6, 4);
    for (const a of [0, 2.1, 4.2]) s.paper('navy').rod([Math.sin(a) * 30, 0, Math.cos(a) * 30], [0, 78, 0], 0.5, 3);
    s.at(34, 150, -10, () => {
      s.paper('coral').face([[0, -34, 0], [26, 6, 3], [0, 6, 6]]).face([[0, 6, 6], [26, 6, 3], [0, 38, 0]]);
      s.paper('marigold').face([[0, -34, 0], [0, 6, 6], [-26, 6, 3]]).face([[-26, 6, 3], [0, 6, 6], [0, 38, 0]]);
      s.paper('teal').face([[0, -34, -0.4], [-26, 6, 2.6], [0, 38, -0.4], [26, 6, 2.6]]);
      for (let i = 1; i < 6; i += 1) s.paper(i % 2 ? 'teal' : 'navy').at(Math.sin(i * 1.4) * 5, -34 - i * 11, 0, () => s.card([[0, 0], [7, 4], [7, -4], [0, 0.4], [-7, -4], [-7, 4]], 0.8), { roll: 0.3 * Math.sin(i * 2) });
      s.paper('navy').rod([0, -34, 0], [4, -92, 0], 0.4, 3);
    }, { roll: -0.35 });
  },
};

/** The parts that move: hung at a height in front of the tower and turned by the wind. */
export const DOWNS_MOVING = {
  quillmill: {
    at: [0, 86, 27], turns: 'wind',
    cut(s) {
      s.paper('navy').at(0, 0, 0, () => s.ball(4.6, 4, 8));
      for (let i = 0; i < 4; i += 1) {
        s.at(0, 0, 0, () => {
          s.paper(i % 2 ? 'coral' : '#fffaf0').card(FEATHER, 1.2);
          s.paper('navy').at(0.2, 0, 0, () => s.box(1, 72, 2.4));
        }, { roll: (i * Math.PI) / 2 });
      }
    },
  },
};
