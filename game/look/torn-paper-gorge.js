// A torn crease, drawn: the sheet drops away along the line, its fibres show white at the lip, and strips
// of tape laid over it hold the land up again.
import { MOST_TEARS, TEAR_HALF } from '../fold/third-fold-tears-the-paper.js';

const MOST_TAPES = 6;

export const TORN_PAPER_GLSL = `
uniform vec4 uTears[${MOST_TEARS}];   // axis, where, from, to
uniform vec4 uTapes[${MOST_TAPES}];   // axis, where, along, there?
/** Metres from the middle of the nearest tear, 99 where the paper is whole; .y is metres past its end. */
float tornAway(vec2 p) {
  float near = 99.0;
  for (int i = 0; i < ${MOST_TEARS}; i += 1) {
    vec4 t = uTears[i];
    if (t.w <= t.z) continue;
    vec2 q = t.x < 0.5 ? p : p.yx;
    float narrow = smoothstep(0.0, 60.0, min(q.y - t.z, t.w - q.y));
    if (narrow > 0.0) near = min(near, abs(q.x - t.y) / max(0.05, narrow));
  }
  return near;
}
float taped(vec2 p) {
  for (int i = 0; i < ${MOST_TAPES}; i += 1) {
    vec4 t = uTapes[i];
    vec2 q = t.x < 0.5 ? p : p.yx;
    if (t.w > 0.5 && abs(q.y - t.z) < 7.0 && abs(q.x - t.y) < 21.0) return 1.0;
  }
  return 0.0;
}
float tearDrop(vec2 p) { return tornAway(p) < ${TEAR_HALF.toFixed(1)} && taped(p) < 0.5 ? 42.0 : 0.0; }
`;

/** The tears and tapes of a journey as the numbers the shaders read. */
export function tearsForTheCard(tears) {
  const lines = new Float32Array(MOST_TEARS * 4);
  const tapes = new Float32Array(MOST_TAPES * 4);
  let n = 0;
  tears.forEach((tear, i) => {
    lines.set([tear.axis, tear.at, tear.from, tear.to], i * 4);
    for (const along of tear.tapes) {
      if (n >= MOST_TAPES) break;
      tapes.set([tear.axis, tear.at, along, 1], n * 4);
      n += 1;
    }
  });
  return { lines, tapes };
}
