// The state of one journey and how a moment of it passes: the walker, the dog, the folds and the clock.
import { openMap, moveFold, raise, letDown, closeFold, reopen } from '../fold/raise-hold-close.js';
import { stripAhead, whyNotFold } from '../fold/never-fold-where-you-stand.js';
import { placeById } from '../land/places-with-names.js';
import { groundAt } from '../land/print-the-country.js';
import { createWalker, walk } from '../feel/steps-with-weight.js';
import { createDog, runBeside } from '../feel/dog-runs-beside.js';
import { createCamera, frameTheDistance, lookingFrom, slideCamera } from '../feel/camera-frames-the-distance.js';
import { clamp } from '../land/map-sheet.js';

/** One day of light, from six to eight in the evening, takes this many seconds. */
export const DAY_SECONDS = 780;

export function setOut(country, from = 'station') {
  const start = placeById(from);
  const walker = createWalker(start.x, start.y);
  const journey = {
    country,
    time: 0,
    hour: 7.4,
    folds: openMap(),
    clips: 3,
    walker,
    dog: createDog(walker),
    camera: createCamera(),
    holding: 0,
    foldWidth: 400,
    strip: null,
    dryFrom: [1e9, 1e9, 1e9, 1e9],
    word: '',
  };
  walker.height = groundAt(country, journey.folds, walker.x, walker.y);
  journey.dog.height = groundAt(country, journey.folds, journey.dog.x, journey.dog.y);
  return journey;
}

/** The strip the hands would fold right now, looking the way the camera looks. */
export function chooseStrip(journey) {
  return stripAhead(journey.walker, lookingFrom(journey.camera), journey.foldWidth);
}

export function pinchTheMap(journey) {
  const { folds, walker } = journey;
  if (folds.lift) {
    letDown(folds);
    return;
  }
  const strip = chooseStrip(journey);
  const refusal = whyNotFold(folds, strip, walker, journey.clips);
  journey.word = refusal ?? '';
  if (!refusal) raise(folds, strip, walker);
}

export function clipTheFold(journey) {
  if (journey.folds.lift?.doing === 'hold') closeFold(journey.folds);
}

export function openLastFold(journey) {
  const { folds } = journey;
  if (folds.lift || folds.shut.length === 0) return;
  slideCamera(journey.camera, reopen(folds, folds.shut.length - 1, journey.walker));
}

/** Let `dt` seconds pass. */
export function passTime(journey, dt, { wish = { x: 0, z: 0 }, running = false } = {}) {
  const { country, folds, walker, dog, camera } = journey;
  journey.time += dt;
  journey.hour = Math.min(20, journey.hour + (dt * 14) / DAY_SECONDS);
  moveFold(folds, dt);
  walk(walker, wish, running, dt, country, folds, journey.dryFrom);
  runBeside(dog, walker, dt, country, folds);
  journey.holding = clamp(journey.holding + (folds.lift ? 2.4 : -2.4) * dt, 0, 1);
  frameTheDistance(camera, walker, dt, country, folds);
}
