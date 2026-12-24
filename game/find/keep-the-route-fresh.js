// Works the routes out again while you walk, one route to a frame, and starts over when you, the goal or
// the folds have moved. The numbers on the card are never older than a second or two.
import { weighTheRoutes } from './walk-or-fold-route-costs.js';

const EVERY = 1.1;
const MOVED = 12;

const seenFrom = ({ walker, target, folds, planned, stamps, tears }) => ({ x: walker.x, y: walker.y, what: `${target?.id}|${walker.riding}|${folds.shut.map((f) => `${f.axis}${f.a}${f.b}`)}|${folds.lift ? `${folds.lift.a}${folds.lift.b}${folds.lift.doing === 'lower'}` : ''}|${planned?.a}${planned?.b}${planned?.axis}|${stamps.size}|${tears.length}` });

export function keepTheRouteFresh(journey, dt) {
  const { target } = journey;
  journey.planAge = (journey.planAge ?? 0) + dt;
  if (!target) {
    journey.plan = null;
    return;
  }
  if (!journey.weighing) {
    const now = seenFrom(journey);
    const last = journey.plannedFrom;
    const same = last && last.what === now.what && Math.hypot(last.x - now.x, last.y - now.y) < MOVED;
    if (same || (last && last.what === now.what && journey.planAge < EVERY)) return;
    journey.plannedFrom = now;
    journey.planAge = 0;
    journey.weighing = weighTheRoutes(journey, target);
  }
  const { value, done } = journey.weighing.next();
  if (done) {
    journey.plan = value;
    journey.weighing = null;
  } else if (!journey.plan || journey.plan.goal !== target) journey.plan = value;
}

export function planAtOnce(journey) {
  journey.weighing = null;
  journey.plannedFrom = null;
  do keepTheRouteFresh(journey, 1);
  while (journey.weighing);
}
