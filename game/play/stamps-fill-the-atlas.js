// The atlas has 24 empty circles. A stamp goes in when you stand at a landmark whose problem is answered;
// every few stamps the Survey sends another clip, so more of the country can be held at once.
import { LANDMARKS } from '../land/24-landmarks-9-towns.js';
import { PROBLEMS, isAtLandmark } from './every-landmark-wants-a-fold.js';
import { tell } from './news-of-the-moment.js';

export const ALL_STAMPS = LANDMARKS.length;
/** Stamps needed for the second and the third clip. */
export const CLIPS_AT = [0, 3, 8];

export const clipsFor = (stamps) => CLIPS_AT.filter((need) => stamps >= need).length;

/** The landmark the walker is standing at, stamped or not. */
export function landmarkHere(journey) {
  return LANDMARKS.find((mark) => isAtLandmark(journey, mark)) ?? null;
}

/** Press the stamp if everything is right; returns the landmark that was stamped in this moment. */
export function pressTheStamp(journey) {
  for (const mark of LANDMARKS) {
    if (journey.stamps.has(mark.id) || !isAtLandmark(journey, mark)) continue;
    const problem = PROBLEMS[mark.id];
    if (!problem.met(journey, mark)) continue;
    problem.takes?.(journey);
    const folds = journey.foldsMade;
    journey.stamps.set(mark.id, { day: journey.day, hour: journey.hour, folds });
    const clips = clipsFor(journey.stamps.size);
    tell(journey, 'stamp', `STAMP ${journey.stamps.size}/${ALL_STAMPS}: ${mark.name}`, clips > journey.clips ? `${problem.done}. THE SURVEY SENDS CLIP NUMBER ${clips}` : problem.done);
    journey.clips = clips;
    return mark;
  }
  return null;
}

/** The nearest landmark without a stamp, as the folded crow flies. */
export function nextLandmark(journey, distance) {
  let best = null;
  for (const mark of LANDMARKS) {
    if (journey.stamps.has(mark.id)) continue;
    const away = distance(mark) + (PROBLEMS[mark.id].ready?.(journey) === false ? 5000 : 0);
    if (away < (best ? best.away : Infinity)) best = { mark, away };
  }
  return best?.mark ?? null;
}
