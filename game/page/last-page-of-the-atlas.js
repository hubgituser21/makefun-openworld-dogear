// The end: the whole atlas with every stamp in its place, the roads you made, the tears you left, and the
// ledger of your folds read back to you, line by line.
import { isTuckedAway } from '../fold/what-the-fold-hides.js';
import { DEEP, WIDE } from '../land/3-km-by-2-km.js';
import { TOWNS } from '../land/24-landmarks-9-towns.js';
import { cssInk } from '../look/paper-palette.js';
import { DAYS } from '../play/daylight-runs-out.js';
import { ENDINGS } from '../play/endings-from-what-stays-folded.js';
import { ALL_STAMPS } from '../play/stamps-fill-the-atlas.js';
import { PAR_FOLDS } from '../play/three-day-survey.js';
import { card, freshCanvas, write } from './cards-on-the-page.js';
import { drawFoldedMap } from './draw-the-folded-map.js';
import { foldOnPaper } from './fold-on-paper.js';

const hours = (time) => `${Math.floor(time)} H ${String(Math.round((time % 1) * 60)).padStart(2, '0')}`;

/** What the country went without for longest, added up from every fold in the ledger. */
function heaviest(ledger, most) {
  const lost = new Map();
  for (const entry of ledger) lost.set(entry.says, (lost.get(entry.says) ?? 0) + entry.shutFor);
  return [...lost].sort((p, q) => q[1] - p[1]).slice(0, most);
}

/** A town that is still in a fold gets a label where the map should show it. */
function sayItWasHere(pen, folds, town, dot) {
  const strip = folds.shut.find((f) => (f.axis === 0 ? town.x : town.y) > f.a && (f.axis === 0 ? town.x : town.y) < f.b);
  const edge = strip.side > 0 ? strip.a : strip.b;
  const p = strip.axis === 0 ? foldOnPaper(folds, edge, town.y) : foldOnPaper(folds, town.x, edge);
  if (Number.isNaN(p.x + p.y)) return;
  pen.save();
  pen.translate(p.x, p.y);
  pen.scale(dot, dot);
  pen.font = '700 25px Bahnschrift, "DIN Alternate", "Trebuchet MS", sans-serif';
  const words = `${town.name.toUpperCase()} WAS HERE`;
  const wide = pen.measureText(words).width + 26;
  pen.fillStyle = cssInk('navy');
  pen.beginPath();
  pen.moveTo(0, 0);
  pen.lineTo(18, 20);
  pen.lineTo(wide - 24, 20);
  pen.lineTo(wide - 24, 60);
  pen.lineTo(-24, 60);
  pen.lineTo(-24, 20);
  pen.lineTo(-6, 20);
  pen.fill();
  pen.fillStyle = cssInk('cream');
  pen.fillText(words, -11, 49);
  pen.restore();
}

export function layLastPage(page, pocket) {
  const sheet = card(page, 'last-page', '<canvas></canvas><h1></h1><div class="words"></div>', '');
  sheet.style.position = 'absolute';
  sheet.hidden = true;
  const [canvas, title, words] = sheet.children;
  return {
    show(journey) {
      sheet.hidden = false;
      const { ending, ledger, measured, found, secrets, tears, foldsMade } = journey;
      const { cost, stamps } = ending.survey;
      const rows = [
        [`FOLDS, PAR ${PAR_FOLDS}`, foldsMade],
        [`${measured.roads.length} NEW ROADS`, `${(measured.metres / 1000).toFixed(1)} KM`],
        ['SECRETS', `${found.size}/${secrets.length}`],
        [tears.length ? 'TEARS FOR GOOD' : 'SAVED ON FOOT', tears.length || `${(cost.saved / 1000).toFixed(1)} KM`],
        ...heaviest(ledger, 3).map(([says, time]) => [says.replace(/^the /, '').toUpperCase(), hours(time)]),
      ];
      write(title, ending.title);
      write(words, `<div class="stamped">${stamps}/${ALL_STAMPS} <span>STAMPS</span></div><div class="which">ENDING ${ENDINGS.findIndex((one) => one.id === ending.id) + 1} OF ${ENDINGS.length}</div><p>${ending.text}</p>${rows.map(([what, much]) => `<div class="line"><span>${what}</span><b>${much}</b></div>`).join('')}<p style="margin-top:1em" class="teal">DAY ${ending.day} OF ${DAYS} &nbsp;<kbd>N</kbd>NEW SHEET</p>`);
      const { pen, w, h } = freshCanvas(canvas);
      const scale = Math.min((w * 0.625) / WIDE, (h * 0.8) / DEEP);
      const left = { shut: journey.folds.shut, lift: null };
      const [near, far] = [foldOnPaper(left, 1, 1), foldOnPaper(left, WIDE - 1, DEEP - 1)];
      const [wide, deep] = [far.x - near.x, far.y - near.y];
      pen.setTransform(scale, 0, 0, scale, w * 0.022 + ((WIDE - wide) / 2 - near.x) * scale, h * 0.165 + ((DEEP - deep) / 2 - near.y) * scale);
      pen.fillStyle = 'rgba(28,42,80,.3)';
      pen.fillRect(near.x + 18, near.y + 22, wide, deep);
      const dot = (w / canvas.clientWidth) / scale;
      drawFoldedMap(pen, { ...journey, target: null, hinted: new Set(), walker: { ...journey.walker, x: NaN } }, pocket, { dot, marks: 2.3 });
      for (const town of TOWNS) if (isTuckedAway(left, town.x, town.y)) sayItWasHere(pen, left, town, dot);
    },
  };
}
