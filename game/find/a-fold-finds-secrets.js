// How a secret is found: by a fold that makes two half signs meet, by standing the land up and reading it,
// by digging where the dog stops, or by walking down into a river that a fold has stopped. Each find says
// what it is worth, and the number is worked out on the spot.
import { isDry } from '../fold/rivers-stop-in-a-fold.js';
import { isOnStandingLand } from '../fold/standing-land-stops-wind.js';
import { foldedDistance } from '../fold/walk-across-the-crease.js';
import { creaseKey } from '../fold/third-fold-tears-paper.js';
import { tell } from '../play/news-of-the-moment.js';
import { findTheWay } from './route-over-folded-land.js';
import { setTheStonesUpright } from './stepping-stones-cross-for-good.js';
import { RIVERS } from '../land/rivers-run-to-the-sea.js';

/** A picture can be read when it stands no higher and no farther to the side than this. */
const READABLE = { high: 560, wide: 300 };
const LONGER_WIRE = 50;
const LAMP_MINUTES = 12;

/** Metres a finished sign saves: the way between its halves before the fold, less the way after it. */
export function metresSaved(journey, secret) {
  const [p, q] = secret.spots;
  const { chart, country, water, tears, folds } = journey;
  const fold = { axis: secret.axis, a: secret.a, b: secret.b, side: 1, clipOn: 0 };
  const before = findTheWay(chart, country, { folds: { shut: folds.shut.filter((f) => f.axis !== fold.axis || f.a > fold.b || f.b < fold.a), lift: null }, water, tears }, p, q);
  const after = foldedDistance({ shut: [fold], lift: null }, p, q);
  return before ? Math.round((before.metres - after) / 10) * 10 : 0;
}

const REWARDS = {
  sign(journey, secret) {
    secret.saves = metresSaved(journey, secret);
    // A finished sign is a printed crease: folding there never wears the paper again.
    for (const at of [secret.a, secret.b]) journey.printedCreases.add(creaseKey(secret.axis, at));
    return [`SAVES ${secret.saves} M`, 'TWO HALF SIGNS MEET. THIS CREASE NEVER WEARS'];
  },
  picture(journey, secret) {
    const near = (other) => Math.min(...other.spots.map((p) => Math.hypot(p.x - secret.picture.x, p.y - secret.picture.y)));
    const shown = journey.secrets.filter((s) => s.kind !== 'picture' && !journey.found.has(s.id) && !journey.hinted.has(s.id)).sort((p, q) => near(p) - near(q)).slice(0, 2);
    for (const s of shown) journey.hinted.add(s.id);
    return [`SHOWS ${shown.length} MORE`, `THE ${secret.picture.id.toUpperCase()} CAN ONLY BE SEEN ON STANDING LAND`];
  },
  buried(journey, secret) {
    if (secret.gives === 'tape') {
      journey.tape += 1;
      return [`TAPE FOR TEAR ${journey.tape}`, 'DOGEAR DUG IT UP'];
    }
    journey.foldReach += LONGER_WIRE;
    return [`FOLDS NOW REACH ${journey.foldReach} M`, 'A LONGER WIRE FOR YOUR CLIPS, SAYS DOGEAR'];
  },
  sunken(journey, secret) {
    if (secret.gives === 'stones') {
      secret.saves = setTheStonesUpright(journey, secret);
      return [`SAVES ${secret.saves} M`, `STEPPING STONES CROSS ${RIVERS[secret.river].name.toUpperCase().replace(/^THE /, '')} FOR GOOD`];
    }
    journey.dusk += LAMP_MINUTES / 60;
    return [`${LAMP_MINUTES} MORE MINUTES OF LIGHT`, 'A LAMP FROM THE BED OF A STOPPED RIVER'];
  },
};

function find(journey, secret) {
  journey.found.set(secret.id, { day: journey.day, hour: journey.hour });
  const [worth, why] = REWARDS[secret.kind](journey, secret);
  secret.worth = worth;
  tell(journey, 'secret', `SECRET ${journey.found.size}/${journey.secrets.length}: ${worth}`, why);
}

/** Look at the country as it lies now; returns the secrets found in this moment. */
export function lookForSecrets(journey) {
  const { folds, walker, dog, water } = journey;
  const found = [];
  for (const secret of journey.secrets) {
    if (journey.found.has(secret.id)) continue;
    const [spot] = secret.spots;
    let here = false;
    if (secret.kind === 'sign') here = folds.shut.some((f) => f.axis === secret.axis) && foldedDistance(folds, secret.spots[0], secret.spots[1]) < 42;
    else if (secret.kind === 'picture') here = isOnStandingLand(folds, spot, READABLE);
    else if (secret.kind === 'buried') here = !walker.riding && foldedDistance(folds, walker, spot) < 9 && foldedDistance(folds, dog, spot) < 16;
    else here = foldedDistance(folds, walker, spot) < 14 && isDry(water, secret.river, secret.run);
    if (!here) continue;
    find(journey, secret);
    found.push(secret);
  }
  return found;
}
