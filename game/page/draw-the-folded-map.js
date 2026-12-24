// The map on paper, folded exactly as the land is: shut strips are gone, their edges touch, and the part
// that is standing up is drawn tilted, by the same slideShut the world itself uses.
import { STAND_ANGLE, slideShut } from '../fold/fold-the-map-fold-the-land.js';
import { FOLDS_TO_TEAR } from '../fold/third-fold-tears-the-paper.js';
import { unslide } from '../find/unfold-a-point.js';
import { DEEP, WIDE } from '../land/map-sheet.js';
import { LANDMARKS } from '../land/places-with-names.js';
import { cssInk } from '../look/paper-palette.js';

/** Where a map point goes on the folded sheet, in map metres; `up` is true on the tilted part. */
export function foldOnPaper(folds, x, y) {
  const at = [slideShut(folds, 0, x), slideShut(folds, 1, y)];
  const { lift } = folds;
  let up = false;
  if (lift) {
    const beyond = (at[lift.axis] - lift.near) * lift.side;
    if (beyond > 0) {
      const tucked = Math.min(beyond, lift.width * lift.tuck);
      at[lift.axis] = lift.near + lift.side * (beyond - tucked) * Math.cos(lift.angle * STAND_ANGLE * 1.05);
      up = true;
    }
  }
  return { x: at[0], y: at[1], up };
}

/** The map point under a spot on the folded sheet, for a pointer. */
export function paperToMap(folds, u, v) {
  const at = [u, v];
  const { lift } = folds;
  if (lift) {
    const beyond = (at[lift.axis] - lift.near) * lift.side;
    if (beyond > 0) at[lift.axis] = lift.near + (lift.side * beyond) / Math.cos(lift.angle * STAND_ANGLE * 1.05) + lift.side * lift.width * lift.tuck;
  }
  return { x: unslide(folds, 0, at[0]), y: unslide(folds, 1, at[1]) };
}

/** The pieces of one axis that are still in sight: [from, to]. */
function pieces(folds, axis, end) {
  const cuts = folds.shut.filter((f) => f.axis === axis).sort((p, q) => p.a - q.a);
  const out = [];
  let from = 0;
  for (const cut of cuts) {
    out.push([from, cut.a]);
    from = cut.b;
  }
  out.push([from, end]);
  const { lift } = folds;
  if (!lift || lift.axis !== axis) return out;
  const near = lift.side > 0 ? lift.a : lift.b;
  const far = lift.side > 0 ? lift.b : lift.a;
  const at = [near, ...(lift.tuck > 0.02 ? [far] : [])].sort((p, q) => p - q);
  return out.flatMap(([a, b]) => {
    const marks = [a, ...at.filter((t) => t > a && t < b), b];
    return marks.slice(1).map((t, i) => [marks[i], t]);
  });
}

const line = (pen, points) => {
  pen.beginPath();
  points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
  pen.stroke();
};

/**
 * Draw the folded sheet. The pen must be scaled so that one unit is one map metre; `dot` is the size of a
 * screen dot in map metres, so lines and marks keep their weight on the little map and the big one.
 */
