// The small marks on the paper map: the clip that bites a crease, the seal of a stamped landmark, the
// flag of a secret and the arrow that is you.
import { DEEP, WIDE } from '../land/3-km-by-2-km.js';
import { cssInk } from '../look/paper-palette.js';
import { foldOnPaper } from './fold-on-paper.js';

export const line = (pen, points) => {
  pen.beginPath();
  points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
  pen.stroke();
};

export function drawClipOn(pen, fold, folds, dot) {
  const edge = fold.side > 0 ? fold.a : fold.b;
  const p = fold.axis === 0 ? foldOnPaper(folds, edge, fold.clipOn) : foldOnPaper(folds, fold.clipOn, edge);
  if (Number.isNaN(p.x + p.y)) return;
  pen.strokeStyle = cssInk('coral');
  pen.lineWidth = dot * 3;
  if (fold.axis === 0) line(pen, [[p.x, 0], [p.x, DEEP]]);
  else line(pen, [[0, p.y], [WIDE, p.y]]);
  pen.save();
  pen.translate(p.x, p.y);
  if (fold.axis === 0) pen.rotate(Math.PI / 2);
  pen.scale(dot, dot);
  for (const [colour, width] of [['cream', 7], ['coral', 3.6]]) {
    pen.strokeStyle = cssInk(colour);
    pen.lineWidth = width;
    pen.beginPath();
    pen.moveTo(-5, 4);
    pen.lineTo(-5, -9);
    pen.arc(0, -9, 5, Math.PI, 0);
    pen.lineTo(5, 9);
    pen.arc(-2, 9, 7, 0, Math.PI);
    pen.lineTo(-9, -13);
    pen.arc(0, -13, 9, Math.PI, 0);
    pen.lineTo(9, 3);
    pen.stroke();
  }
  pen.restore();
}

export function drawSeal(pen, x, y, r) {
  pen.fillStyle = cssInk('coral');
  pen.beginPath();
  pen.arc(x, y, r, 0, 7);
  pen.fill();
  pen.strokeStyle = cssInk('cream');
  pen.lineWidth = r * 0.12;
  pen.beginPath();
  pen.arc(x, y, r * 0.8, 0, 7);
  pen.stroke();
  pen.lineWidth = r * 0.24;
  line(pen, [[x - r * 0.4, y + r * 0.02], [x - r * 0.1, y + r * 0.34], [x + r * 0.42, y - r * 0.32]]);
}

export function drawWalker(pen, p, yaw, dot) {
  pen.save();
  pen.translate(p.x, p.y);
  pen.rotate(Math.PI - yaw);
  pen.scale(dot, dot);
  pen.fillStyle = cssInk('navy');
  pen.strokeStyle = cssInk('cream');
  pen.lineWidth = 3;
  pen.beginPath();
  pen.moveTo(0, -13);
  pen.lineTo(9, 9);
  pen.lineTo(0, 4);
  pen.lineTo(-9, 9);
  pen.closePath();
  pen.stroke();
  pen.fill();
  pen.restore();
}

export function drawFlag(pen, p, dot, found) {
  const r = dot * 4.6;
  pen.fillStyle = cssInk(found ? 'coral' : 'marigold');
  pen.strokeStyle = cssInk('navy');
  pen.lineWidth = dot * 1.2;
  pen.beginPath();
  pen.moveTo(p.x, p.y - r * 2.4);
  pen.lineTo(p.x + r * 1.7, p.y - r * 1.6);
  pen.lineTo(p.x, p.y - r * 0.8);
  pen.closePath();
  pen.fill();
  pen.stroke();
  line(pen, [[p.x, p.y], [p.x, p.y - r * 2.4]]);
}
