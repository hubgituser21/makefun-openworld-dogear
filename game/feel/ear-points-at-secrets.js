// Dogear's folded ear is the only compass for secrets. It swings to the nearest one you have not found,
// over folds and all, twitches faster the closer it is, and flattens beside a crease about to tear.
import { slideShut } from '../fold/fold-the-map-fold-the-land.js';
import { creaseAboutToTear } from '../fold/third-fold-tears-the-paper.js';

const LOOK_EVERY = 0.3;

/** The nearest unfound secret as { secret, dx, dz, away } in folded metres. */
export function nearestSecret(journey, from) {
  const { folds, secrets, found } = journey;
  const [x, z] = [slideShut(folds, 0, from.x), slideShut(folds, 1, from.y)];
  let best = null;
  for (const secret of secrets) {
    if (found.has(secret.id)) continue;
    for (const spot of secret.spots) {
      const [dx, dz] = [slideShut(folds, 0, spot.x) - x, slideShut(folds, 1, spot.y) - z];
      const away = Math.hypot(dx, dz);
      if (away < (best ? best.away : Infinity)) best = { secret, dx, dz, away };
    }
  }
  return best;
}

export function pointTheEar(dog, journey, dt) {
  dog.sniff = (dog.sniff ?? 0) - dt;
  if (dog.sniff <= 0) {
    dog.sniff = LOOK_EVERY;
    dog.nose = nearestSecret(journey, dog);
    dog.afraid = creaseAboutToTear(journey, dog.x, dog.y);
  }
  const near = dog.nose;
  const twitch = near ? Math.max(0, 1 - near.away / 260) * 0.22 * Math.sin(journey.time * 17) : 0;
  const goal = dog.afraid ? Math.PI : near ? Math.atan2(near.dx, near.dz) - dog.yaw + twitch : 0;
  dog.ear += Math.atan2(Math.sin(goal - dog.ear), Math.cos(goal - dog.ear)) * Math.min(1, 7 * dt);
}
