// A graphics card prepares its programs only when they are first needed, and some again when a fold first
// moves. So before anyone looks, the page is printed once flat, once standing, once closing and once shut.

const lift = { axis: 1, a: 1000, b: 1200, side: -1, near: 1200, width: 200, clipOn: 1480, clipAt: 1480, angle: 0.6, tuck: 0, progress: 0.5, doing: 'raise' };
const shut = [{ axis: 1, a: 700, b: 900, side: -1, clipOn: 1480 }, { axis: 0, a: 400, b: 500, side: 1, clipOn: 900 }, { axis: 0, a: 2400, b: 2500, side: 1, clipOn: 900 }];
const tears = [{ axis: 0, at: 1300, from: 1200, to: 1500, tapes: [1300] }];

const STATES = [
  { folds: { shut: [], lift: null } },
  { folds: { shut: [], lift } },
  { folds: { shut: [], lift: { ...lift, tuck: 0.5, doing: 'close' } } },
  { folds: { shut, lift: null }, tears },
  { folds: { shut: shut.slice(1), lift: { ...lift, angle: 1 } }, tears },
];

/** The little map is printed on the same card, with its own programs: tilt it once on a spare sheet too. */
export function warmTheLittleMap(drawFoldedMap, pocket, journey) {
  const spare = document.createElement('canvas');
  [spare.width, spare.height] = [312, 208];
  const pen = spare.getContext('2d');
  pen.scale(0.104, 0.104);
  for (const state of STATES) drawFoldedMap(pen, { ...journey, ...state, tears: state.tears ?? [], wear: new Map([['0:500', 2]]) }, pocket, { dot: 9.6, strip: { axis: 0, a: 1600, b: 1800 } });
  pen.getImageData(0, 0, 1, 1);
}

export function warmThePress(gl, paint, journey) {
  const dot = new Uint8Array(4);
  for (const state of STATES) {
    for (const riding of [false, true]) {
      paint({ ...journey, ...state, holding: riding ? 0 : 1, strip: riding ? { axis: 0, a: 1600, b: 1800 } : null, walker: { ...journey.walker, riding } });
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot);
    }
  }
}
