// What turns, turns for a reason. The Quillmill needs wind, the Bucket Mill needs the Long Stitch, and the
// winch needs both ends of its cable: take the reason away with a fold and the wheel runs down and stops.
import { placeById } from '../land/24-landmarks-9-towns.js';
import { isDryBeside } from './rivers-stop-in-a-fold.js';
import { windAt } from './standing-land-stops-the-wind.js';
import { isTuckedAway } from './what-the-fold-hides.js';

/** For each wheel: how fast it wants to turn right now, in radians a second. */
const DRIVES = {
  quillmill: (journey, mark) => 1.5 * Math.max(0, windAt(journey, mark) - 0.14),
  bucketmill: (journey, mark) => (isDryBeside(journey.water, 0, mark) ? 0 : 0.42),
  skywinch: (journey) => (isTuckedAway(journey.folds, placeById('needles').x, placeById('needles').y) ? 0 : 0.14),
};
const RUNS_DOWN = 0.7;

export function setTheMills() {
  return Object.fromEntries(Object.keys(DRIVES).map((id) => [id, { angle: 0, speed: 0 }]));
}

export function turnTheMills(journey, dt) {
  for (const [id, drive] of Object.entries(DRIVES)) {
    const mill = journey.mills[id];
    mill.speed += (drive(journey, placeById(id)) - mill.speed) * Math.min(1, dt * RUNS_DOWN);
    mill.angle += mill.speed * dt;
  }
}
