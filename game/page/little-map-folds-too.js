// The map in the corner. When the land stands up or closes, this one does the same in the same moment,
// and it always shows as much country as is left between you and the edges.
import { DAYS, clockText } from '../play/daylight-runs-out.js';
import { DEEP, WIDE } from '../land/3-km-by-2-km.js';
import { routeInMind } from '../look/red-dashes-to-the-next-landmark.js';
import { card, freshCanvas, write } from './cards-on-the-page.js';
import { drawFoldedMap } from './draw-the-folded-map.js';

const EVERY = 0.12;

export function layLittleMap(page, pocket) {
  const box = card(page, 'little-map', '<canvas></canvas><div class="clock"></div>');
  const [canvas, clock] = box.children;
  let since = 1;
  return (journey, dt, now = false) => {
    since += dt;
    write(clock, `<span>DAY ${journey.day} OF ${DAYS}</span><span>${clockText(journey.hour)}</span>`);
    if (since < EVERY && !now && !journey.folds.lift) return;
    since = 0;
    const { pen, w, h } = freshCanvas(canvas);
    pen.fillStyle = '#8fd0c4';
    pen.fillRect(0, 0, w, h);
    const scale = Math.min(w / WIDE, h / DEEP);
    const gone = [0, 1].map((axis) => journey.folds.shut.filter((f) => f.axis === axis && f.side > 0).reduce((sum, f) => sum + f.b - f.a, 0));
    const slid = [0, 1].map((axis) => journey.folds.shut.filter((f) => f.axis === axis && f.side < 0).reduce((sum, f) => sum + f.b - f.a, 0));
    pen.setTransform(scale, 0, 0, scale, (w - (WIDE + slid[0] - gone[0]) * scale) / 2, (h - (DEEP + slid[1] - gone[1]) * scale) / 2);
    drawFoldedMap(pen, journey, pocket, { dot: (w / canvas.clientWidth) / scale, marks: 1, strip: journey.strip ?? journey.planned, route: routeInMind(journey) });
  };
}
