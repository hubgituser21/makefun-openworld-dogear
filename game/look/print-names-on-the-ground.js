// The lettering. Names are printed on the land itself, so a standing country can be read like a page.
import { DEEP, MARGIN, WIDE } from '../land/3-km-by-2-km.js';
import { LANDMARKS, TOWNS } from '../land/24-landmarks-9-towns.js';
import { RIVERS } from '../land/rivers-run-to-the-sea.js';

export const LETTERING = '"Bahnschrift", "DIN Alternate", "Franklin Gothic Medium", "Trebuchet MS", sans-serif';
export const WATER_LETTERING = 'Georgia, "Times New Roman", serif';

const REGION_TITLES = [
  { text: 'REAM  DOWNS', x: 1400, y: 1010, size: 64, gap: 26 },
  { text: 'FOXING  WOOD', x: 430, y: 855, size: 62, gap: 22, hilly: true },
  { text: 'WATERMARK  FELLS', x: 1480, y: 425, size: 60, gap: 26, hilly: true },
  { text: 'GUTTER  CANYONS', x: 2560, y: 600, size: 60, gap: 18, hilly: true },
  { text: 'BLEEDWATER', x: 2330, y: 1800, size: 70, gap: 40 },
  { text: 'VELLUM  FLATS', x: 700, y: 1640, size: 64, gap: 30 },
];

function spacedText(pen, text, x, y, gap) {
  const widths = [...text].map((letter) => pen.measureText(letter).width + gap);
  let at = x - (widths.reduce((a, b) => a + b, 0) - gap) / 2;
  [...text].forEach((letter, i) => {
    pen.fillText(letter, at, y);
    at += widths[i];
  });
}

/** Write every name with a canvas pen already scaled to map metres. */
export function writeNames(pen, { regions = 1, places = 1, onHills = true } = {}) {
  pen.textBaseline = 'middle';
  pen.textAlign = 'left';
  pen.globalAlpha = regions;
  for (const title of REGION_TITLES) {
    if (title.hilly && !onHills) continue;
    pen.font = `700 ${title.size}px ${LETTERING}`;
    spacedText(pen, title.text, title.x, title.y, title.gap);
  }
  pen.globalAlpha = places;
  for (const mark of LANDMARKS) {
    pen.font = `700 25px ${LETTERING}`;
    spacedText(pen, mark.name, mark.x, mark.y + mark.flat + 13, 2.4);
  }
  pen.textAlign = 'center';
  for (const town of TOWNS) {
    pen.font = `600 23px ${LETTERING}`;
    pen.fillText(town.name, town.x, town.y + town.flat + 9);
  }
  pen.font = `italic 700 24px ${WATER_LETTERING}`;
  for (const river of RIVERS) {
    const at = river.line[Math.floor(river.line.length * 0.62)];
    const on = river.line[Math.floor(river.line.length * 0.62) + 6];
    pen.save();
    pen.translate(at.x + river.half + 24, at.y);
    pen.rotate(Math.atan2(on.y - at.y, on.x - at.x) - (on.y > at.y ? 0 : Math.PI));
    pen.fillText(river.name, 0, 0);
    pen.restore();
  }
  pen.globalAlpha = 1;
}

/** The frame of the sheet: neat lines, grid numbers and the maker's note. */
export function writeFrame(pen) {
  pen.lineWidth = 2.4;
  pen.strokeRect(MARGIN, MARGIN, WIDE - 2 * MARGIN, DEEP - 2 * MARGIN);
  pen.lineWidth = 0.9;
  pen.strokeRect(MARGIN - 6, MARGIN - 6, WIDE - 2 * MARGIN + 12, DEEP - 2 * MARGIN + 12);
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.font = `600 17px ${LETTERING}`;
  for (let x = 100; x < WIDE; x += 100) for (const y of [18, DEEP - 18]) pen.fillText(String(x / 100).padStart(2, '0'), x + 50 > WIDE ? x : x, y);
  for (let y = 100; y < DEEP; y += 100) for (const x of [18, WIDE - 18]) pen.fillText(String.fromCharCode(64 + y / 100), x, y);
}

/** White lettering on black, as big as the card allows: the land's shader reads it as ink. */
export function printInkPlate() {
  const canvas = document.createElement('canvas');
  canvas.width = 4096;
  canvas.height = Math.round((4096 * DEEP) / WIDE);
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#000';
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.scale(canvas.width / WIDE, canvas.height / DEEP);
  pen.fillStyle = '#fff';
  pen.strokeStyle = '#fff';
  writeNames(pen, { regions: 0.5, places: 1, onHills: false });
  writeFrame(pen);
  // Printed a second time slightly out of focus: the shader's threshold then finds a smooth edge.
  const soft = document.createElement('canvas');
  soft.width = canvas.width;
  soft.height = canvas.height;
  const press = soft.getContext('2d');
  press.filter = 'blur(1.3px)';
  press.drawImage(canvas, 0, 0);
  return soft;
}
