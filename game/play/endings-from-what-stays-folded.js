// The survey ends when the light does, or when you hand the atlas in. Which atlas it is depends on what
// you leave folded, stopped, torn or missing, and on the roads you printed on the way.
import { RIVERS } from '../land/rivers-run-to-the-sea.js';
import { TOWNS } from '../land/24-landmarks-9-towns.js';
import { isTuckedAway } from '../fold/what-the-fold-hides.js';
import { whatItCost } from './every-fold-is-written-down.js';
import { ALL_STAMPS } from './stamps-fill-the-atlas.js';

/** In order: the first one that fits is the one that happens. */
export const ENDINGS = [
  { id: 'missing-town', title: 'THE ATLAS WITH A TOWN MISSING', fits: (e) => e.townsGone.length > 0, tells: (e) => `${e.townsGone[0]} is still in a fold. Letters to it come back.` },
  { id: 'dry-country', title: 'THE DRY COUNTRY', fits: (e) => e.riversGone.length > 0, tells: (e) => `${e.riversGone[0]} never came back. The mills stand still on every page.` },
  { id: 'open-atlas', title: 'THE OPEN ATLAS', fits: (e) => e.all && e.shut === 0 && e.tears === 0, tells: () => 'Every circle stamped, every fold opened, not one tear. They print it as it is.' },
  { id: 'folded-kingdom', title: 'THE FOLDED KINGDOM', fits: (e) => e.all && e.shut === 3, tells: () => 'Three clips stay on for good. It is a smaller country now, and everyone is a neighbour.' },
  { id: 'taped-atlas', title: 'HELD TOGETHER WITH TAPE', fits: (e) => e.tears >= 2, tells: (e) => `${e.tears} tears run through it. Children are told not to look down.` },
  { id: 'full-atlas', title: 'THE FULL ATLAS', fits: (e) => e.all, tells: (e) => `All ${ALL_STAMPS} stamps, and ${e.shut + e.tears} marks that will not iron out.` },
  { id: 'red-roads', title: 'THE COUNTRY OF RED ROADS', fits: (e) => e.roads >= 4, tells: (e) => `${e.roads} new roads. Nobody remembers going the long way round.` },
  { id: 'secret-atlas', title: 'THE OTHER ATLAS', fits: (e) => e.secrets >= 32, tells: (e) => `${e.secrets} secrets, and only you and a dog know where.` },
  { id: 'half-atlas', title: 'HALF AN ATLAS', fits: (e) => e.stamps >= ALL_STAMPS / 2, tells: (e) => `${e.stamps} stamps before the light went. The rest is marked HERE BE HILLS.` },
  { id: 'pocket-sketch', title: 'A SKETCH FOR THE POCKET', fits: () => true, tells: (e) => `${e.stamps} stamps and a good walk. The dog would like to go again.` },
];

/** Everything an ending can depend on, counted from the state of the world. */
export function weighTheSurvey(journey) {
  const { folds } = journey;
  return {
    stamps: journey.stamps.size, all: journey.stamps.size === ALL_STAMPS, shut: folds.shut.length, tears: journey.tears.length, secrets: journey.found.size, roads: journey.measured.roads.length,
    townsGone: TOWNS.filter((town) => isTuckedAway(folds, town.x, town.y)).map((town) => town.name),
    riversGone: RIVERS.filter((_, id) => journey.water[id].block < Infinity).map((river) => river.name),
    cost: whatItCost(journey),
  };
}

export function handInTheAtlas(journey) {
  const survey = weighTheSurvey(journey);
  const ending = ENDINGS.find((one) => one.fits(survey));
  journey.ending = { id: ending.id, title: ending.title, text: ending.tells(survey), survey, day: journey.day, hour: journey.hour };
  return journey.ending;
}
