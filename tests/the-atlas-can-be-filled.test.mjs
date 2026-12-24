// The expert surveyor plays the whole game with the game's own hands and feet: every stamp can be won
// inside the three days, and the metres in the decision box are the metres that are really walked.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { kilometres, weighNow } from '../game/find/walk-or-fold-route-costs.js';
import { slideShut } from '../game/fold/fold-the-map-fold-the-land.js';
import { foldedDistance } from '../game/fold/walk-across-the-crease.js';
import { LANDMARKS, placeById } from '../game/land/24-landmarks-9-towns.js';
import { printTheCountry } from '../game/land/print-the-country.js';
import { handInTheAtlas } from '../game/play/endings-from-what-stays-folded.js';
import { PAR_FOLDS, clipTheFold, passTime, pinchTheMap, setOut } from '../game/play/three-day-survey.js';
import { runSurvey, surveyEverything } from '../game/shots/a-surveyor-who-knows-the-way.js';

test('all 24 stamps can be won before the light goes', () => {
  const journey = setOut(printTheCountry());
  const slow = [];
  runSurvey(journey, surveyEverything(journey, { log: (mark, arrived, stamped) => !stamped && slow.push(`${mark.id} ${arrived ? 'refused' : 'not reached'}`) }));
  assert.equal(journey.stamps.size, LANDMARKS.length, `missing: ${LANDMARKS.filter((m) => !journey.stamps.has(m.id)).map((m) => m.id)}`);
  assert.deepEqual(slow, [], 'nothing had to be tried twice');
  assert.ok(journey.day <= 2, `done on day ${journey.day}`);
  assert.ok(journey.foldsMade <= PAR_FOLDS, `par is what the expert needs: ${journey.foldsMade}`);
  assert.ok(['open-atlas', 'full-atlas', 'taped-atlas'].includes(handInTheAtlas(journey).id));
});

/** Walk a route point by point and count the metres the walker's own legs report. */
function walkIt(journey, route) {
  const before = journey.walker.travelled;
  for (let n = 1, t = 0; n < route.line.length && t < 60 * 400; t += 1) {
    const { walker, folds } = journey;
    const [dx, dz] = [route.line[n][0] - slideShut(folds, 0, walker.x), route.line[n][1] - slideShut(folds, 1, walker.y)];
    const away = Math.hypot(dx, dz);
    if (away < 1.2) {
      n += 1;
      continue;
    }
    const slow = Math.min(1, away / 5 + 0.25);
    passTime(journey, 1 / 60, { wish: { x: (dx / away) * slow, z: (dz / away) * slow } });
  }
  return journey.walker.travelled - before;
}

test('the decision box tells the truth: metres promised are metres walked', () => {
  const country = printTheCountry();
  for (const id of ['gnomon', 'bucketmill', 'skep', 'quillmill', 'heron', 'antlers']) {
    const journey = setOut(country);
    const plan = weighNow(journey, placeById(id));
    const walked = walkIt(journey, plan.walk);
    assert.ok(Math.abs(walked - plan.walk.metres) < 12 + plan.walk.metres * 0.02, `${id}: said ${kilometres(plan.walk.metres)}, walked ${walked.toFixed(0)}`);
  }
  for (const id of ['gnomon', 'quillmill', 'needles', 'oldcrane']) {
    const journey = setOut(country);
    const [fold] = weighNow(journey, placeById(id)).folds;
    assert.ok(pinchTheMap(journey, fold.strip));
    for (let i = 0; i < 400; i += 1) {
      if (journey.folds.lift?.doing === 'hold') clipTheFold(journey);
      passTime(journey, 1 / 60);
    }
    assert.equal(journey.folds.shut.length, 1);
    const walked = walkIt(journey, fold.route);
    assert.ok(Math.abs(walked - fold.route.metres) < 12 + fold.route.metres * 0.02, `${id}: said ${kilometres(fold.route.metres)} by fold, walked ${walked.toFixed(0)}`);
    assert.ok(foldedDistance(journey.folds, journey.walker, placeById(id)) < 40, `${id}: and that is the door`);
  }
});

test('someone who never rides and never folds for a short cut still fills most of the atlas', () => {
  const journey = setOut(printTheCountry());
  runSurvey(journey, surveyEverything(journey, { folding: false, riding: false }));
  assert.ok(journey.stamps.size >= 20, `${journey.stamps.size} stamps`);
  assert.ok(!journey.ending, 'and is not out of light yet');
});
