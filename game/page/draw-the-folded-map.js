// The map on paper, folded exactly as the land is: shut strips are gone, their edges touch, and the part
// that is standing up is drawn tilted, by the same slideShut the world itself uses.
import { FOLDS_TO_TEAR } from '../fold/third-fold-tears-the-paper.js';
import { DEEP, WIDE } from '../land/map-sheet.js';
import { LANDMARKS } from '../land/24-landmarks-9-towns.js';
import { cssInk } from '../look/paper-palette.js';
import { drawClipOn, drawFlag, drawSeal, drawWalker, line } from './clip-seal-flag-and-arrow.js';
import { foldOnPaper, pinchOf } from './fold-on-paper.js';
import { drawRoute } from './route-steps-over-the-crease.js';

/** The pieces of one axis that are still in sight: [from, to]. */
function pieces(folds, axis, end, pinched) {
  const cuts = folds.shut.filter((f) => f.axis === axis).sort((p, q) => p.a - q.a);
  const out = [];
  let from = 0;
  for (const cut of cuts) {
    out.push([from, cut.a]);
    from = cut.b;
  }
  out.push([from, end]);
  const { lift } = folds;
  const split = (at) => out.flatMap(([a, b]) => {
    const marks = [a, ...at.filter((t) => t > a && t < b), b];
    return marks.slice(1).map((t, i) => [marks[i], t]);
  });
  if (pinched?.axis === axis) return split([pinched.a, (pinched.a + pinched.b) / 2, pinched.b]);
  if (!lift || lift.axis !== axis) return out;
  const near = lift.side > 0 ? lift.a : lift.b;
  const far = lift.side > 0 ? lift.b : lift.a;
  return split([near, ...(lift.tuck > 0.02 ? [far] : [])].sort((p, q) => p - q));
}

/** Lay one piece of the printed sheet where the fold has put it, shaded by the way it leans. */
function layPiece(pen, pocket, [x0, x1], [y0, y1], put, { folds, pinched }) {
  const p = put(x0 + 0.01, y0 + 0.01);
  const [e, s] = [put(x1 - 0.01, y0 + 0.01), put(x0 + 0.01, y1 - 0.01)];
  const [w, h] = [x1 - x0, y1 - y0];
  if (!(Math.hypot(e.x - p.x, e.y - p.y) > 0.5 && Math.hypot(s.x - p.x, s.y - p.y) > 0.5)) return;
  pen.save();
  pen.transform((e.x - p.x) / w, (e.y - p.y) / w, (s.x - p.x) / h, (s.y - p.y) / h, p.x, p.y);
  pen.drawImage(pocket, x0, y0, w, h, 0, 0, w + 0.9, h + 0.9);
  const { lift } = folds;
  if (lift && p.up && put(x1 - 0.01, y1 - 0.01).up) {
    // The standing part catches the light and throws a shade over the crease.
    const far = lift.side > 0;
    const shade = lift.axis === 0 ? pen.createLinearGradient(far ? 0 : w, 0, far ? w : 0, 0) : pen.createLinearGradient(0, far ? 0 : h, 0, far ? h : 0);
    shade.addColorStop(0, `rgba(28,42,80,${0.42 * lift.angle})`);
    shade.addColorStop(0.35, `rgba(28,42,80,${0.06 * lift.angle})`);
    shade.addColorStop(1, `rgba(255,255,255,${0.26 * lift.angle})`);
    pen.fillStyle = shade;
    pen.fillRect(0, 0, w, h);
  }
  if (pinched) {
    const from = pinched.axis === 0 ? x0 : y0;
    const inside = from >= pinched.a && from < pinched.b;
    const dark = inside && from >= (pinched.a + pinched.b) / 2 - 1;
    if (inside) pen.fillStyle = dark ? 'rgba(28,42,80,.5)' : 'rgba(255,255,255,.3)';
    else if (from === pinched.b) {
      // The ridge throws its shadow over the land on the far side.
      const cast = pinched.axis === 0 ? pen.createLinearGradient(0, 0, 150, 0) : pen.createLinearGradient(0, 0, 0, 150);
      cast.addColorStop(0, 'rgba(28,42,80,.42)');
      cast.addColorStop(1, 'rgba(28,42,80,0)');
      pen.fillStyle = cast;
    }
    if (inside || from === pinched.b) pen.fillRect(0, 0, w, h);
  }
  pen.restore();
}

/**
 * Draw the folded sheet. The pen must be scaled so that one unit is one map metre; `dot` is the size of a
 * screen dot in map metres, so lines and marks keep their weight on the little map and the big one.
 * `strip` is a fold being thought about; `pinch` (0 to 1) is how far it is pinched up already.
 */
export function drawFoldedMap(pen, journey, pocket, { dot = 1, marks = 1, strip = null, route = null, others = [], pinch = 0 } = {}) {
  const { folds } = journey;
  const ridge = pinchOf(folds, strip, pinch);
  const pinched = ridge && strip;
  const put = (x, y) => foldOnPaper(folds, x, y, ridge);
  const down = pieces(folds, 1, DEEP, pinched);
  for (const wide of pieces(folds, 0, WIDE, pinched)) for (const deep of down) layPiece(pen, pocket, wide, deep, put, { folds, pinched });
  const at = (x, y) => {
    const p = put(x, y);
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
    if (p && q && !pinched) {
      pen.fillStyle = 'rgba(28,42,80,.34)';
      pen.fillRect(p.x, p.y, q.x - p.x, q.y - p.y);
    }
    pen.strokeStyle = cssInk('coral');
    pen.lineWidth = dot * 4;
    for (const t of [strip.a, strip.b]) crease(strip.axis, t, 0, strip.axis === 0 ? DEEP : WIDE);
  }
  for (const fold of [...folds.shut, folds.lift].filter(Boolean)) drawClipOn(pen, fold, folds, dot * marks);
  for (const other of others) drawRoute(pen, other, put, dot * marks, false);
  if (route) drawRoute(pen, route, put, dot * marks);
  for (const mark of LANDMARKS) {
    const p = journey.stamps.has(mark.id) ? at(mark.x, mark.y) : null;
    if (p) drawSeal(pen, p.x, p.y, Math.max(26, dot * 7 * marks));
  }
  for (const secret of journey.secrets) {
    const known = journey.found.has(secret.id);
    if (secret.kind === 'picture' || !(known || journey.hinted.has(secret.id))) continue;
    for (const spot of secret.spots) {
      const p = at(spot.x, spot.y);
      if (p) drawFlag(pen, p, dot * marks, known);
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
