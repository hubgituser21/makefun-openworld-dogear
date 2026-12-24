// Opens the ears: starts the sound when the journey begins and lets feet, folds and air speak each frame.
import { depthAt } from '../land/print-the-country.js';
import { followTheFeet } from './footsteps-for-each-ground.js';
import { tuneUp } from './paper-and-wind-instruments.js';
import { voiceTheFolds } from './the-land-creaks-as-it-stands.js';
import { playTheAir } from './wind-water-and-a-walking-tune.js';

export function listenToTheLand() {
  if (typeof AudioContext === 'undefined') return { hear() {}, hush() {} };
  const instruments = tuneUp();
  const [feet, folds, air] = [followTheFeet(instruments), voiceTheFolds(instruments), playTheAir(instruments)];
  let quiet = false;
  return {
    hear(journey, dt) {
      if (instruments.audio.state === 'suspended' && !quiet) instruments.audio.resume();
      if (quiet) return;
      feet(journey, depthAt(journey.country, journey.walker.x, journey.walker.y, journey.water));
      folds(journey);
      air(journey, dt);
    },
    /** L turns the sound off and on. */
    hush() {
      quiet = !quiet;
      if (quiet) instruments.audio.suspend();
      else instruments.audio.resume();
    },
  };
}
