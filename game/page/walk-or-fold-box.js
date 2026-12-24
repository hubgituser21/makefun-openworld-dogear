// The one decision, always in sight: so many metres on foot and when you would get there, or fold, so
// many metres, and what the country would go without. Both sides come from the route finder.
import { kilometres } from '../find/walk-or-fold-route-costs.js';
import { landmarkHere } from '../play/stamps-fill-the-atlas.js';
import { PROBLEMS } from '../play/every-landmark-wants-a-fold.js';
import { arrivalText } from '../play/daylight-runs-out.js';
import { card, write } from './cards-on-the-page.js';

const way = (kind, big, small) => `<div class="way ${kind}"><div class="big">${big}</div><div class="mid">${small}</div></div>`;

/** The two halves of the box for this moment, or '' when there is nothing to decide. */
export function weighInWords(journey) {
  const { plan, folds, walker, target, clips } = journey;
  if (!plan || !target) return '';
  const { lift } = folds;
  if (lift?.doing === 'hold') {
    const [best] = plan.folds;
    const down = plan.walk ? way('', `<kbd>F</kbd>WALK <span class="coral">${kilometres(plan.walk.metres)}</span>`, `let it down, arrive ${arrivalText(journey, plan.walk.seconds)}`) : way('', '<kbd>F</kbd>LET IT DOWN', 'and nothing has changed');
    return down + (best ? way('fold', `<kbd>E</kbd>CLIP IT <span class="coral">${kilometres(best.route.metres)}</span>`, `but ${best.says}`) : way('fold', '<kbd>E</kbd>CLIP IT SHUT', 'gone until you open it'));
  }
  if (lift) return '';
  const here = landmarkHere(journey);
  if (here === target) return way('', `${target.name}: ${PROBLEMS[target.id].asks}`, PROBLEMS[target.id].how);
  const walk = plan.walk ? way('', `${walker.riding ? 'RIDE' : 'WALK'} <span class="coral">${kilometres(plan.walk.metres)}</span>`, `arrive ${arrivalText(journey, plan.walk.seconds)}`) : way('', 'NO WAY ROUND', 'not without a fold');
  const [best] = plan.folds;
  if (!best || (plan.walk && plan.walk.metres - best.route.metres < 60)) return walk;
  const small = folds.shut.length >= clips ? 'but every clip is in use' : `but ${best.says}`;
  return walk + way('fold', `<kbd>F</kbd>FOLD <span class="coral">${kilometres(best.route.metres)}</span>`, small);
}

export function layChoiceBox(page) {
  const box = card(page, 'choice');
  return (journey) => write(box, journey.ending ? '' : weighInWords(journey));
}
