// Asks the graphics card and the script where the same map points land under the same folds, and compares.
// Run: node tests/same-fold-on-the-card.mjs
import { openEdge } from '../tools/edge.mjs';

const edge = await openEdge({ width: 320, height: 200 });
try {
  await edge.visit('?shot=1');
  const worst = await edge.run(`(async () => {
    const { FOLD_THE_LAND_GLSL, foldTheLand, blankFoldedPoint } = await import('./fold/fold-the-map-fold-the-land.js');
    const { SEAM_RISE_GLSL, seamRise } = await import('./fold/seams-meet-at-the-crease.js');
    const { raise, closeFold, moveFold, openMap } = await import('./fold/raise-hold-close.js');
    const { makeProgram, makeTexture } = await import('./look/webgl-program.js');
    const { COLUMNS, ROWS } = await import('./land/3-km-by-2-km.js');
    const { country } = globalThis.dogear;
    const gl = document.createElement('canvas').getContext('webgl2');
    const ask = makeProgram(gl, 'ask', 'layout(location=0) in vec2 aAt; out vec4 vAt;' + FOLD_THE_LAND_GLSL + SEAM_RISE_GLSL
      + 'void main() { Folded f = foldTheLand(aAt, aAt, 20.0 + seamRise(aAt, aAt)); vAt = vec4(f.at, f.shown); gl_Position = vec4(0,0,0,1); }', 'void main() {}', ['vAt']);
    const spots = new Float32Array(8000);
    for (let i = 0; i < 4000; i += 1) { spots[i * 2] = 60 + (i * 733.77) % 2880; spots[i * 2 + 1] = 60 + (i * 419.31) % 1880; }
    const input = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, input); gl.bufferData(gl.ARRAY_BUFFER, spots, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const output = gl.createBuffer(); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, output); gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, 64000, gl.STREAM_READ);
    const heights = makeTexture(gl, { width: COLUMNS + 1, height: ROWS + 1, data: country.heights, inner: gl.R32F, format: gl.RED, type: gl.FLOAT, smooth: false });
    const report = [];
    const walker = { x: 1500, y: 1300 };
    for (const [strips, seconds, closing] of [[[], 0, 0], [[[1, 500, 900]], 1.2, 0], [[[1, 500, 900]], 5, 0], [[[1, 500, 900]], 5, 1.1], [[[1, 500, 900], [0, 1900, 2300]], 5, 0.8], [[[0, 400, 1000], [1, 1500, 1700], [0, 1800, 2050]], 5, 9]]) {
      const folds = openMap();
      strips.forEach(([axis, a, b], n) => {
        raise(folds, { axis, a, b }, walker);
        const last = n === strips.length - 1;
        for (let t = 0; t < (last ? seconds : 5); t += 1 / 60) moveFold(folds, 1 / 60);
        if (!last || closing) closeFold(folds);
        for (let t = 0; t < (last ? closing : 5); t += 1 / 60) moveFold(folds, 1 / 60);
      });
      const shut = new Float32Array(12); folds.shut.forEach((f, i) => shut.set([f.axis, f.a, f.b, f.side], i * 4));
      const l = folds.lift;
      ask.use(); ask.set('uShut', shut); ask.set('uLift', l ? [l.axis, l.near, l.width, l.side] : [0, 0, 0, 0]);
      ask.set('uHold', l ? [l.angle, l.tuck, l.clipAt] : [0, 0, 0]); ask.set('uLiftLines', l ? [l.axis, l.a, l.b, l.tuck] : [0, 0, 0, 0]);
      ask.texture('uHeights', heights);
      gl.enable(gl.RASTERIZER_DISCARD); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, 4000); gl.endTransformFeedback(); gl.disable(gl.RASTERIZER_DISCARD);
      const card = new Float32Array(16000); gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER, 0, card);
      let far = 0, wrong = 0, shown = 0; const p = blankFoldedPoint();
      for (let i = 0; i < 4000; i += 1) {
        const [x, y] = [spots[i * 2], spots[i * 2 + 1]];
        foldTheLand(folds, x, y, 20 + seamRise(folds, country.heights, x, y), p);
        if (p.shown !== card[i * 4 + 3] > 0.5) wrong += 1;
        else if (p.shown) { shown += 1; far = Math.max(far, Math.hypot(p.x - card[i * 4], p.y - card[i * 4 + 1], p.z - card[i * 4 + 2])); }
      }
      report.push({ folds: strips.length, inHand: l ? l.doing : 'none', shown, far: +far.toFixed(4), wrong });
    }
    return report;
  })()`);
  console.table(worst);
  if (worst.some((r) => r.far > 0.06 || r.wrong > 0)) throw new Error('the card and the script disagree');
  console.log('the card and the script agree');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  edge.close();
}
