// Foxing Wood: an owl that is a post office, a giant acorn, a gate of antlers and an inn under a toadstool.

export const WOOD_LANDMARKS = {
  owlpost(s) {
    s.paper('#8a5a3c').tube(20, 15, 34, 9);
    // The owl: a stout body of overlapping paper feathers, turned a little to the south.
    for (const [y, r, top, ink] of [[30, 33, 31, '#b9763f'], [44, 35, 32, '#cf8c4c'], [58, 36, 31, '#b9763f'], [72, 34, 29, '#cf8c4c'], [86, 32, 30, '#b9763f']]) s.paper(ink).at(0, y, 0, () => s.tube(r, top, 15.4, 12));
    s.paper('#f3d9a4').at(0, 34, 19, () => s.at(0, 0, 0, () => s.tube(20, 16, 46, 9), { size: [1, 1, 0.9] }));
    s.paper('#cf8c4c').at(0, 101, 0, () => s.tube(30, 25, 22, 12));
    for (const side of [-1, 1]) {
      s.paper('#fff6e2').at(side * 13, 111, 20, () => s.tube(12.5, 12.5, 8, 14), { pitch: Math.PI / 2 });
      s.paper('marigold').at(side * 13, 111, 27, () => s.tube(9, 9, 2.4, 14), { pitch: Math.PI / 2 });
      s.paper('navy').at(side * 13, 111, 29, () => s.tube(5, 5, 1.6, 10), { pitch: Math.PI / 2 });
      s.paper('#8a5a3c').at(side * 19, 121, 2, () => s.tube(8, 0, 24, 4), { roll: -side * 0.35 });
      s.paper('#8a5a3c').at(side * 32, 40, -2, () => s.card([[0, 0], [side * 9, 14], [side * 9, 44], [0, 58]], 16));
    }
    s.paper('coral').at(0, 106, 27, () => s.tube(4, 0, 13, 4), { pitch: 2.4 });
    s.paper('coral').at(0, 10, 17, () => s.box(16, 13, 5));
    s.paper('navy').at(0, 18, 19.4, () => s.box(11, 2, 0.8));
  },
  acorn(s) {
    s.paper('#e9d9b4').tube(34, 30, 6, 12);
    const nut = [[12, 6], [28, 14], [38, 28], [42, 44], [41, 60]];
    for (let i = 1; i < nut.length; i += 1) s.paper(i % 2 ? '#d9973f' : '#e8a94c').at(0, nut[i - 1][1], 0, () => s.tube(nut[i - 1][0], nut[i][0], nut[i][1] - nut[i - 1][1], 16));
    const cup = [[47, 58], [48, 68], [41, 80], [28, 90], [12, 96]];
    for (let i = 1; i < cup.length; i += 1) s.paper(i % 2 ? '#6f9a3a' : '#5a8330').at(0, cup[i - 1][1], 0, () => s.tube(cup[i - 1][0], cup[i][0], cup[i][1] - cup[i - 1][1], 16), { yaw: i * 0.2 });
    s.paper('#8a5a3c').at(0, 94, 0, () => s.tube(5, 4, 20, 6), { roll: 0.22 });
    s.paper('navy').at(0, 6, 25, () => s.card([[-8, 0], [8, 0], [8, 13], [0, 20], [-8, 13]], 14));
    for (const a of [-0.8, 0.8]) s.paper('#fff6e2').at(Math.sin(a) * 38, 38, Math.cos(a) * 38, () => s.tube(6, 6, 6, 10), { yaw: a, pitch: Math.PI / 2 });
  },
  antlers(s) {
    for (const side of [-1, 1]) {
      s.paper('#cfdcb0').at(side * 34, 0, 0, () => s.tube(11, 8, 12, 7));
      const beam = [[34, 10], [44, 40], [42, 70], [28, 96], [10, 112]];
      s.paper('#fff6e2');
      for (let i = 1; i < beam.length; i += 1) s.rod([side * beam[i - 1][0], beam[i - 1][1], 0], [side * beam[i][0], beam[i][1], 0], 5.6 - i * 0.7, 7);
      s.paper('#f3d9a4');
      for (const [x, y, dx, dy, dz] of [[44, 40, 24, 26, 6], [43, 62, 30, 30, -6], [36, 84, 26, 36, 5], [22, 102, 12, 34, -4]]) s.rod([side * x, y, 0], [side * (x + dx), y + dy, dz], 2.8, 5);
    }
    s.paper('coral').rod([-40, 66, 0], [40, 66, 0], 1.4, 5);
    for (let i = -3; i <= 3; i += 1) s.paper(i % 2 ? 'marigold' : 'teal').at(i * 10, 66 - 3, 0, () => s.card([[-3.4, 0], [3.4, 0], [0, -11]], 0.8));
  },
  toadstool(s) {
    s.paper('#fff6e2').tube(24, 17, 48, 10);
    s.paper('#f3d9a4').at(0, 44, 0, () => s.tube(18, 34, 8, 14));
    const cap = [[55, 50], [54, 60], [45, 74], [29, 86], [10, 93]];
    for (let i = 1; i < cap.length; i += 1) s.paper(i % 2 ? 'coral' : '#f0573f').at(0, cap[i - 1][1], 0, () => s.tube(cap[i - 1][0], cap[i][0], cap[i][1] - cap[i - 1][1], 16));
    s.paper('#fff6e2').at(0, 52, 0, () => s.at(0, 0, 0, () => s.tube(54, 34, 0.6, 16)));
    for (const [a, r, y, size, tilt] of [[0.2, 45, 66, 8, 0.7], [1.3, 40, 72, 6, 0.8], [2.4, 46, 64, 7, 0.7], [3.5, 38, 75, 8, 0.9], [4.6, 46, 65, 6, 0.7], [5.5, 36, 77, 6, 0.9], [0.9, 23, 86, 6, 1.2]]) s.paper('#fffaf0').at(Math.sin(a) * r, y, Math.cos(a) * r, () => s.tube(size, size * 0.8, 3, 9), { yaw: a, pitch: Math.PI / 2 - tilt });
    s.paper('navy').at(0, 0, 20, () => s.card([[-6, 0], [6, 0], [6, 11], [0, 16], [-6, 11]], 8));
    for (const [a, y] of [[0.75, 24], [-0.75, 24], [0, 32]]) s.paper('marigold').at(Math.sin(a) * 20, y, Math.cos(a) * 20, () => s.box(6, 7, 3), { yaw: a });
    s.paper('#8a5a3c').rod([22, 22, 14], [38, 22, 20], 1, 4);
    s.paper('teal').at(36, 12, 19, () => s.box(9, 9, 1.2), { yaw: 0.35 });
  },
};
