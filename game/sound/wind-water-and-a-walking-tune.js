// The air of the place. The wind drops in the lee of standing land, a river grows louder as you near it
// and falls silent when a fold stops it, and a slow tune changes its scale with the country underfoot.
import { slideShut } from '../fold/fold-the-map-fold-the-land.js';
import { isDry } from '../fold/rivers-stop-in-a-fold.js';
import { windAt } from '../fold/standing-land-stops-the-wind.js';
import { REGIONS, regionIndexAt } from '../land/six-regions.js';
import { RIVERS } from '../land/rivers-run-to-the-sea.js';

/** A scale for each country, as steps above its own low note. */
const TUNES = {
  downs: { low: 196, steps: [0, 2, 4, 7, 9, 12, 14, 16] },
  wood: { low: 174.6, steps: [0, 2, 3, 7, 9, 12, 14, 15] },
  fells: { low: 220, steps: [0, 2, 7, 9, 12, 14, 19, 21] },
  canyons: { low: 164.8, steps: [0, 1, 4, 5, 7, 12, 13, 16] },
  bleedwater: { low: 185, steps: [0, 3, 5, 7, 10, 12, 15, 17] },
  flats: { low: 207.7, steps: [0, 4, 7, 11, 12, 16, 19, 23] },
};
const BAR = [0, 2, 4, 2, 5, 4, 7, 4, 3, 5, 2, 4, 1, 3, 2, 0];
const BEAT = 0.42;

function nearestWater({ folds, walker, water }) {
  const [x, z] = [slideShut(folds, 0, walker.x), slideShut(folds, 1, walker.y)];
  let near = 400;
  RIVERS.forEach((river, id) => {
    for (let i = 0; i < river.line.length; i += 4) {
      const p = river.line[i];
      if (isDry(water, id, p.run)) continue;
      const away = Math.hypot(slideShut(folds, 0, p.x) - x, slideShut(folds, 1, p.y) - z);
      if (away < near) near = away;
    }
  });
  return near;
}

export function playTheAir({ audio, note, drone }) {
  const wind = drone({ frequency: 420, wide: 0.8 });
  const river = drone({ frequency: 1100, wide: 0.5 });
  let next = audio.currentTime + 1;
  let step = 0;
  let listened = 0;
  let water = 400;
  return (journey, dt) => {
    const force = windAt(journey, journey.walker);
    wind(0.015 + 0.12 * force * force, 260 + 620 * force);
    listened -= dt;
    if (listened <= 0) {
      listened = 0.35;
      water = nearestWater(journey);
    }
    river(0.1 * Math.max(0, 1 - water / 190) ** 2, 900 + 500 * Math.max(0, 1 - water / 60));
    if (audio.currentTime < next - 0.1) return;
    const { low, steps } = TUNES[REGIONS[regionIndexAt(journey.walker.x, journey.walker.y)].id];
    const at = Math.max(0, next - audio.currentTime);
    const pitch = low * 2 ** (steps[BAR[step % BAR.length] % steps.length] / 12);
    // While the land stands there is only the low note, held.
    if (journey.folds.lift) {
      if (step % 4 === 0) note({ pitch: low / 2, seconds: 1.6, level: 0.06, wave: 'sine', at });
    } else {
      if (step % 8 !== 7) note({ pitch, seconds: 0.9, level: step % 4 === 0 ? 0.05 : 0.032, at });
      if (step % 8 === 0) note({ pitch: low / 2, seconds: 2.4, level: 0.05, wave: 'sine', at });
      if (step % 16 === 10) note({ pitch: pitch * 2, seconds: 1.3, level: 0.016, at: at + BEAT / 2 });
    }
    step += 1;
    next = Math.max(next, audio.currentTime) + (step % 2 ? BEAT * 1.08 : BEAT * 0.92);
  };
}
