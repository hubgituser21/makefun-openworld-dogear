// Two printings the names plate does not mention. In one, 24 signs are cut in half and printed far apart,
// each half against its own crease. In the other, pictures a hundred paces wide that show only on land
// that is standing up.
import { DEEP, WIDE } from '../land/3-km-by-2-km.js';
import { PICTURES } from '../find/sixty-four-secrets.js';

const SIGN_ROUND = 27;
const arc = (pen, x, y, r, from = 0, to = Math.PI * 2) => { pen.beginPath(); pen.arc(x, y, r, from, to); pen.stroke(); };
const path = (pen, points, closed = false) => { pen.beginPath(); points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y))); if (closed) pen.closePath(); pen.stroke(); };
const star = (points, inner, outer, turn = -Math.PI / 2) => Array.from({ length: points * 2 }, (_, i) => { const r = i % 2 ? inner : outer; const a = turn + (i * Math.PI) / points; return [Math.cos(a) * r, Math.sin(a) * r]; });

/** Each picture on a square from -50 to 50. */
const DRAWINGS = {
  key(p) { arc(p, -28, 0, 17); arc(p, -28, 0, 6); path(p, [[-11, 0], [44, 0]]); path(p, [[44, 0], [44, 16]]); path(p, [[30, 0], [30, 12]]); path(p, [[18, 0], [18, 14]]); },
  crown(p) { path(p, [[-40, 26], [-44, -22], [-20, 4], [0, -34], [20, 4], [44, -22], [40, 26]], true); path(p, [[-38, 14], [38, 14]]); arc(p, 0, -40, 4); },
  star(p) { path(p, star(5, 19, 46), true); arc(p, 0, 0, 7); },
  cat(p) { arc(p, 0, 6, 30); path(p, [[-27, -8], [-28, -42], [-8, -23]]); path(p, [[27, -8], [28, -42], [8, -23]]); arc(p, -11, 0, 4); arc(p, 11, 0, 4); path(p, [[-5, 12], [0, 16], [5, 12]]); for (const s of [-1, 1]) for (const y of [10, 17]) path(p, [[s * 16, y], [s * 46, y + (y - 13) * 1.4]]); },
  moon(p) { p.beginPath(); p.arc(0, 0, 42, 0.75, 5.5); p.stroke(); p.beginPath(); p.arc(22, -3, 31, 1.27, 4.98); p.stroke(); arc(p, -20, -8, 4); path(p, [[30, -34], [30, -20]]); path(p, [[23, -27], [37, -27]]); },
  leaf(p) { p.beginPath(); p.moveTo(-42, 30); p.bezierCurveTo(-40, -30, 10, -48, 42, -38); p.bezierCurveTo(44, 0, 14, 38, -42, 30); p.stroke(); path(p, [[-46, 36], [30, -28]]); for (const t of [0.25, 0.45, 0.65]) path(p, [[-46 + 76 * t, 36 - 64 * t], [-40 + 90 * t, 4 - 62 * t]]); },
  bell(p) { p.beginPath(); p.moveTo(-38, 26); p.bezierCurveTo(-22, 10, -30, -36, 0, -38); p.bezierCurveTo(30, -36, 22, 10, 38, 26); p.closePath(); p.stroke(); arc(p, 0, 34, 7); arc(p, 0, -43, 5); },
  kite(p) { path(p, [[0, -46], [28, -14], [0, 24], [-28, -14]], true); path(p, [[0, -46], [0, 24]]); path(p, [[-28, -14], [28, -14]]); path(p, [[0, 24], [9, 32], [-7, 40], [8, 48]]); },
  fish(p) { p.beginPath(); p.ellipse(-6, 0, 34, 20, 0, 0, 7); p.stroke(); path(p, [[27, 0], [46, -18], [46, 18]], true); arc(p, -24, -4, 4); p.beginPath(); p.arc(-20, 0, 18, -0.9, 0.9); p.stroke(); },
  compass(p) { arc(p, 0, 0, 44); path(p, star(4, 9, 38), true); arc(p, 0, 0, 5); },
  ship(p) { path(p, [[-44, 16], [44, 16], [30, 38], [-30, 38]], true); path(p, [[0, 16], [0, -44]]); path(p, [[5, -40], [36, 8], [5, 8]], true); path(p, [[-5, -30], [-28, 8], [-5, 8]], true); },
  clock(p) { arc(p, 0, 0, 42); path(p, [[0, 0], [0, -30]]); path(p, [[0, 0], [20, 12]]); for (let i = 0; i < 12; i += 1) path(p, [[Math.cos(i * 0.5236) * 42, Math.sin(i * 0.5236) * 42], [Math.cos(i * 0.5236) * 35, Math.sin(i * 0.5236) * 35]]); },
  bird(p) { path(p, [[-46, -12], [-18, -22], [0, 0], [18, -22], [46, -12]]); path(p, [[-9, -10], [0, 34], [9, -10]]); path(p, [[0, 34], [-14, 44]]); path(p, [[0, 34], [14, 44]]); arc(p, 0, -13, 6); },
  whale(p) { p.beginPath(); p.moveTo(-46, 4); p.bezierCurveTo(-40, -34, 14, -30, 26, 2); p.lineTo(40, -16); p.lineTo(46, 4); p.lineTo(30, 14); p.bezierCurveTo(10, 32, -40, 28, -46, 4); p.stroke(); arc(p, -30, 2, 3); path(p, [[-12, -26], [-16, -42]]); path(p, [[-12, -26], [-4, -42]]); },
  snail(p) { p.beginPath(); for (let a = 0; a < 17; a += 0.25) p.lineTo(6 + Math.cos(a) * (3 + a * 1.55), -4 + Math.sin(a) * (3 + a * 1.55)); p.stroke(); path(p, [[34, 26], [-34, 26], [-44, 4], [-46, -18]]); path(p, [[-42, 6], [-34, -16]]); },
  hand(p) { path(p, [[-22, 44], [-26, 8], [-42, -12], [-34, -18], [-18, -4], [-18, -38], [-9, -40], [-5, -8], [-1, -45], [8, -44], [8, -8], [17, -38], [25, -35], [20, 2], [32, -14], [38, -8], [18, 44]], true); arc(p, 0, 18, 8); },
};

