// Which key asks for what. F raises the land or lets it down, E clips it shut, R opens a fold, G the
// wheel, M the map; everything else is feet.
import { WIDEST, NARROWEST } from '../fold/never-fold-where-you-stand.js';
import { CREASE_EVERY, clamp } from '../land/3-km-by-2-km.js';
import { handInTheAtlas } from './endings-from-what-stays-folded.js';
import { chooseStrip, clipTheFold, mountOrDismount, openFold, pinchTheMap, useTheFreeHand } from './three-day-survey.js';

/** F folds what is planned on the map; with no plan, the best route's strip; failing that, straight ahead. */
export function stripToFold(journey) {
  if (journey.planned || journey.widthChosen) return chooseStrip(journey);
  const [best] = journey.plan?.folds ?? [];
  const useful = best && journey.plan.walk && journey.plan.walk.metres - best.route.metres >= 60;
  return useful && !journey.atLandmark ? best.strip : chooseStrip(journey);
}

export function obeyTheHands(journey, hands, seen, bigMap) {
  for (const code of seen.pressed) {
    if (code === 'KeyN' && journey.ending) location.reload();
    if (code === 'KeyM' || code === 'Tab') {
      if (bigMap.isOpen()) bigMap.close();
      else bigMap.open(journey);
    }
    if (bigMap.isOpen()) {
      if (/^Digit[1-3]$/.test(code)) bigMap.choose(Number(code[5]) - 1);
      if (code === 'Escape') bigMap.close();
      if (code !== 'KeyF') continue;
      bigMap.close();
    }
    if (code === 'KeyF') pinchTheMap(journey, stripToFold(journey));
    if (code === 'KeyE') clipTheFold(journey);
    if (code === 'KeyR') openFold(journey);
    if (code === 'KeyG') mountOrDismount(journey);
    if (code === 'KeyH') handInTheAtlas(journey);
    if (code === 'Space') useTheFreeHand(journey);
  }
  if (seen.wheel !== 0 && !bigMap.isOpen()) {
    journey.foldWidth = clamp(journey.foldWidth - seen.wheel * CREASE_EVERY, NARROWEST, Math.min(WIDEST, journey.foldReach));
    journey.widthChosen = true;
  }
  journey.strip = (hands.held('KeyQ') || journey.widthChosen) && !journey.folds.lift && !journey.planned ? chooseStrip(journey) : null;
  if (journey.folds.lift) journey.widthChosen = false;
}
