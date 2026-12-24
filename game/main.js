// DOGEAR. Fold the map: the land folds too.
import './fold/fold-the-map-fold-the-land.js';
import { listen } from './feel/keys-and-mouse.js';
import { lookingFrom, turnCamera } from './feel/camera-frames-the-distance.js';
import { printTheCountry } from './land/print-the-country.js';
import { chooseStrip, clipTheFold, openLastFold, passTime, pinchTheMap, setOut } from './play/the-journey.js';
import { setUpThePage } from './look/set-up-the-page.js';
import { stageShot } from './shots/stage-a-shot.js';

const canvas = document.getElementById('land');
const country = printTheCountry();
const page = setUpThePage(canvas, country);
const journey = setOut(country);
const query = new URLSearchParams(location.search);

if (query.has('shot')) {
  stageShot(journey, query);
  page.paint(journey);
  document.documentElement.dataset.ready = 'yes';
} else {
  const hands = listen(canvas);
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.max(0, Math.min(1 / 24, (now - last) / 1000));
    last = now;
    const seen = hands.take();
    turnCamera(journey.camera, seen.dx, seen.dy);
    for (const code of seen.pressed) {
      if (code === 'KeyF') pinchTheMap(journey);
      if (code === 'KeyE') clipTheFold(journey);
      if (code === 'KeyR') openLastFold(journey);
    }
    journey.foldWidth = Math.max(50, Math.min(1200, journey.foldWidth - seen.wheel * 50));
    journey.strip = hands.held('KeyQ') && !journey.folds.lift ? chooseStrip(journey) : null;
    passTime(journey, dt, { wish: hands.wish(lookingFrom(journey.camera)), running: hands.held('ShiftLeft') });
    page.paint(journey);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  document.documentElement.dataset.ready = 'yes';
}
globalThis.dogear = { journey, page, country };
