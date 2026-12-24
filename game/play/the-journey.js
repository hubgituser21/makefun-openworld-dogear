// One survey, from the first morning to the last page. Every moment runs in the same order: light, folds,
// what the folds do to water, wind and loose things, then feet, dog, neighbours, and what was found.
import { flowRivers, fillRivers } from '../fold/rivers-stop-in-a-fold.js';
import { pickUpLooseThings, rollLooseThings, scatterLooseThings } from '../fold/loose-things-roll-to-the-crease.js';
import { setTheMills, turnTheMills } from '../fold/mills-stop-without-wind-or-water.js';
import { tapeAcross, tearNear, wearTheCreases } from '../fold/third-fold-tears-the-paper.js';
import { closeFold, letDown, moveFold, openMap, raise, reopen } from '../fold/raise-hold-close.js';
import { stripAhead, whyNotFold } from '../fold/never-fold-where-you-stand.js';
import { foldedDistance } from '../fold/walk-across-the-crease.js';
import { createWalker, walk } from '../feel/steps-with-weight.js';
import { ride } from '../feel/wheel-leans-into-turns.js';
import { createDog, runBeside } from '../feel/dog-runs-beside.js';
import { pointTheEar } from '../feel/ear-points-at-secrets.js';
import { sortSolids } from '../feel/walls-and-trunks-are-solid.js';
import { createCamera, frameTheDistance, lookingFrom, slideCamera } from '../feel/camera-frames-the-distance.js';
import { hideSecrets, PICTURES } from '../find/sixty-four-secrets.js';
import { lookForSecrets } from '../find/trying-a-fold-finds-secrets.js';
import { chartTheWays, findTheWay } from '../find/route-over-folded-land.js';
import { clamp } from '../land/map-sheet.js';
import { placeById } from '../land/places-with-names.js';
import { groundAt } from '../land/print-the-country.js';
import { MORNING, letDaylightRun, sunAt } from './daylight-runs-out.js';
import { handInTheAtlas } from './endings-from-what-stays-folded.js';
import { entryOf, keepTheLedger, writeFoldDown } from './every-fold-is-written-down.js';
import { gatherHerds, letHerdsDrift } from './herds-follow-the-new-roads.js';
import { noRoadsYet, openMeasuredRoad } from './measured-routes-become-roads.js';
import { letNewsPass, tell } from './news-of-the-moment.js';
import { letResidentsWalk, remark, settleResidents } from './residents-remark-on-your-folds.js';
import { clipsFor, landmarkHere, nextLandmark, pressTheStamp } from './stamps-fill-the-atlas.js';
import { foldTheWheelAway, freshLine, mountTheWheel, printTheLine } from './wheel-prints-a-red-line.js';

/** Fewest folds a careful surveyor needs for the whole atlas; found by the expert in tests/. */
export const PAR_FOLDS = 19;
const FIRST_REACH = 500;

export function setOut(country, from = 'station') {
  const start = placeById(from);
  const walker = createWalker(start.x, start.y);
  country.measuredAway = () => 40;
  const chart = chartTheWays(country);
  const journey = {
    country, chart, walker, solids: sortSolids(country),
    time: 0, day: 1, hour: MORNING, dusk: 20, sun: sunAt(MORNING), wind: { x: 1, z: 0, force: 0.5 },
    folds: openMap(), clips: clipsFor(0), foldWidth: 300, foldReach: FIRST_REACH, foldsMade: 0, strip: null, planned: null,
    water: fillRivers(), loose: scatterLooseThings(country), wear: new Map(), printedCreases: new Set(), tears: [], tape: 2,
    satchel: { apple: 0, snowball: 0, stone: 0, bottle: 0 },
    dog: createDog(walker), camera: createCamera(), holding: 0,
    stamps: new Map(), target: null, chosen: null,
    secrets: hideSecrets(country), found: new Map(), hinted: new Set(), pictures: Object.fromEntries(PICTURES.map((p) => [p.id, p])),
    residents: settleResidents(country, chart), said: new Set(), herds: gatherHerds(),
    mills: setTheMills(), plan: null,
    measured: noRoadsYet(), ride: freshLine(), ledger: [], diary: [], news: [], word: '', wordLeft: 0, looked: 0, ending: null,
  };
  journey.target = nextLandmark(journey, (mark) => foldedDistance(journey.folds, walker, mark));
  walker.height = groundAt(country, journey.folds, walker.x, walker.y);
  journey.dog.height = groundAt(country, journey.folds, journey.dog.x, journey.dog.y);
  return journey;
}

/** A short refusal or remark about what the hands just tried. */
export function mutter(journey, word) {
  journey.word = word;
  journey.wordLeft = 2.6;
}

/** The strip the hands would fold right now: the one planned on the map, or one ahead of the camera. */
export function chooseStrip(journey) {
  if (journey.planned) return journey.planned;
  return stripAhead(journey.walker, lookingFrom(journey.camera), Math.min(journey.foldWidth, journey.foldReach));
}

/** Raise the land, or let it down again. Returns true when the hands did something. */
export function pinchTheMap(journey, strip = chooseStrip(journey)) {
  const { folds, walker } = journey;
  if (folds.lift) {
    letDown(folds);
    return true;
  }
  if (walker.riding) foldTheWheelAway(journey);
  const refusal = strip.b - strip.a > journey.foldReach ? `YOUR WIRE REACHES ${journey.foldReach} M` : whyNotFold(folds, strip, walker, journey.clips);
  if (refusal) {
    mutter(journey, refusal);
    return false;
  }
  raise(folds, strip, walker);
  journey.planned = null;
  return true;
}

export function clipTheFold(journey) {
  if (journey.folds.lift?.doing !== 'hold') return false;
  closeFold(journey.folds);
  return true;
}