export function drawFoldedMap(pen, journey, pocket, { dot = 1, marks = 1, strip = null, route = null } = {}) {
  const { folds } = journey;
  const [across, down] = [pieces(folds, 0, WIDE), pieces(folds, 1, DEEP)];
  for (const [y0, y1] of down) {
    for (const [x0, x1] of across) {
      const p = foldOnPaper(folds, x0 + 0.01, y0 + 0.01);
      const q = foldOnPaper(folds, x1 - 0.01, y1 - 0.01);
      const [w, h] = [q.x - p.x, q.y - p.y];
      if (!(w > 0.5 && h > 0.5)) continue;
      pen.drawImage(pocket, x0, y0, x1 - x0, y1 - y0, p.x, p.y, w + 0.6, h + 0.6);
      if (p.up && q.up) {
        // The standing part catches the light and throws a shade over the crease.
        const { lift } = folds;
        const far = lift.side > 0;
        const shade = lift.axis === 0 ? pen.createLinearGradient(far ? p.x : q.x, 0, far ? q.x : p.x, 0) : pen.createLinearGradient(0, far ? p.y : q.y, 0, far ? q.y : p.y);
        shade.addColorStop(0, `rgba(28,42,80,${0.42 * lift.angle})`);
        shade.addColorStop(0.35, `rgba(28,42,80,${0.06 * lift.angle})`);
        shade.addColorStop(1, `rgba(255,255,255,${0.26 * lift.angle})`);
        pen.fillStyle = shade;
        pen.fillRect(p.x, p.y, w, h);
      }
    }
  }
  const at = (x, y) => {
    const p = foldOnPaper(folds, x, y);
    return Number.isNaN(p.x + p.y) ? null : p;
  };
  const crease = (axis, t, from, to) => {
    const [p, q] = axis === 0 ? [at(t, from), at(t, to)] : [at(from, t), at(to, t)];
    if (p && q) line(pen, [[p.x, p.y], [q.x, q.y]]);
  };
  pen.lineCap = pen.lineJoin = 'round';
  for (const [key, worn] of journey.wear) {
    const [axis, t] = key.split(':').map(Number);
    pen.strokeStyle = 'rgba(255,255,255,.85)';
    pen.lineWidth = dot * (worn >= FOLDS_TO_TEAR - 1 ? 3 : 1.4);
    pen.setLineDash(worn >= FOLDS_TO_TEAR - 1 ? [dot * 9, dot * 5] : []);
    crease(axis, t, 40, (axis === 0 ? DEEP : WIDE) - 40);
  }
  pen.setLineDash([]);
  for (const tear of journey.tears) {
    pen.strokeStyle = cssInk('navy');
    pen.lineWidth = Math.max(14, dot * 4);
    crease(tear.axis, tear.at, tear.from + 20, tear.to - 20);
  }
  if (strip) {
    const [p, q] = strip.axis === 0 ? [at(strip.a, 0), at(strip.b, DEEP)] : [at(0, strip.a), at(WIDE, strip.b)];
    if (p && q) {
      pen.fillStyle = 'rgba(28,42,80,.34)';
      pen.fillRect(p.x, p.y, q.x - p.x, q.y - p.y);
    }
    pen.strokeStyle = cssInk('coral');
    pen.lineWidth = dot * 4;
    for (const t of [strip.a, strip.b]) crease(strip.axis, t, 0, strip.axis === 0 ? DEEP : WIDE);
  }
  for (const fold of [...folds.shut, folds.lift].filter(Boolean)) drawClipOn(pen, fold, folds, dot * marks);
  if (route) drawRoute(pen, route, dot * marks);
  for (const mark of LANDMARKS) {
    const p = journey.stamps.has(mark.id) ? at(mark.x, mark.y) : null;
    if (p) drawSeal(pen, p.x, p.y, Math.max(26, dot * 7 * marks));
  }
  for (const secret of journey.secrets) {
    const known = journey.found.has(secret.id);
    if (secret.kind === 'picture' || !(known || journey.hinted.has(secret.id))) continue;
    for (const spot of secret.spots) {
      const p = at(spot.x, spot.y);
      if (!p) continue;
      pen.fillStyle = cssInk(known ? 'coral' : 'marigold');
      pen.strokeStyle = cssInk('navy');
      pen.lineWidth = dot * 1.2;
      const r = dot * 4.6 * marks;
      pen.beginPath();
      pen.moveTo(p.x, p.y - r * 2.4);
      pen.lineTo(p.x + r * 1.7, p.y - r * 1.6);
      pen.lineTo(p.x, p.y - r * 0.8);
      pen.closePath();
      pen.fill();
      pen.stroke();
      line(pen, [[p.x, p.y], [p.x, p.y - r * 2.4]]);
    }
  }
  const goal = journey.target && at(journey.target.x, journey.target.y);
  if (goal) {
    pen.strokeStyle = cssInk('coral');
    pen.lineWidth = dot * 3.2 * marks;
    pen.beginPath();
    pen.arc(goal.x, goal.y, Math.max(40, dot * 11 * marks), 0, 7);
    pen.stroke();
  }
  const here = at(journey.walker.x, journey.walker.y);
  if (here) drawWalker(pen, here, journey.walker.yaw, dot * marks);
  return at;
}

function drawRoute(pen, { route, folds }, dot) {
  const points = route.line.map(([u, v]) => foldOnPaper(folds, unslide(folds, 0, u), unslide(folds, 1, v)));
  for (const [colour, width, dash] of [['cream', 6.5, []], ['coral', 3.6, [dot * 8, dot * 6]]]) {
    pen.strokeStyle = cssInk(colour);
    pen.lineWidth = dot * width;
    pen.setLineDash(dash);
    line(pen, points.filter((p) => p.x === p.x).map((p) => [p.x, p.y]));
  }
  pen.setLineDash([]);
}

function drawClipOn(pen, fold, folds, dot) {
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

function drawWalker(pen, p, yaw, dot) {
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
