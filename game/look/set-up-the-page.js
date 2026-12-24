// Prints the country, cuts every shape, hands it all to the graphics card and returns something that can
// paint a journey onto the page.
import { cutLayers, layWater } from '../land/contours-cut-the-layers.js';
import { frameTheDistance } from '../feel/camera-frames-the-distance.js';
import { createComposer, raiseEverything } from './compose-the-scene.js';
import { createLandPainter } from './draw-the-layered-land.js';
import { drawPocketMap } from './draw-the-pocket-map.js';
import { createWaterPainter } from './draw-rivers-and-sea.js';
import { printHiddenPlate } from './half-signs-and-hidden-pictures.js';
import { createFramePainter } from './paint-the-frame.js';
import { createLinePress } from './press-the-red-line.js';
import { printInkPlate } from './print-names-on-the-ground.js';
import { PLATE_DEEP, PLATE_WIDE, printLinePlate, printPaperPlate } from './print-paper-and-lines.js';
import { warmThePress } from './warm-the-press.js';

export function setUpThePage(canvas, country, journey) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  if (!gl) throw new Error('DOGEAR needs WebGL 2');
  const land = createLandPainter(gl, cutLayers(country.heights));
  const water = createWaterPainter(gl, layWater(country.heights, country.rivers));
  const things = raiseEverything(gl, country, journey);
  const composer = createComposer(gl, country, things);
  const paper = printPaperPlate();
  const lines = printLinePlate(country.roads);
  const pocket = drawPocketMap(country.heights, paper, country.roads);
  const painter = createFramePainter(gl, {
    land, water, standing: things.standing, figures: composer.figures, heights: country.heights,
    plates: { paper: { width: PLATE_WIDE, height: PLATE_DEEP, data: paper }, lines: { width: PLATE_WIDE, height: PLATE_DEEP, data: lines }, ink: printInkPlate(), hidden: printHiddenPlate(journey.secrets), pocket },
  });
  const press = createLinePress(gl, painter.textures.uLines, lines, pocket, painter.textures.uPocket);
  const fit = () => {
    const dots = Math.min(2, devicePixelRatio || 1);
    const [w, h] = [Math.round(innerWidth * dots), Math.round(innerHeight * dots)];
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
  };
  addEventListener('resize', fit);
  fit();
  const paint = (now) => {
    const scene = composer.compose(now);
    press.press(now.measured);
    if (scene.pocketMap) press.dryTheMap();
    painter.paint(scene);
  };
  frameTheDistance(journey.camera, journey.walker, 0.02, country, journey.folds);
  warmThePress(gl, paint, journey);
  return { gl, pocket, paint };
}
