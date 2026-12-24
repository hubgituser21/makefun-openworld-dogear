// DOGEAR. Fold the map: the land folds too.
import { passTime, setOut, waitAtTheTitle } from './play/three-day-survey.js';
import { letDown } from './fold/raise-hold-close.js';
import { listen } from './feel/keys-and-mouse.js';
import { lookingFrom, turnCamera } from './feel/camera-frames-the-distance.js';
import { keepTheRouteFresh } from './find/keep-the-route-fresh.js';
import { printTheCountry } from './land/print-the-country.js';
import { layOutThePage } from './page/lay-out-the-page.js';
import { obeyTheHands } from './play/what-the-keys-do.js';
import { setUpThePage } from './look/set-up-the-page.js';
import { listenToTheLand } from './sound/listen-to-the-land.js';
import { stageShot } from './shots/stage-a-shot.js';

const canvas = document.getElementById('land');
const country = printTheCountry();
const journey = setOut(country);
const page = setUpThePage(canvas, country, journey);
const layout = layOutThePage(page.pocket, journey);
const query = new URLSearchParams(location.search);

if (query.has('shot')) {
  layout.begin();
  stageShot(journey, query, layout);
  page.paint(journey);
  layout.refresh(0, true);
} else {
  const hands = listen(canvas);
  let playing = false;
  // Opened now, while nobody is waiting; the browser lets it sound once someone has clicked.
  const ears = listenToTheLand();
  const begin = () => {
    playing = true;
    letDown(journey.folds);
    layout.begin();
  };
  if (query.has('play')) begin();
  else layout.titlePage(begin);
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.max(0, Math.min(1 / 24, (now - last) / 1000));
    last = now;
    const seen = hands.take();
    if (playing) {
      turnCamera(journey.camera, seen.dx, seen.dy);
      obeyTheHands(journey, hands, seen, layout.bigMap);
      if (seen.pressed.includes('KeyL')) ears.hush();
      if (!layout.bigMap.isOpen()) passTime(journey, dt, { wish: hands.wish(lookingFrom(journey.camera)), running: hands.held('ShiftLeft') });
      keepTheRouteFresh(journey, dt);
      layout.refresh(dt);
      ears.hear(journey, dt);
    } else waitAtTheTitle(journey, dt);
    page.paint(journey);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
document.documentElement.dataset.ready = 'yes';
globalThis.dogear = { journey, page, country, layout };
