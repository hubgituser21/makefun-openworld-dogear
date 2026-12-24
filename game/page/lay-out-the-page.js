// Lays every card on the picture and keeps them true: the little map, the stamps, the news, the one
// decision, and the big sheets that cover everything when they are asked for.
import { RIVERS } from '../land/rivers-run-to-the-sea.js';
import { REGIONS } from '../land/six-regions.js';
import { ENDINGS } from '../play/endings-from-what-stays-folded.js';
import { RESIDENTS } from '../play/residents-with-names.js';
import { ALL_STAMPS } from '../play/stamps-fill-the-atlas.js';
import { layBigMap } from './big-map-on-the-table.js';
import { warmTheLittleMap } from '../look/warm-the-press.js';
import { card } from './cards-on-the-page.js';
import { drawFoldedMap } from './draw-the-folded-map.js';
import { layLastPage } from './last-page-of-the-atlas.js';
import { layLittleMap } from './little-map-folds-too.js';
import { layNewsCard } from './news-card.js';
import { layStampCard } from './stamps-and-next-task.js';
import { SLOGAN, layTitlePage } from './title-page.js';
import { layChoiceBox } from './walk-or-fold-box.js';

/** What the sheet holds, counted from the lists themselves. */
export const contentsLine = (journey) => `${REGIONS.length} COUNTRIES &nbsp; ${ALL_STAMPS} LANDMARKS &nbsp; ${journey.secrets.length} SECRETS &nbsp; ${RESIDENTS.length} NEIGHBOURS &nbsp; ${RIVERS.length} RIVERS &nbsp; ${ENDINGS.length} ENDINGS`;

export function layOutThePage(pocket, journey) {
  const page = document.getElementById('page');
  warmTheLittleMap(drawFoldedMap, pocket, journey);
  const littleMap = layLittleMap(page, pocket);
  const stampCard = layStampCard(page);
  const news = layNewsCard(page);
  const choice = layChoiceBox(page);
  const bigMap = layBigMap(page, pocket);
  const lastPage = layLastPage(page, pocket);
  let ended = false;
  const play = [...page.children].filter((element) => !element.hidden);
  for (const element of play) element.hidden = true;
  return {
    bigMap,
    /** Lay the cards out when the journey begins. */
    begin() {
      for (const element of play) element.hidden = false;
    },
    /** Bring every card up to date; `now` redraws the little map at once. */
    refresh(dt, now = false) {
      if (journey.ending) {
        if (!ended) lastPage.show(journey);
        ended = true;
        return;
      }
      littleMap(journey, dt, now);
      stampCard(journey);
      news(journey);
      choice(journey);
      if (bigMap.isOpen()) bigMap.draw(now);
    },
    titlePage: (begin) => layTitlePage(page, begin),
    /** The cover of the survey: the slogan above, and below it everything the sheet holds. */
    cover() {
      document.body.classList.add('cover');
      card(page, 'slogan', SLOGAN);
      card(page, 'contents', contentsLine(journey));
    },
  };
}
