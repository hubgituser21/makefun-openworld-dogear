// The end: the whole atlas with every stamp in its place, the roads you made, the tears you left, and the
// ledger of your folds read back to you, line by line.
import { DEEP, WIDE } from '../land/map-sheet.js';
import { DAYS } from '../play/daylight-runs-out.js';
import { ALL_STAMPS } from '../play/stamps-fill-the-atlas.js';
import { PAR_FOLDS } from '../play/the-journey.js';
import { lineName } from '../play/every-fold-is-written-down.js';
import { card, freshCanvas, write } from './cards-on-the-page.js';
import { drawFoldedMap } from './draw-the-folded-map.js';

const hours = (time) => `${Math.floor(time)} H ${String(Math.round((time % 1) * 60)).padStart(2, '0')}`;

/** The folds that cost the country most, in the words of the ledger. */
function heaviest(ledger, most) {
  return [...ledger].sort((p, q) => q.shutFor * (1 + q.hid.landmarks.length + q.hid.towns.length) - p.shutFor * (1 + p.hid.landmarks.length + p.hid.towns.length)).slice(0, most);
}

export function layLastPage(page, pocket) {
  const sheet = card(page, 'last-page', '<canvas></canvas><div class="words"></div>', '');
  sheet.style.position = 'absolute';
  sheet.hidden = true;
  const [canvas, words] = sheet.children;
  return {
    show(journey) {
      sheet.hidden = false;
      const { ending, ledger, measured, found, secrets, tears, foldsMade } = journey;
      const { cost, stamps } = ending.survey;
      const rows = [
        [`FOLDS ${foldsMade}, PAR ${PAR_FOLDS}`, `${(cost.saved / 1000).toFixed(1)} KM SAVED`],
        [`ROADS YOU MADE: ${measured.roads.length}`, `${(measured.metres / 1000).toFixed(1)} KM MEASURED`],
        ['SECRETS', `${found.size}/${secrets.length}`],
        ...heaviest(ledger, 4).map((entry) => [`${lineName(entry.axis, entry.a)}: ${entry.says}`, hours(entry.shutFor)]),
        [tears.length ? 'TEARS LEFT IN THE PAPER' : 'NOT ONE TEAR', tears.length || ''],
      ];
      write(words, `<div class="big coral">STAMPS ${stamps}/${ALL_STAMPS}</div><h1>${ending.title}</h1><p>${ending.text}</p>${rows.map(([what, much]) => `<div class="line"><span>${what}</span><b>${much}</b></div>`).join('')}<p style="margin-top:1em" class="teal">DAY ${ending.day} OF ${DAYS} &nbsp;<kbd>N</kbd>A NEW SHEET</p>`);
      const { pen, w, h } = freshCanvas(canvas);
      const scale = Math.min((w * 0.655) / WIDE, (h * 0.92) / DEEP);
      pen.setTransform(scale, 0, 0, scale, w * 0.018, (h - DEEP * scale) / 2);
      pen.fillStyle = 'rgba(28,42,80,.3)';
      pen.fillRect(18, 22, WIDE, DEEP);
      drawFoldedMap(pen, { ...journey, target: null }, pocket, { dot: (w / canvas.clientWidth) / scale, marks: 2.1 });
    },
  };
}
