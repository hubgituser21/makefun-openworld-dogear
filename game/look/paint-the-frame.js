// One picture: shadows first, then sky, land, water, standing things, moving figures and the map in hand.
// Every program is told about the same folds here, so nothing can disagree about where the land is.
import { blankFoldedPoint, foldTheLand, MOST_SHUT } from '../fold/fold-the-map-fold-the-land.js';
import { TILE } from '../land/contours-cut-the-layers.js';
import { CELL, COLUMNS, ROWS } from '../land/3-km-by-2-km.js';
import { lens, lookFrom, place, times } from './matrix.js';
import { createSky, skyPapers } from './sky-of-cut-paper.js';
import { sunAt } from '../play/daylight-runs-out.js';
import { createShadows } from './sun-and-long-shadows.js';
import { makeTexture } from './webgl-program.js';

const TILE_HALF = (TILE * CELL) / 2;

function invert(m) {
  const out = new Float32Array(16);
  const rows = Array.from({ length: 4 }, (_, r) => [m[r], m[4 + r], m[8 + r], m[12 + r], ...[0, 1, 2, 3].map((c) => (c === r ? 1 : 0))]);
  for (let c = 0; c < 4; c += 1) {
    let pivot = c;
    for (let r = c + 1; r < 4; r += 1) if (Math.abs(rows[r][c]) > Math.abs(rows[pivot][c])) pivot = r;
    [rows[c], rows[pivot]] = [rows[pivot], rows[c]];
    const d = rows[c][c] || 1e-9;
    rows[c] = rows[c].map((v) => v / d);
    for (let r = 0; r < 4; r += 1) if (r !== c) rows[r] = rows[r].map((v, i) => v - rows[c][i] * rows[r][c]);
  }
  for (let r = 0; r < 4; r += 1) for (let c = 0; c < 4; c += 1) out[c * 4 + r] = rows[r][4 + c];
  return out;
}

