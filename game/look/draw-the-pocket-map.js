// The map the surveyor carries: the same country, the same roads, the same names, drawn once on a
// canvas. It is the sheet in their hands, the little map in the corner and the big map on the table.
import { DEEP, LAYER, WIDE } from '../land/3-km-by-2-km.js';
import { smoothHeight } from '../land/hills-of-stacked-paper.js';
import { LANDMARKS, TOWNS } from '../land/24-landmarks-9-towns.js';
import { RIVERS } from '../land/rivers-run-to-the-sea.js';
import { cssInk, inkRgb } from './paper-palette.js';
import { PLATE, PLATE_DEEP, PLATE_WIDE } from './print-paper-and-lines.js';
import { writeFrame, writeNames } from './print-names-on-the-ground.js';

export function strokeLine(pen, points) {
  pen.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? pen.moveTo(x, y) : pen.lineTo(x, y)));
  pen.stroke();
}

function drawHills(heights, paperPlate) {
  const canvas = document.createElement('canvas');
  canvas.width = PLATE_WIDE;
  canvas.height = PLATE_DEEP;
  const pen = canvas.getContext('2d');
  const image = pen.createImageData(PLATE_WIDE, PLATE_DEEP);
  const ink = inkRgb('navy').map((v) => v * 255);
  const row = new Int16Array(PLATE_WIDE);
  for (let j = 0; j < PLATE_DEEP; j += 1) {
    let left = 0;
    for (let i = 0; i < PLATE_WIDE; i += 1) {
      const at = (j * PLATE_WIDE + i) * 4;
      const h = smoothHeight(heights, i * PLATE, j * PLATE);
      const layer = Math.floor(h / (LAYER * 2));
      const edge = (i > 0 && layer !== left) || (j > 0 && layer !== row[i]);
      const lit = (i > 0 && layer < left) || (j > 0 && layer < row[i]) ? 0.3 : 0.16;
      const light = 1 + Math.min(0.12, h / 1400);
      for (let c = 0; c < 3; c += 1) {
        const paper = Math.min(255, paperPlate[at + c] * light);
        image.data[at + c] = edge ? paper + (ink[c] - paper) * lit : paper;
      }
      image.data[at + 3] = 255;
      left = layer;
      row[i] = layer;
    }
  }
  pen.putImageData(image, 0, 0);
  return canvas;
}

export function drawPocketMap(heights, paperPlate, roads) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDE;
  canvas.height = DEEP;
  const pen = canvas.getContext('2d');
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(drawHills(heights, paperPlate), 0, 0, WIDE, DEEP);
  pen.lineJoin = 'round';
  pen.lineCap = 'round';
  for (const river of RIVERS) {
    pen.strokeStyle = cssInk('teal');
    pen.lineWidth = river.half * 2;
    strokeLine(pen, river.line.map((p) => [p.x, p.y]));
  }
  pen.fillStyle = cssInk('teal');
  for (let y = 1300; y < DEEP - 40; y += 4) for (let x = 1300; x < WIDE - 40; x += 4) if (smoothHeight(heights, x, y) < 4) pen.fillRect(x, y, 4.3, 4.3);
  pen.strokeStyle = cssInk('navy', 0.16);
  pen.lineWidth = 1.2;
  for (let x = 100; x < WIDE; x += 100) strokeLine(pen, [[x, 40], [x, DEEP - 40]]);
  for (let y = 100; y < DEEP; y += 100) strokeLine(pen, [[40, y], [WIDE - 40, y]]);
  for (const [colour, width] of [['cream', 17], ['coral', 9]]) {
    pen.strokeStyle = cssInk(colour);
    pen.lineWidth = width;
    for (const road of roads) strokeLine(pen, road.line);
  }
  pen.fillStyle = cssInk('navy');
  pen.strokeStyle = cssInk('navy');
  writeNames(pen, { regions: 0.42, places: 1 });
  writeFrame(pen);
  for (const town of TOWNS) {
    pen.fillStyle = cssInk('cream');
    pen.strokeStyle = cssInk('navy');
    pen.lineWidth = 4;
    pen.beginPath();
    pen.arc(town.x, town.y, 12, 0, 7);
    pen.fill();
    pen.stroke();
  }
  for (const mark of LANDMARKS) {
    pen.fillStyle = cssInk('navy');
    pen.beginPath();
    pen.moveTo(mark.x, mark.y - 30);
    pen.lineTo(mark.x + 20, mark.y + 10);
    pen.lineTo(mark.x - 20, mark.y + 10);
    pen.fill();
    pen.fillStyle = cssInk('marigold');
    pen.beginPath();
    pen.arc(mark.x, mark.y - 4, 7, 0, 7);
    pen.fill();
  }
  return canvas;
}
