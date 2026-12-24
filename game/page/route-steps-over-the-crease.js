// A route is worked out on the folded country, but the map on the table still lies open. So the line runs up
// to the fold, stops, and goes on from the other side: the part in between is the part you do not walk.
import { unslide } from '../find/unfold-a-point.js';
import { cssInk } from '../look/paper-palette.js';
import { line } from './clip-seal-flag-and-arrow.js';

/** Walk along a route in short steps, back on the printed map; `null` where it steps over a crease. */
function stepsOf({ route, folds }) {
  const steps = [];
  let last = null;
  route.line.forEach(([u, v], i) => {
    const [pu, pv] = route.line[Math.max(0, i - 1)];
    const many = Math.max(1, Math.ceil(Math.hypot(u - pu, v - pv) / 12));
    for (let k = 1; k <= many; k += 1) {
      const p = [unslide(folds, 0, pu + ((u - pu) * k) / many), unslide(folds, 1, pv + ((v - pv) * k) / many)];
      if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) > 40) steps.push(null);
      steps.push(p);
      last = p;
    }
  });
  return steps;
}

/** `put` takes a printed map point to the paper; the chosen way is red, another one thin and blue. */
export function drawRoute(pen, way, put, dot, chosen = true) {
  const legs = [[]];
  for (const step of stepsOf(way)) {
    if (!step) legs.push([]);
    else {
      const p = put(step[0], step[1]);
      if (p.x === p.x && p.y === p.y) legs.at(-1).push([p.x, p.y]);
    }
  }
  const strokes = chosen ? [['cream', 7.5, []], ['coral', 4.4, [dot * 9, dot * 7]]] : [['cream', 4.4, []], ['navy', 2.2, [dot * 4, dot * 5]]];
  for (const [colour, width, dash] of strokes) {
    pen.strokeStyle = cssInk(colour);
    pen.lineWidth = dot * width;
    pen.setLineDash(dash);
    for (const leg of legs) if (leg.length > 1) line(pen, leg);
  }
  pen.setLineDash([]);
  if (!chosen) return;
  // The two ends that meet when the fold is shut.
  for (let i = 1; i < legs.length; i += 1) {
    for (const [x, y] of [legs[i - 1].at(-1), legs[i][0]].filter(Boolean)) {
      pen.fillStyle = cssInk('cream');
      pen.strokeStyle = cssInk('coral');
      pen.lineWidth = dot * 3;
      pen.beginPath();
      pen.arc(x, y, dot * 5.5, 0, 7);
      pen.fill();
      pen.stroke();
    }
  }
}