function drawSign(pen, n) {
  pen.lineWidth = 3.4;
  arc(pen, 0, 0, SIGN_ROUND - 3);
  pen.lineWidth = 3;
  const points = 5 + (n % 6);
  if (n % 3 === 0) path(pen, star(points, 8, 20), true);
  else if (n % 3 === 1) for (let i = 0; i < points; i += 1) { const a = (i / points) * Math.PI * 2 + 0.3; path(pen, [[Math.cos(a) * 6, Math.sin(a) * 6], [Math.cos(a) * 20, Math.sin(a) * 20]]); }
  else for (let i = 0; i < points; i += 1) { const a = (i / points) * Math.PI * 2 + 0.3; arc(pen, Math.cos(a) * 14, Math.sin(a) * 14, 4.6); }
  if (n % 2) arc(pen, 0, 0, 5);
}

/** Red: the pictures. Green: the half signs. One canvas dot to the metre. */
export function printHiddenPlate(secrets) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [WIDE, DEEP];
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#000';
  pen.fillRect(0, 0, WIDE, DEEP);
  pen.globalCompositeOperation = 'lighter';
  pen.lineJoin = pen.lineCap = 'round';
  pen.strokeStyle = '#f00';
  for (const picture of PICTURES) {
    pen.save();
    pen.translate(picture.x, picture.y);
    pen.scale(picture.wide / 100, picture.wide / 100);
    pen.lineWidth = 5;
    DRAWINGS[picture.id](pen);
    pen.restore();
  }
  pen.strokeStyle = '#0f0';
  secrets.filter((s) => s.kind === 'sign').forEach((sign, n) => {
    const across = sign.axis === 0 ? sign.spots[0].y : sign.spots[0].x;
    for (const [crease, side] of [[sign.a, -1], [sign.b, 1]]) {
      pen.save();
      pen.translate(...(sign.axis === 0 ? [crease, across] : [across, crease]));
      const [w, r] = [SIGN_ROUND * 2, SIGN_ROUND];
      pen.beginPath();
      if (sign.axis === 0) pen.rect(side < 0 ? -r : 0, -r, r, w);
      else pen.rect(-r, side < 0 ? -r : 0, w, r);
      pen.clip();
      drawSign(pen, n);
      pen.restore();
    }
  });
  return canvas;
}
