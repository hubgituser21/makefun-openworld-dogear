// One fold, and the whole country answers. Paper wears and tears, mills lose their wind or water, rivers
// stop and their boats lie down, half signs meet, apples roll, neighbours complain and herds find the new road; every moment, in
// this order, and each by its own rule.
import { lookForSecrets } from '../find/a-fold-finds-secrets.js';
import { flowRivers } from './rivers-stop-in-a-fold.js';
import { letBoatsDrift } from './boats-lie-down-on-a-dry-bed.js';
import { turnTheMills } from './mills-need-wind-or-water.js';
import { letHerdsDrift } from '../play/herds-follow-the-new-roads.js';
import { letResidentsWalk, remark } from '../play/residents-remark-on-your-folds.js';
import { rollLooseThings } from './loose-things-roll-to-the-crease.js';
import { wearTheCreases } from './third-fold-tears-paper.js';
import { findTheWay } from '../find/route-over-folded-land.js';
import { entryOf, keepTheLedger, writeFoldDown } from '../play/every-fold-is-written-down.js';
import { tell } from '../play/news-of-the-moment.js';

const LOOK_EVERY = 0.15;

/** What a fold just saved on the way to the landmark in mind, worked out on the chart. */
function metresThisFoldSaves(journey, fold) {
  const { chart, country, folds, water, tears, walker, target } = journey;
  if (!target) return 0;
  const without = { shut: folds.shut.filter((f) => f !== fold), lift: null };
  const long = findTheWay(chart, country, { folds: without, water, tears }, walker, target, { tight: false });
  const short = findTheWay(chart, country, { folds, water, tears }, walker, target, { tight: false });
  return long && short ? Math.max(0, Math.round((long.metres - short.metres) / 10) * 10) : 0;
}

function whenItShuts(journey) {
  const { folds } = journey;
  const fold = folds.shut[folds.shut.length - 1];
  const entry = writeFoldDown(journey, fold);
  entry.saved = metresThisFoldSaves(journey, fold);
  const [gorge] = wearTheCreases(journey, fold);
  if (gorge) {
    tell(journey, 'tear', 'THE THIRD FOLD TEARS THE PAPER', `A GORGE ${Math.round(gorge.to - gorge.from)} M LONG, FOR GOOD. TAPE LEFT: ${journey.tape}`);
    remark(journey, 'tear');
  } else tell(journey, 'fold', entry.saved > 0 ? `${entry.saved} M SAVED` : `${fold.b - fold.a} M TUCKED AWAY`, entry.says.toUpperCase());
  if (entry.hid.people.length > 0) remark(journey, 'hidden', entry.hid.people);
  else if (entry.hid.rivers.length > 0) remark(journey, 'dry');
}

function whenItOpens(journey, fold) {
  const entry = entryOf(journey, fold);
  if (!entry) return;
  entry.open = true;
  if (entry.hid.people.length > 0) remark(journey, 'back', entry.hid.people);
}

/** `happened` is what the fold in hand has just done: standing, shut, open or nothing. */
export function everythingAnswersTheFold(journey, dt, happened, fold) {
  const { country, folds } = journey;
  if (happened === 'standing') remark(journey, 'wall');
  if (happened === 'shut') whenItShuts(journey);
  if (happened === 'open' && fold) whenItOpens(journey, fold);
  flowRivers(journey.water, folds, dt);
  letBoatsDrift(journey, dt);
  journey.looseMoved = rollLooseThings(journey.loose, folds, country.heights, dt);
  turnTheMills(journey, dt);
  letResidentsWalk(journey.residents, journey, dt);
  letHerdsDrift(journey.herds, journey, dt);
  keepTheLedger(journey, dt);
  journey.looked -= dt;
  if (journey.looked > 0) return;
  journey.looked = LOOK_EVERY;
  lookForSecrets(journey);
}
