// Bleedwater: a lighthouse standing in its own inkwell, a mill hung with buckets, a heron of iron and
// paper on one leg, and a bell for a ferry.

export const BLEEDWATER_LANDMARKS = {
  inkwell(s) {
    // The well: a squat glass pot, brim-full of navy ink.
    for (const [y, r, top, h, ink] of [[0, 40, 46, 8, '#8fd0c4'], [8, 46, 46, 14, '#b9e3da'], [22, 46, 36, 8, '#8fd0c4'], [30, 30, 30, 7, '#b9e3da']]) s.paper(ink).at(0, y, 0, () => s.tube(r, top, h, 14));
    s.paper('navy').at(0, 36.6, 0, () => s.tube(27, 27, 0.8, 14));
    // The light: a pen-nib of a tower, red and white.
    for (let i = 0; i < 6; i += 1) s.paper(i % 2 ? 'coral' : '#fffaf0').at(0, 37 + i * 14, 0, () => s.tube(16 - i * 1.3, 14.7 - i * 1.3, 14.1, 12));
    s.paper('navy').at(0, 121, 0, () => s.tube(13, 13, 2.6, 12));
    s.paper('#ffe9a8').at(0, 123, 0, () => s.tube(7.4, 7.4, 12, 10));
    for (let i = 0; i < 6; i += 1) s.paper('navy').at(Math.sin(i * 1.047) * 7.6, 123, Math.cos(i * 1.047) * 7.6, () => s.box(0.9, 12, 0.9));
    s.paper('coral').at(0, 135, 0, () => s.tube(11, 0, 15, 12));
    s.paper('marigold').at(0, 151, 0, () => s.ball(2.6, 4, 8));
  },
  bucketmill(s) {
    s.paper('#e9d9b4').tube(30, 28, 7, 10);
    s.paper('#fff6e2').at(-12, 7, 0, () => s.box(26, 44, 28));
    s.paper('teal').at(-12, 51, 0, () => s.roof(26, 20, 28, 3));
    for (const [y, z] of [[17, 14.4], [33, 14.4]]) s.paper('marigold').at(-14, y, z, () => s.box(6, 8, 1));
    s.paper('navy').at(-5, 7, 14.4, () => s.box(6, 13, 1));
    s.paper('#8a5a3c').rod([0, 42, 0], [30, 42, 0], 2.6, 6);
    for (const z of [-9, 9]) s.rod([22, 0, z * 1.8], [22, 44, z * 0.2], 1.8, 5);
  },
  heron(s) {
    const [leg, body, wing] = ['#35508c', '#fffaf0', '#8fb4c9'];
    s.paper('#8fd0c4').tube(24, 20, 5, 10);
    s.paper(leg).rod([-6, 4, 0], [-4, 38, -6], 2.4, 6).rod([-4, 38, -6], [-2, 70, 0], 2.4, 6);
    s.rod([8, 64, 0], [16, 44, -8], 1.9, 6).rod([16, 44, -8], [8, 38, 4], 1.7, 6);
    // Body, wings and tail, all in long folded sheets.
    s.paper(body).at(0, 80, 0, () => s.at(0, 0, 0, () => s.ball(20, 7, 11), { size: [0.95, 0.9, 1.75] }), { pitch: -0.3 });
    for (const side of [-1, 1]) s.paper(wing).at(side * 17, 86, -8, () => s.card([[-34, -14], [20, -6], [30, 8], [4, 16], [-22, 8]], 3), { yaw: Math.PI / 2 + side * 0.1, roll: 0.3 });
    s.paper('navy').at(0, 72, -36, () => s.card([[-8, 0], [8, 0], [4, -26], [-4, -26]], 3), { pitch: 0.7 });
    const neck = [[0, 92, 26], [0, 106, 38], [0, 122, 34], [0, 138, 26], [0, 150, 32]];
    s.paper(body);
    for (let i = 1; i < neck.length; i += 1) s.rod(neck[i - 1], neck[i], 6.6 - i * 0.7, 8);
    s.at(0, 152, 36, () => s.ball(7.4, 5, 9));
    s.paper('marigold').at(0, 152, 40, () => s.tube(3.6, 0, 44, 5), { pitch: Math.PI / 2 + 0.16 });
    s.paper('navy').at(0, 157, 30, () => s.tube(4.4, 0, 34, 4), { pitch: -Math.PI / 2 - 0.16 });
    for (const side of [-1, 1]) s.paper('navy').at(side * 6.6, 154, 38, () => s.ball(1.7, 4, 6));
  },
  ferrybell(s) {
    s.paper('#8a5a3c');
    for (const x of [-20, 20]) for (const z of [-14, 14]) s.rod([x * 1.25, 0, z * 1.3], [x, 78, z * 0.35], 2.4, 6);
    s.paper('coral').at(0, 76, 0, () => s.box(56, 6, 14));
    s.paper('teal').at(0, 82, 0, () => s.roof(58, 16, 26, 4));
    const bell = [[21, 28], [19, 33], [14, 43], [12.4, 56], [7, 66]];
    for (let i = 1; i < bell.length; i += 1) s.paper(i % 2 ? 'marigold' : '#ffc04a').at(0, bell[i - 1][1], 0, () => s.tube(bell[i - 1][0], bell[i][0], bell[i][1] - bell[i - 1][1], 14));
    s.paper('navy').at(0, 23, 0, () => s.ball(4, 4, 8)).rod([0, 66, 0], [0, 76, 0], 1.6, 5);
    // The landing stage and the ferry tied up beside it.
    s.paper('#e9d9b4').at(0, 0, 30, () => s.box(18, 3, 26));
    s.at(27, 1, 34, () => {
      s.paper('coral').card([[-15, 7], [-11, 0], [11, 0], [15, 7]], 9);
      s.paper('#fff6e2').rod([0, 5, 0], [0, 26, 0], 0.7, 5).at(0.6, 9, 0, () => s.card([[0, 0], [11, 1], [0, 16]], 0.6));
    }, { yaw: 1.2 });
  },
};

export const BLEEDWATER_MOVING = {
  bucketmill: {
    at: [31, 42, 0], turns: 'water',
    cut(s) {
      s.at(0, 0, 0, () => {
        for (const z of [-4.5, 4.5]) s.at(0, 0, z, () => s.paper('coral').hoop(30, 3.4, 2.4, 20));
        for (let i = 0; i < 10; i += 1) {
          s.at(0, 0, 0, () => {
            if (i % 2 === 0) s.paper('#8a5a3c').box(2, 60, 1.6);
            s.paper(i % 2 ? 'marigold' : 'teal').at(0, 26, 0, () => s.box(8, 8, 11, 10, 11));
          }, { roll: (i * Math.PI) / 5 });
        }
      }, { yaw: Math.PI / 2 });
    },
    axis: 'x',
  },
};
