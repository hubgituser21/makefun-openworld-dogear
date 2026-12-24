// The survey itself. Each of the 24 landmarks refuses its stamp for a reason of its own, and every reason
// is answered by the same two hands: raise the land, shut it, open it, or wear a crease on purpose.
import { foldedDistance } from '../fold/walk-across-the-crease.js';
import { heapBeside } from '../fold/loose-things-roll-to-the-crease.js';
import { isDryBeside } from '../fold/rivers-stop-in-a-fold.js';
import { isInShade, isOnStandingLand, metresToTheWall, windAt } from '../fold/standing-land-stops-the-wind.js';
import { isTuckedAway } from '../fold/what-the-fold-hides.js';
import { FOLDS_TO_TEAR } from '../fold/third-fold-tears-the-paper.js';
import { placeById } from '../land/24-landmarks-9-towns.js';

const between = (journey, one, other) => foldedDistance(journey.folds, placeById(one), placeById(other));
const flatSheet = ({ folds }) => folds.shut.length === 0 && !folds.lift;

/** A tower on the standing land, close enough above the walker to be touched. */
function leansOverYou(journey, mark) {
  const { folds, walker } = journey;
  if (!isOnStandingLand(folds, mark)) return false;
  const [walkerAlong, markAlong] = folds.lift.axis === 0 ? [walker.y, mark.y] : [walker.x, mark.x];
  return metresToTheWall(folds, walker) < 110 && Math.abs(walkerAlong - markAlong) < 170 && -metresToTheWall(folds, mark) < 480;
}

/**
 * asks: what is wrong, on the card. how: the hint a neighbour gives. met: is it answered now?
 * ready: could it be answered at all yet; the card does not send anyone there before that.
 */
