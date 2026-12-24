// The survey has three days and no lamp. The sun crosses the sheet from east to west, shadows turn with
// it, and when the light goes the day's work is over, wherever you are standing.
import { windOfTheHour } from '../fold/standing-land-stops-the-wind.js';

/** One day of light, from six in the morning to eight in the evening, takes this many seconds. */
export const DAY_SECONDS = 780;
export const DAYS = 3;
export const MORNING = 6.6;
export const DUSK = 20;
export const HOURS_A_SECOND = 14 / DAY_SECONDS;

/** Which way the sun stands at an hour of the day, pointing from the ground to the sun. */
export function sunAt(hour, out = [0, 1, 0]) {
  const day = Math.min(1, Math.max(0, (hour - 5.4) / 15.2));
  const high = 0.2 + 0.62 * Math.sin(day * Math.PI);
  // East, then round by the south, then west; it never stands in the north.
  const round = Math.PI * (0.06 + 0.88 * day);
  out[0] = Math.cos(round) * Math.cos(high);
  out[1] = Math.sin(high);
  out[2] = Math.sin(round) * Math.cos(high);
  return out;
}

export function clockText(hour) {
  const minutes = Math.floor(hour * 60 + 1e-6);
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/** When somebody who sets out now arrives, in the words of the decision box. */
export function arrivalText(journey, seconds) {
  const hour = journey.hour + seconds * HOURS_A_SECOND;
  if (hour > journey.dusk) return 'after dark';
  return hour > journey.dusk - 1.5 ? `at dusk, ${clockText(hour)}` : `at ${clockText(hour)}`;
}

/** Move the sun and the wind on. Returns 'night' at the end of a day and 'over' at the end of the last. */
export function letDaylightRun(journey, dt) {
  journey.hour += dt * HOURS_A_SECOND;
  let turned = null;
  if (journey.hour >= journey.dusk) {
    if (journey.day >= DAYS) {
      journey.hour = journey.dusk;
      turned = 'over';
    } else {
      journey.day += 1;
      journey.hour = MORNING;
      turned = 'night';
    }
  }
  sunAt(journey.hour, journey.sun);
  Object.assign(journey.wind, windOfTheHour(journey.day, journey.hour));
  return turned;
}

/** Light left in the whole survey, in seconds. */
export function lightLeft(journey) {
  return (journey.dusk - journey.hour + (DAYS - journey.day) * (journey.dusk - MORNING)) / HOURS_A_SECOND;
}
