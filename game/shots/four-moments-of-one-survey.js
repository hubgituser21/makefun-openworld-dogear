// The four pictures. Each is a moment in a survey that is really played, stamp by stamp, by the surveyor
// who knows the way; then a camera is set down and the game's own page is photographed as it stands.
import { planAtOnce } from '../find/keep-the-route-fresh.js';
import { foldedDistance } from '../fold/walk-across-the-crease.js';
import { placeById } from '../land/24-landmarks-9-towns.js';
import { handInTheAtlas } from '../play/endings-from-what-stays-folded.js';
import { clipTheFold, mountOrDismount, passTime, pinchTheMap } from '../play/three-day-survey.js';
import { goTo, openEverything, runSurvey, settle, shutStrip, surveyEverything } from './a-surveyor-who-knows-the-way.js';

const STEP = 1 / 60;
const pass = (journey, seconds, act = {}) => { for (let t = 0; t < seconds; t += STEP) passTime(journey, STEP, act); };
const face = (journey, yaw, pitch = 0.2) => { journey.walker.yaw = journey.camera.yaw = yaw; journey.camera.pitch = pitch; };
const near = (journey, spot, room = 6) => () => foldedDistance(journey.folds, journey.walker, spot) < room;

function* walkTo(journey, spot) {
  yield* openEverything(journey);
  yield* goTo(journey, spot, near(journey, spot));
}

export const MOMENTS = {
  /** Half the country is standing up, five stamps into the first morning. */
  cover(journey, layout, set) {
    runSurvey(journey, surveyEverything(journey, { until: set('until', 5) }));
    runSurvey(journey, walkTo(journey, { x: set('x', 1470), y: set('y', 1350) }));
    journey.chosen = journey.target = placeById(set.word('to', 'needles'));
    pass(journey, 0.6);
    face(journey, Math.PI, 0.42);
    pinchTheMap(journey, { axis: 1, a: set('a', 350), b: set('b', 900) });
    runSurvey(journey, settle(journey));
    pass(journey, set('hold', 1.2));
    layout.cover();
  },
  /** Up the bed of a river that a fold has stopped, on the wheel, as old stepping stones come to light. */
  ride(journey, layout, set) {
    runSurvey(journey, surveyEverything(journey, { until: set('until', 5) }));
    const stones = journey.secrets.find((s) => s.id === set.word('stones', 'sunken8'));
    const [spot] = stones.spots;
    const below = { x: spot.x + set('east', -8), y: spot.y + set('south', 118) };
    runSurvey(journey, walkTo(journey, { x: below.x + set('bank', 48), y: below.y }));
    // Wait on the bank until a boat is passing, and fold the river away behind it.
    const passing = stones.run - set('boat', 26) - 30;
    for (let n = 0; n < 60 && !journey.boats.some((one) => one.river === stones.river && Math.abs(one.run - passing) < 7); n += 1) pass(journey, 1);
    runSurvey(journey, shutStrip(journey, { axis: 1, a: set('a', 1050), b: set('b', 1100) }));
    pass(journey, set('drain', 5));
    runSurvey(journey, goTo(journey, below, near(journey, below)));
    mountOrDismount(journey);
    runSurvey(journey, goTo(journey, spot, () => journey.found.has(stones.id)));
    journey.news = journey.news.filter((item) => item.kind === 'secret').slice(-1);
    pass(journey, set('go', 0.7), { wish: { x: Math.sin(journey.walker.yaw), z: Math.cos(journey.walker.yaw) } });
  },
  /** The big map in the middle of the second morning: where to, which way, and what would be lost. */
  map(journey, layout, set) {
    runSurvey(journey, surveyEverything(journey, { until: set('until', 9) }));
    runSurvey(journey, walkTo(journey, { x: set('x', 1600), y: set('y', 1420) }));
    journey.chosen = journey.target = placeById(set.word('to', 'heron'));
    pass(journey, 0.4);
    layout.bigMap.open(journey);
    layout.bigMap.choose(set('pick', 1));
  },
  /** The last evening: every stamp in, and the ledger of the folds read out. */
  end(journey, layout, set) {
    runSurvey(journey, surveyEverything(journey, { until: set('until', 24) }));
    if (pinchTheMap(journey, { axis: set('axis', 0), a: set('a', 1350), b: set('b', 1450) })) {
      runSurvey(journey, settle(journey));
      clipTheFold(journey);
      pass(journey, 3);
    }
    handInTheAtlas(journey);
  },
};

/** Stage one moment, set the camera if the picture asks for one, and work the routes out for it. */
export function stageMoment(name, journey, layout, query) {
  const set = (key, fallback) => (query.has(key) ? Number(query.get(key)) : fallback);
  set.word = (key, fallback) => query.get(key) ?? fallback;
  MOMENTS[name](journey, layout, set);
  if (journey.ending) return;
  const lens = { cover: [14, 1.46, 0.25, 5.6], ride: [28, 1.15, 0.07, 11] }[name];
  if (lens) {
    journey.camera.photo = { back: set('back', lens[0]), lens: set('lens', lens[1]), tilt: set('tilt', lens[2]), side: set('side', lens[3]) };
    if (name === 'ride') journey.camera.yaw = set('look', 3.55);
    passTime(journey, STEP);
  }
  planAtOnce(journey);
}