export function openFold(journey, index = journey.folds.shut.length - 1) {
  const { folds, walker } = journey;
  if (folds.lift || index < 0 || index >= folds.shut.length) return false;
  if (walker.riding) foldTheWheelAway(journey);
  slideCamera(journey.camera, reopen(folds, index, walker));
  return true;
}

export function mountOrDismount(journey) {
  if (journey.walker.riding) foldTheWheelAway(journey);
  else if (journey.folds.lift) mutter(journey, 'BOTH HANDS ARE ON THE MAP');
  else mountTheWheel(journey);
}

/** The free hand: tape a tear at your feet, or put what lies there in the satchel. */
export function useTheFreeHand(journey) {
  const tear = tearNear(journey.tears, journey.walker.x, journey.walker.y);
  if (tear) {
    mutter(journey, tapeAcross(journey, tear) ? 'TAPED OVER' : 'NO TAPE LEFT');
    return 'tape';
  }
  const taken = pickUpLooseThings(journey);
  if (taken.length > 0) mutter(journey, `${taken.length} ${taken[0].toUpperCase()}${taken.length > 1 ? 'S' : ''} IN THE SATCHEL`);
  return taken.length > 0 ? 'satchel' : null;
}

function answerTheFold(journey, happened, before) {
  const { folds, walker } = journey;
  if (happened === 'standing') remark(journey, 'wall');
  if (happened === 'shut') {
    const fold = folds.shut[folds.shut.length - 1];
    const entry = writeFoldDown(journey, fold);
    entry.saved = metresThisFoldSaves(journey, fold);
    const opened = wearTheCreases(journey, fold);
    if (opened.length > 0) {
      tell(journey, 'tear', 'THE THIRD FOLD TEARS THE PAPER', `A GORGE ${Math.round(opened[0].to - opened[0].from)} M LONG, FOR GOOD. TAPE LEFT: ${journey.tape}`);
      remark(journey, 'tear');
    } else tell(journey, 'fold', `${entry.saved > 0 ? `${entry.saved} M SAVED` : `${fold.b - fold.a} M TUCKED AWAY`}`, entry.says.toUpperCase());
    if (entry.hid.people.length > 0) remark(journey, 'hidden', entry.hid.people);
    else if (entry.hid.rivers.length > 0) remark(journey, 'dry');
  }
  if (happened === 'open' && before) {
    const entry = entryOf(journey, before);
    if (entry) entry.open = true;
    if (entry?.hid.people.length > 0) remark(journey, 'back', entry.hid.people);
  }
}

/** What a fold just saved on the way to the landmark in mind, worked out on the chart. */
function metresThisFoldSaves(journey, fold) {
  const { chart, country, folds, water, tears, walker, target } = journey;
  if (!target) return 0;
  const without = { shut: folds.shut.filter((f) => f !== fold), lift: null };
  const long = findTheWay(chart, country, { folds: without, water, tears }, walker, target, { tight: false });
  const short = findTheWay(chart, country, { folds, water, tears }, walker, target, { tight: false });
  return long && short ? Math.max(0, Math.round((long.metres - short.metres) / 10) * 10) : 0;
}

/** Before anyone sets out: the land stands up behind the title, and no time passes. */
export function waitAtTheTitle(journey, dt) {
  const { folds, walker, dog, camera, country } = journey;
  journey.time += dt;
  if (!folds.lift && journey.time < 1) raise(folds, { axis: 1, a: 700, b: 1150 }, walker);
  moveFold(folds, dt);
  turnTheMills(journey, dt);
  runBeside(dog, walker, dt, country, folds);
  journey.holding = clamp(journey.holding + 2.4 * dt, 0, 1);
  frameTheDistance(camera, walker, dt, country, folds);
}

/** Let `dt` seconds pass. */
export function passTime(journey, dt, { wish = { x: 0, z: 0 }, running = false } = {}) {
  if (journey.ending) return;
  const { country, folds, walker, dog, camera } = journey;
  journey.time += dt;
  const turned = letDaylightRun(journey, dt);
  if (turned === 'night') tell(journey, 'day', `DAY ${journey.day}`, `${journey.stamps.size} STAMPS IN THE ATLAS`);
  const inHand = folds.lift;
  const happened = moveFold(folds, dt);
  if (happened) answerTheFold(journey, happened, inHand);
  flowRivers(journey.water, folds, dt);
  journey.looseMoved = rollLooseThings(journey.loose, folds, country.heights, dt);
  turnTheMills(journey, dt);
  if (walker.riding) {
    printTheLine(journey, ride(walker, wish, dt, journey));
    openMeasuredRoad(journey);
  } else walk(walker, wish, running, dt, journey);
  runBeside(dog, walker, dt, country, folds);
  pointTheEar(dog, journey, dt);
  letResidentsWalk(journey.residents, journey, dt);
  letHerdsDrift(journey.herds, journey, dt);
  keepTheLedger(journey, dt);
  journey.looked -= dt;
  if (journey.looked <= 0) {
    journey.looked = 0.15;
    lookForSecrets(journey);
    const stamped = pressTheStamp(journey);
    if (stamped && journey.chosen === stamped) journey.chosen = null;
    journey.atLandmark = landmarkHere(journey);
    journey.target = journey.chosen ?? nextLandmark(journey, (mark) => foldedDistance(folds, walker, mark));
  }
  letNewsPass(journey, dt);
  journey.wordLeft = Math.max(0, journey.wordLeft - dt);
  journey.holding = clamp(journey.holding + (folds.lift ? 2.4 : -2.4) * dt, 0, 1);
  frameTheDistance(camera, walker, dt, country, folds);
  if (turned === 'over') handInTheAtlas(journey);
}