export const PROBLEMS = {
  quillmill: { asks: 'TOO WINDY TO CLIMB', how: 'Stand the land up on the windy side.', done: 'THE QUILLS HOLD STILL', met: (j, m) => windAt(j, m) < 0.24 },
  gnomon: { asks: 'NEEDS SHADE TO BE READ', how: 'Stand the land between it and the sun.', done: 'A FALSE EVENING FALLS', met: (j, m) => isInShade(j, m) },
  skep: { asks: 'THE BEES WANT 5 APPLES', how: 'Raise the orchards. Apples roll to the crease.', done: 'APPLES AT THE DOOR', met: (j, m) => heapBeside(j.loose, j.folds, m, 210, 'apple') >= 5 },
  kitepost: { asks: 'NOT WIND ENOUGH TO FLY', how: 'A shut crease beside it is a draughty door.', done: 'THE KITE GOES UP', met: (j, m) => windAt(j, m) >= 0.72 },
  owlpost: { asks: 'NO TOWN WITHIN 400 M', how: 'Owls carry letters 400 metres, no farther. Bring a town.', done: 'THE POST IS OUT', met: (j) => ['underleaf', 'selvage', 'marginend', 'coldpress'].some((town) => between(j, 'owlpost', town) < 400) },
  acorn: { asks: 'TOO SMOOTH TO CLIMB', how: 'Raise the wood and let the acorn lean down to you.', done: 'THE ACORN LEANS DOWN', from: 'crease', met: leansOverYou },
  antlers: { asks: 'THE DEER MUST PASS', how: 'Fold the pasture up to the gate.', done: 'THE HERD IS AT THE GATE', met: (j, m) => foldedDistance(j.folds, j.herds[1], m) < 165 },
  toadstool: { asks: 'CELLAR FULL OF FOXBROOK', how: 'Tuck the brook away upstream.', done: 'THE CELLAR IS DRY', met: (j, m) => isDryBeside(j.water, 2, m) },
  signalhorn: { asks: 'IT WANTS AN ANSWER', how: 'Only a wall gives an echo.', done: 'THE LAND CALLS BACK', met: (j, m) => j.folds.lift?.angle > 0.95 && metresToTheWall(j.folds, m) > 40 && metresToTheWall(j.folds, m) < 600 },
  needles: { asks: 'THE CABLE IS TOO SHORT', how: 'It reaches 200 metres. Bring Sky Winch closer.', done: 'THE CABLE REACHES', met: (j) => between(j, 'needles', 'skywinch') < 200 },
  icechoir: { asks: 'SINGS ONLY IN SILENCE', how: 'Put the Signal Horn away in a fold.', done: 'NOW IT SINGS', met: (j) => isTuckedAway(j.folds, placeById('signalhorn').x, placeById('signalhorn').y) },
  skywinch: { asks: 'NEEDS 4 SNOWBALLS OF WEIGHT', how: 'Raise the snowfields beside it.', done: 'THE WINCH IS BALANCED', met: (j, m) => heapBeside(j.loose, j.folds, m, 210, 'snowball') >= 4 },
  keyhole: { asks: 'WHERE IS THE KEY?', how: 'It is drawn on the land to the east. Stand it up.', done: 'THE KEY IS READ', met: (j) => isOnStandingLand(j.folds, j.pictures.key) },
  sisters: { asks: 'EACH SISTER WANTS A CLIP', how: 'Hold two folds shut at once.', done: 'BOTH SISTERS ARE HELD', ready: (j) => j.clips >= 2, met: (j) => j.folds.shut.length >= 2 },
  oldcrane: { asks: 'NOTHING TO LIFT', how: 'Raise the canyons. Stones come down by themselves.', done: 'THE CRANE HAS A LOAD', met: (j, m) => heapBeside(j.loose, j.folds, m, 210, 'stone') >= 3 },
  pipecliff: { asks: 'PIPES FULL OF RED GUTTER', how: 'Stop the river above the cliff.', done: 'THE PIPES ARE CLEAR', met: (j, m) => isDryBeside(j.water, 1, m) },
  inkwell: { asks: 'THE LAMP IS OUT OF INK', how: 'Raise the marsh. Bottles wash down it.', done: 'THE LAMP IS FILLED', met: (j, m) => heapBeside(j.loose, j.folds, m, 210, 'bottle') >= 3 },
  bucketmill: { asks: 'THE STAMP IS UNDER THE WHEEL', how: 'No water, no wheel. Stop the Long Stitch.', done: 'THE WHEEL STANDS', met: (j, m) => isDryBeside(j.water, 0, m) },
  heron: { asks: 'IT BOWS TO NOBODY', how: 'Make its whole country bow.', done: 'THE HERON BOWS', from: 'crease', met: leansOverYou },
  ferrybell: { asks: 'THE FERRYMAN CANNOT HEAR', how: 'He lives in Blotting. Bring it within 180 metres.', done: 'THE FERRYMAN HEARS', met: (j) => between(j, 'ferrybell', 'blotting') < 180 },
  blank: { asks: 'SHOWS ONLY ON A FLAT SHEET', how: 'Open every fold and it is there.', done: 'THERE IT IS', met: flatSheet },
  errata: { asks: 'WANTS A LINE PUT RIGHT TWICE', how: 'Fold the same line near it two times.', done: 'CORRECTED TWICE', met: wornBeside },
  paperweight: { asks: 'TOO LIGHT BY 3 STONES', how: 'Bring three stones in your satchel.', done: 'THE SHEET LIES STILL', ready: (j) => j.satchel.stone >= 3, met: (j) => j.satchel.stone >= 3, takes: (j) => (j.satchel.stone -= 3) },
  longruler: { asks: 'MEASURE 500 M UP TO IT', how: 'Ride the wheel here without getting off.', done: 'MEASURED TO THE METRE', met: (j) => j.walker.riding && j.ride.metres >= 500 },
};

/** Has a crease within 160 m of the mark been folded twice, and not torn? */
function wornBeside(journey, mark) {
  for (const [key, worn] of journey.wear) {
    const [axis, at] = key.split(':').map(Number);
    if (worn === FOLDS_TO_TEAR - 1 && Math.abs((axis === 0 ? mark.x : mark.y) - at) < 160) return true;
  }
  return false;
}

export const STAMP_REACH = 34;

/** Is the walker where the stamp can be pressed, at the door or, for the tall ones, under the standing land? */
export function isAtLandmark(journey, mark) {
  if (PROBLEMS[mark.id].from === 'crease') return leansOverYou(journey, mark) || foldedDistance(journey.folds, journey.walker, mark) < mark.flat + STAMP_REACH;
  return foldedDistance(journey.folds, journey.walker, mark) < mark.flat + STAMP_REACH;
}