export function createFramePainter(gl, { land, water, standing, figures, heights, plates }) {
  const sky = createSky(gl);
  const shadows = createShadows(gl);
  const textures = {
    uHeights: makeTexture(gl, { width: COLUMNS + 1, height: ROWS + 1, data: heights, inner: gl.R32F, format: gl.RED, type: gl.FLOAT, smooth: false }),
    uPaper: makeTexture(gl, { ...plates.paper, inner: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE }),
    uLines: makeTexture(gl, { ...plates.lines, inner: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE }),
    uInk: makeTexture(gl, { data: plates.ink, inner: gl.R8, format: gl.RED, type: gl.UNSIGNED_BYTE, mipmaps: true }),
    uHidden: makeTexture(gl, { data: plates.hidden, inner: gl.RG8, format: gl.RG, type: gl.UNSIGNED_BYTE, mipmaps: true }),
    uPocket: makeTexture(gl, { data: plates.pocket, inner: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE, mipmaps: true }),
  };
  const programs = [...Object.values(land.programs), ...Object.values(water.programs), ...Object.values(standing.programs), ...Object.values(figures.programs), sky.program];
  const shut = new Float32Array(MOST_SHUT * 4);
  const spot = blankFoldedPoint();
  let papers = skyPapers(8);
  const sun = [0, 1, 0];

  function tellEveryProgram(view, scene) {
    const { folds } = scene;
    shut.fill(0);
    folds.shut.forEach((f, i) => shut.set([f.axis, f.a, f.b, f.side], i * 4));
    const lift = folds.lift;
    for (const program of programs) {
      program.use();
      program.set('uShut', shut);
      program.set('uLift', lift ? [lift.axis, lift.near, lift.width, lift.side] : [0, 0, 0, 0]);
      program.set('uHold', lift ? [lift.angle, lift.tuck, lift.clipAt] : [0, 0, 0]);
      program.set('uLiftLines', lift ? [lift.axis, lift.a, lift.b, lift.tuck] : [0, 0, 0, 0]);
      program.set('uSun', sun);
      program.set('uEye', scene.camera.eye);
      program.set('uHaze', papers.haze);
      program.set('uSkyLow', papers.low);
      program.set('uSkyHigh', papers.high);
      program.set('uTime', scene.time);
      program.set('uPixel', (2 * Math.tan(scene.camera.lens / 2)) / gl.drawingBufferHeight);
      program.set('uDry', scene.dry.flatMap((bed) => [bed.from, bed.to]));
      program.set('uCrease', scene.crease ?? [0, 0, 0, 0]);
      program.set('uTears', scene.torn.lines);
      program.set('uTapes', scene.torn.tapes);
      program.set('uBreeze', scene.breeze);
      program.set('uShadowNear', shadows.near.view);
      program.set('uShadowFar', shadows.far.view);
      program.set('uView', view);
    }
  }
  function lendTextures(program) {
    program.use();
    for (const [name, texture] of Object.entries(textures)) program.texture(name, texture);
    program.texture('uShadowMapNear', shadows.near.texture);
    program.texture('uShadowMapFar', shadows.far.texture);
  }
  /** Can any part of a tile be inside this view? */
  function sees(view, folds) {
    return (tile) => {
      for (const [dx, dy] of [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        foldTheLand(folds, tile.x + dx * TILE_HALF * 0.98, tile.y + dy * TILE_HALF * 0.98, 60, spot);
        if (!spot.shown) continue;
        const p = place(view, spot.x, spot.y, spot.z);
        const room = 230 * Math.hypot(view[0], view[4], view[8]);
        const tall = 230 * Math.hypot(view[1], view[5], view[9]);
        const w = Math.max(p[3], 0) + (view[11] === 0 ? 0 : 230);
        if (Math.abs(p[0]) < w + room && Math.abs(p[1]) < w + tall && p[3] > -230) return true;
      }
      return false;
    };
  }

  return {
    textures,
    sun,
    paint(scene) {
      const { camera, folds } = scene;
      sunAt(scene.hour, sun);
      papers = skyPapers(scene.hour);
      const wide = gl.drawingBufferWidth;
      const tall = gl.drawingBufferHeight;
      const look = lookFrom(camera.eye, camera.target);
      const view = times(lens(camera.lens, wide / tall, 0.6, 9000), look);
      const ahead = [camera.target[0] - camera.eye[0], 0, camera.target[2] - camera.eye[2]];
      const size = Math.hypot(ahead[0], ahead[2]) || 1;
      shadows.aim(sun, scene.walker, [scene.walker[0] + (ahead[0] / size) * 620, 60, scene.walker[2] + (ahead[2] / size) * 620]);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      gl.disable(gl.BLEND);
      for (const sheet of [shadows.near, shadows.far]) {
        shadows.begin(sheet);
        tellEveryProgram(sheet.view, scene);
        lendTextures(land.programs.shadow);
        land.paint(land.programs.shadow, sees(sheet.view, folds));
        lendTextures(standing.programs.shadow);
        standing.paint(standing.programs.shadow);
        figures.paint(figures.programs.shadow, scene.figures);
        if (scene.pocketMap && sheet === shadows.near) figures.paintPocketMap(figures.programs.pocketShadow, scene.pocketMap);
        shadows.end();
      }
      gl.viewport(0, 0, wide, tall);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      tellEveryProgram(view, scene);
      sky.program.use();
      sky.program.set('uAway', invert(times(lens(camera.lens, wide / tall, 0.6, 9000), lookFrom([0, 0, 0], [camera.target[0] - camera.eye[0], camera.target[1] - camera.eye[1], camera.target[2] - camera.eye[2]]))));
      sky.paint();
      lendTextures(land.programs.paint);
      land.paint(land.programs.paint, sees(view, folds));
      lendTextures(water.programs.paint);
      water.paint();
      lendTextures(standing.programs.paint);
      standing.paint(standing.programs.paint);
      lendTextures(figures.programs.paint);
      figures.paint(figures.programs.paint, scene.figures);
      if (scene.pocketMap) {
        lendTextures(figures.programs.pocket);
        figures.paintPocketMap(figures.programs.pocket, scene.pocketMap);
      }
    },
  };
}
