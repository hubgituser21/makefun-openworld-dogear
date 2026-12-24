// When a fold closes, a hillside can land against a valley. The two edges bend towards each other until
// they meet halfway, so there is always ground to walk on across a seam. As before: once in script for
// feet, once in GLSL for the land, the same sums.
import { CELL, COLUMNS, ROWS } from '../land/3-km-by-2-km.js';
import { smoothHeight } from '../land/hills-of-stacked-paper.js';

/** How far from the seam the ground still bends. */
export const SEAM_REACH = 90;

function halfStep(fold, heights, x, y) {
  const t = fold.axis === 0 ? x : y;
  const away = t <= fold.a ? fold.a - t : t >= fold.b ? t - fold.b : SEAM_REACH;
  if (away >= SEAM_REACH) return 0;
  const atA = fold.axis === 0 ? smoothHeight(heights, fold.a, y) : smoothHeight(heights, x, fold.a);
  const atB = fold.axis === 0 ? smoothHeight(heights, fold.b, y) : smoothHeight(heights, x, fold.b);
  const k = away / SEAM_REACH;
  return 0.5 * (atB - atA) * (t <= fold.a ? 1 : -1) * (1 - k * k * (3 - 2 * k));
}

/** How much the ground at map point (x, y) is raised or lowered to meet the other side of a seam. */
export function seamRise(folds, heights, x, y) {
  let rise = 0;
  for (const fold of folds.shut) rise += halfStep(fold, heights, x, y);
  if (folds.lift && folds.lift.tuck > 0) rise += halfStep(folds.lift, heights, x, y) * folds.lift.tuck * folds.lift.tuck;
  return rise;
}

export const SEAM_RISE_GLSL = `
uniform highp sampler2D uHeights;
uniform vec4 uLiftLines;  // axis, a, b (map metres), tuck of the fold in hand

float smoothHeight(vec2 p) {
  vec2 g = clamp(p / ${CELL.toFixed(1)}, vec2(0.0), vec2(${COLUMNS}.0, ${ROWS}.0) - 1e-3);
  ivec2 c = ivec2(g);
  vec2 f = g - vec2(c);
  float nw = texelFetch(uHeights, c, 0).r;
  float se = texelFetch(uHeights, c + 1, 0).r;
  if (f.x > f.y) { float ne = texelFetch(uHeights, c + ivec2(1, 0), 0).r; return nw + (ne - nw) * f.x + (se - ne) * f.y; }
  float sw = texelFetch(uHeights, c + ivec2(0, 1), 0).r;
  return nw + (se - sw) * f.x + (sw - nw) * f.y;
}
float halfStep(float axis, float a, float b, vec2 p, vec2 middle) {
  float t = axis == 0.0 ? p.x : p.y;
  float m = axis == 0.0 ? middle.x : middle.y;
  float away = m <= a ? a - t : m >= b ? t - b : ${SEAM_REACH.toFixed(1)};
  if (away >= ${SEAM_REACH.toFixed(1)}) return 0.0;
  float atA = axis == 0.0 ? smoothHeight(vec2(a, p.y)) : smoothHeight(vec2(p.x, a));
  float atB = axis == 0.0 ? smoothHeight(vec2(b, p.y)) : smoothHeight(vec2(p.x, b));
  float k = max(0.0, away / ${SEAM_REACH.toFixed(1)});
  return 0.5 * (atB - atA) * (m <= a ? 1.0 : -1.0) * (1.0 - k * k * (3.0 - 2.0 * k));
}
float seamRise(vec2 p, vec2 middle) {
  float rise = 0.0;
  for (int i = 0; i < 3; i++) if (uShut[i].w != 0.0) rise += halfStep(uShut[i].x, uShut[i].y, uShut[i].z, p, middle);
  if (uLift.w != 0.0 && uLiftLines.w > 0.0) rise += halfStep(uLiftLines.x, uLiftLines.y, uLiftLines.z, p, middle) * uLiftLines.w * uLiftLines.w;
  return rise;
}
`;
