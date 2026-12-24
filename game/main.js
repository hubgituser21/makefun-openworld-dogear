// DOGEAR. Fold the map: the land folds too.
import './fold/fold-the-map-fold-the-land.js';
import { listen } from './feel/keys-and-mouse.js';
import { lookingFrom, turnCamera } from './feel/camera-frames-the-distance.js';
import { keepTheRouteFresh } from './find/keep-the-route-fresh.js';
import { printTheCountry } from './land/print-the-country.js';
import { layOutThePage } from './page/lay-out-the-page.js';
import { setOut } from './play/the-journey.js';
import { obeyTheHands } from './play/what-the-keys-do.js';
import { passTime } from './play/the-journey.js';
import { setUpThePage } from './look/set-up-the-page.js';
import { stageShot } from './shots/stage-a-shot.js';

const canvas = document.getElementById('land');
const country = printTheCountry();
const journey = setOut(country);
const page = setUpThePage(canvas, country, journey);
const layout = layOutThePage(page.pocket, journey);
const query = new URLSearchParams(location.search);

if (query.has('shot')) {
  stageShot(journey, query, layout);
  page.paint(journey);
  layout.refresh(0, true);
} else {
  const hands = listen(canvas);
  let playing = query.has('play');
  if (!playing) layout.titlePage(() => (playing = true));
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.max(0, Math.min(1 / 24, (now - last) / 1000));
    last = now;
    const seen = hands.take();
    if (playing) {
      turnCamera(journey.camera, seen.dx, seen.dy);
      obeyTheHands(journey, hands, seen, layout.bigMap);
      if (!layout.bigMap.isOpen()) passTime(journey, dt, { wish: hands.wish(lookingFrom(journey.camera)), running: hands.held('ShiftLeft') });
      keepTheRouteFresh(journey, dt);
      layout.refresh(dt);
    }
    page.paint(journey);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
document.documentElement.dataset.ready = 'yes';
globalThis.dogear = { journey, page, country, layout };
