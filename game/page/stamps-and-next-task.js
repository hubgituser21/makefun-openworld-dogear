// How full the atlas is, and what the next landmark wants before it will be stamped.
import { ALL_STAMPS } from '../play/stamps-fill-the-atlas.js';
import { PROBLEMS } from '../play/every-landmark-wants-a-fold.js';
import { PAR_FOLDS } from '../play/three-day-survey.js';
import { card, write } from './cards-on-the-page.js';

export function layStampCard(page) {
  const box = card(page, 'stamps');
  return (journey) => {
    const { stamps, target, folds, clips, foldsMade } = journey;
    const next = target ? `<div class="mid coral">${target.name}</div><div class="mid">${PROBLEMS[target.id].asks}</div>` : '<div class="mid coral">THE ATLAS IS FULL</div><div class="mid"><kbd>H</kbd>HAND IT IN</div>';
    write(box, `<div class="big">STAMPS ${stamps.size}/${ALL_STAMPS}</div>${next}<div class="mid teal">CLIPS ${clips - folds.shut.length - (folds.lift ? 1 : 0)} OF ${clips} &nbsp;FOLDS ${foldsMade}, PAR ${PAR_FOLDS}</div>`);
  };
}
